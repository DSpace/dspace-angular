import { AsyncPipe } from '@angular/common';
import {
  Component,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  ViewChild,
} from '@angular/core';
import { AuthService } from '@dspace/core/auth/auth.service';
import { MediaViewerItem } from '@dspace/core/shared/media-viewer-item.model';
import { hasValue } from '@dspace/shared/utils/empty.util';
import { TranslatePipe } from '@ngx-translate/core';
import { EmblaOptionsType } from 'embla-carousel';
import { EmblaCarouselDirective } from 'embla-carousel-angular';
import { Observable } from 'rxjs';

import { BtnDisabledDirective } from '../../../shared/btn-disabled.directive';

interface GalleryImage {
  thumbnail: string;
  fullSize: string;
}

@Component({
  selector: 'ds-base-media-viewer-image',
  templateUrl: './media-viewer-image.component.html',
  styleUrls: ['./media-viewer-image.component.scss'],
  imports: [
    AsyncPipe,
    BtnDisabledDirective,
    EmblaCarouselDirective,
    TranslatePipe,
  ],
})
export class MediaViewerImageComponent implements OnChanges, OnInit {
  @Input() images: MediaViewerItem[];
  @Input() preview?: boolean;
  @Input() image?: string;
  @ViewChild(EmblaCarouselDirective) carousel?: EmblaCarouselDirective;

  thumbnailPlaceholder = './assets/images/replacement_image.svg';
  galleryOptions: EmblaOptionsType = { loop: false, startIndex: 0 };
  galleryImages: GalleryImage[] = [];
  isAuthenticated$: Observable<boolean>;
  previewOpen = false;
  isFullscreen = false;
  zoom = 1;
  rotation = 0;

  constructor(
    protected authService: AuthService,
  ) {
  }

  ngOnChanges(): void {
    this.galleryImages = this.image
      ? [{ thumbnail: this.image, fullSize: this.image }]
      : this.convertToGalleryImage(this.images);
  }

  ngOnInit(): void {
    this.isAuthenticated$ = this.authService.isAuthenticated();
  }

  @HostListener('document:fullscreenchange')
  onFullscreenChange(): void {
    this.isFullscreen = !!document.fullscreenElement;
  }

  convertToGalleryImage(medias: MediaViewerItem[]): GalleryImage[] {
    return (medias ?? []).filter(media => media.format === 'image').map(media => ({
      thumbnail: media.thumbnail || this.thumbnailPlaceholder,
      fullSize: media.bitstream._links.content.href +
        (hasValue(media.accessToken) ? '?accessToken=' + media.accessToken : ''),
    }));
  }

  openPreview(dialog: HTMLDialogElement): void {
    if (this.preview === false || !this.galleryImages.length || dialog.open) {
      return;
    }
    this.resetImage();
    dialog.showModal();
    this.previewOpen = true;
  }

  closePreview(dialog: HTMLDialogElement): void {
    void this.exitFullscreen();
    dialog.close();
  }

  onPreviewClosed(): void {
    void this.exitFullscreen();
    this.previewOpen = false;
    this.resetImage();
  }

  async toggleFullscreen(element: HTMLElement): Promise<void> {
    if (this.isFullscreen) {
      await this.exitFullscreen();
      return;
    }
    await element.requestFullscreen();
  }

  async exitFullscreen(): Promise<void> {
    if (!document.fullscreenElement) {
      this.isFullscreen = false;
      return;
    }
    await document.exitFullscreen();
  }

  zoomIn(): void {
    this.zoom = Math.min(this.zoom + 0.25, 4);
  }

  zoomOut(): void {
    this.zoom = Math.max(this.zoom - 0.25, 1);
  }

  rotate(): void {
    this.rotation = (this.rotation + 90) % 360;
  }

  resetImage(): void {
    this.zoom = 1;
    this.rotation = 0;
  }

  previous(): void {
    this.resetImage();
    this.carousel?.emblaApi?.scrollPrev();
  }

  next(): void {
    this.resetImage();
    this.carousel?.emblaApi?.scrollNext();
  }

}
