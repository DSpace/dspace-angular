import {
  AsyncPipe,
  isPlatformBrowser,
} from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  Input,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MediaViewerConfig } from '@dspace/config/media-viewer-config.interface';
import { BitstreamDataService } from '@dspace/core/data/bitstream-data.service';
import { AuthorizationDataService } from '@dspace/core/data/feature-authorization/authorization-data.service';
import { FeatureID } from '@dspace/core/data/feature-authorization/feature-id';
import { PaginatedList } from '@dspace/core/data/paginated-list.model';
import { RemoteData } from '@dspace/core/data/remote-data';
import { Bitstream } from '@dspace/core/shared/bitstream.model';
import { BitstreamFormat } from '@dspace/core/shared/bitstream-format.model';
import { FileService } from '@dspace/core/shared/file.service';
import { followLink } from '@dspace/core/shared/follow-link-config.model';
import { Item } from '@dspace/core/shared/item.model';
import { ItemRequest } from '@dspace/core/shared/item-request.model';
import { MediaViewerItem } from '@dspace/core/shared/media-viewer-item.model';
import { getFirstCompletedRemoteData } from '@dspace/core/shared/operators';
import {
  hasNoValue,
  hasValue,
  isEmpty,
} from '@dspace/shared/utils/empty.util';
import { TranslateModule } from '@ngx-translate/core';
import {
  BehaviorSubject,
  forkJoin,
  Observable,
  of,
  Subscription,
} from 'rxjs';
import {
  filter,
  map,
  switchMap,
  take,
} from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ThemedLoadingComponent } from '../../shared/loading/themed-loading.component';
import { VarDirective } from '../../shared/utils/var.directive';
import { ThemedThumbnailComponent } from '../../thumbnail/themed-thumbnail.component';
import { ThemedMediaViewerImageComponent } from './media-viewer-image/themed-media-viewer-image.component';
import { ThemedMediaViewerVideoComponent } from './media-viewer-video/themed-media-viewer-video.component';

/**
 * This component renders the media viewers
 */
@Component({
  selector: 'ds-base-media-viewer',
  templateUrl: './media-viewer.component.html',
  styleUrls: ['./media-viewer.component.scss'],
  imports: [
    AsyncPipe,
    ThemedLoadingComponent,
    ThemedMediaViewerImageComponent,
    ThemedMediaViewerVideoComponent,
    ThemedThumbnailComponent,
    TranslateModule,
    VarDirective,
  ],
})
export class MediaViewerComponent implements OnDestroy, OnInit {
  @Input() item: Item;

  @Input() mediaOptions: MediaViewerConfig = environment.mediaViewer;

  mediaList$: BehaviorSubject<MediaViewerItem[]> = new BehaviorSubject([]);

  captions$: BehaviorSubject<Bitstream[]> = new BehaviorSubject([]);

  isLoading = true;

  thumbnailPlaceholder = './assets/images/replacement_document.svg';

  imagePlaceholder = './assets/images/replacement_image.svg';

  thumbnailsRD$: Observable<RemoteData<PaginatedList<Bitstream>>>;

  subs: Subscription[] = [];

  itemRequest: ItemRequest;

  constructor(
    protected bitstreamDataService: BitstreamDataService,
    protected changeDetectorRef: ChangeDetectorRef,
    protected route: ActivatedRoute,
    protected authorizationService: AuthorizationDataService,
    protected fileService: FileService,
    protected elementRef: ElementRef<HTMLElement>,
    @Inject(PLATFORM_ID) protected platformId: any,
  ) {
  }

  ngOnDestroy(): void {
    this.elementRef.nativeElement.removeEventListener?.('error', this.onImageError, true);
    this.subs.forEach((subscription: Subscription) => subscription.unsubscribe());
  }

  /**
   * This method loads all the Bitstreams and Thumbnails and converts it to {@link MediaViewerItem}s
   */
  ngOnInit(): void {
    this.itemRequest = this.route.snapshot.data.itemRequest;
    const types: string[] = [
      ...(this.mediaOptions.image ? ['image'] : []),
      ...(this.mediaOptions.video ? ['audio', 'video'] : []),
    ];
    this.thumbnailsRD$ = this.loadRemoteData('THUMBNAIL');
    this.subs.push(this.loadRemoteData('ORIGINAL').pipe(
      switchMap((bitstreamsRD: RemoteData<PaginatedList<Bitstream>>) => this.thumbnailsRD$.pipe(
        switchMap((thumbnailsRD: RemoteData<PaginatedList<Bitstream>>) => {
          const bitstreams: Bitstream[] = bitstreamsRD.payload?.page ?? [];
          return isEmpty(bitstreams) ? of([]) : forkJoin(bitstreams.map((bitstream: Bitstream, index: number) =>
            this.loadViewableItem(bitstream, thumbnailsRD.payload?.page[index], [...types, 'text'])));
        }),
      )),
      map((items: MediaViewerItem[]) => items.filter((item: MediaViewerItem) => hasValue(item))),
      switchMap((items: MediaViewerItem[]) => {
        this.captions$.next(items.filter((item) => item.mimetype === 'text/vtt').map((item) => item.bitstream));
        return this.authorizeFirstThumbnail(items.filter((item) => types.includes(item.format)));
      }),
    ).subscribe((mediaItems: MediaViewerItem[]) => {
      this.mediaList$.next(mediaItems);
      this.isLoading = false;
      this.changeDetectorRef.detectChanges();
    }));

    if (isPlatformBrowser(this.platformId)) {
      // Error events don't bubble, so listen during the capture phase
      this.elementRef.nativeElement.addEventListener('error', this.onImageError, true);
    }
  }

  /**
   * Create the {@link MediaViewerItem} for a bitstream, or null if the media viewer can't show it, because it has
   * another format or because the current user isn't allowed to download it
   * @param bitstream the original bitstream
   * @param thumbnail its thumbnail bitstream
   * @param types     the first part of the mime types to include
   */
  protected loadViewableItem(bitstream: Bitstream, thumbnail: Bitstream, types: string[]): Observable<MediaViewerItem> {
    return bitstream.format.pipe(
      getFirstCompletedRemoteData(),
      switchMap((formatRD: RemoteData<BitstreamFormat>) => {
        const type: string = formatRD.payload?.mimetype?.split('/')[0];
        if (!types.includes(type)) {
          return of(null);
        }
        return this.canDownload(bitstream).pipe(
          map((canDownload: boolean) =>
            canDownload ? this.createMediaViewerItem(bitstream, formatRD.payload, thumbnail) : null),
        );
      }),
    );
  }

  /**
   * Whether the current user can download the given bitstream.
   * A Request-a-Copy link grants access through its own token, which the authorization check doesn't know about.
   */
  protected canDownload(bitstream: Bitstream): Observable<boolean> {
    if (hasValue(this.accessToken)) {
      return of(true);
    }
    return this.authorizationService.isAuthorized(FeatureID.CanDownload, bitstream.self).pipe(take(1));
  }

  /**
   * The browser doesn't send the user's credentials when it loads an image, so a restricted thumbnail needs a
   * short-lived token. Only the first thumbnail is displayed, and it is displayed right away.
   */
  protected authorizeFirstThumbnail(items: MediaViewerItem[]): Observable<MediaViewerItem[]> {
    if (!isPlatformBrowser(this.platformId) || hasNoValue(items[0]?.thumbnail)) {
      return of(items);
    }
    return this.fileService.retrieveFileDownloadLink(items[0].thumbnail).pipe(
      map((thumbnail: string) => [Object.assign(new MediaViewerItem(), items[0], { thumbnail }), ...items.slice(1)]),
    );
  }

  /**
   * Handle full-size images that fail to load, as the image gallery would otherwise keep showing its loading animation.
   * The image may be restricted, so retry once with a short-lived token. These tokens expire within seconds, so they
   * can only be requested when the image is displayed. If that doesn't help, show a placeholder.
   */
  protected onImageError = (event: Event): void => {
    const image = event.target as HTMLImageElement;
    const failedSrc: string = image.src;
    const contentHref: string = this.mediaList$.getValue()
      .map((item: MediaViewerItem) => item.bitstream._links.content.href)
      .find((href: string) => failedSrc === href || failedSrc?.startsWith(href + '?'));

    if (hasNoValue(contentHref)) {
      return;
    }
    const newSrc$: Observable<string> = failedSrc === contentHref
      ? this.fileService.retrieveFileDownloadLink(contentHref)
      : of(this.imagePlaceholder);
    this.subs.push(newSrc$.subscribe((newSrc: string) => {
      // The user may have moved on to another image in the meantime
      if (image.src === failedSrc) {
        image.src = newSrc === failedSrc ? this.imagePlaceholder : newSrc;
      }
    }));
  };

  /**
   * This method will retrieve the next page of Bitstreams from the external BitstreamDataService call.
   * @param bundleName Bundle name
   */
  loadRemoteData(
    bundleName: string,
  ): Observable<RemoteData<PaginatedList<Bitstream>>> {
    return this.bitstreamDataService
      .findAllByItemAndBundleName(
        this.item,
        bundleName,
        {},
        true,
        true,
        followLink('format'),
      )
      .pipe(
        filter(
          (bitstreamsRD: RemoteData<PaginatedList<Bitstream>>) =>
            hasValue(bitstreamsRD) &&
            (hasValue(bitstreamsRD.errorMessage) || hasValue(bitstreamsRD.payload)),
        ),
        take(1),
      );
  }

  /**
   * This method creates a {@link MediaViewerItem} from incoming {@link Bitstream}s
   * @param original original bitstream
   * @param format original bitstream format
   * @param thumbnail thumbnail bitstream
   */
  createMediaViewerItem(original: Bitstream, format: BitstreamFormat, thumbnail: Bitstream): MediaViewerItem {
    const mediaItem = new MediaViewerItem();
    mediaItem.bitstream = original;
    mediaItem.format = format.mimetype.split('/')[0];
    mediaItem.mimetype = format.mimetype;
    mediaItem.thumbnail = thumbnail ? thumbnail._links.content.href : null;
    mediaItem.accessToken = this.accessToken;
    return mediaItem;
  }

  /**
   * Get access token, if this is accessed via a Request-a-Copy link
   */
  get accessToken() {
    if (hasValue(this.itemRequest) && this.itemRequest.accessToken && !this.itemRequest.accessExpired) {
      return this.itemRequest.accessToken;
    }
    return null;
  }

}
