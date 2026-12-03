import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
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
import {
  EmblaEventType,
  EmblaOptionsType,
} from 'embla-carousel';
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
  changeDetection: ChangeDetectionStrategy.Eager,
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
  galleryOptions: EmblaOptionsType = {
    loop: false,
    startIndex: 0,
    watchDrag: () => this.canSwipe(),
  };
  galleryImages: GalleryImage[] = [];
  isAuthenticated$: Observable<boolean>;
  previewOpen = false;
  isFullscreen = false;
  zoom = 1;
  rotation = 0;
  panX = 0;
  panY = 0;
  isPanning = false;
  currentSlideIndex = 0;
  loadedSlideIndexes = new Set<number>();
  carouselEvents: EmblaEventType[] = ['select'];

  private panStartX = 0;
  private panStartY = 0;
  private panOriginX = 0;
  private panOriginY = 0;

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

  /**
   * CSS transform applied to the current preview image
   */
  get imageTransform(): string {
    return `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom}) rotate(${this.rotation}deg)`;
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
    this.currentSlideIndex = 0;
    this.loadedSlideIndexes = new Set<number>();
    this.loadSlidesAround(0);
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
    this.loadedSlideIndexes = new Set<number>();
    this.resetImage();
  }

  /**
   * Reset zoom and load neighbouring slides after the carousel selection changes
   * @param event the Embla event name
   */
  onCarouselChange(event: EmblaEventType): void {
    if (event !== 'select') {
      return;
    }
    const selectedIndex = this.carousel?.emblaApi?.selectedScrollSnap() ?? this.currentSlideIndex;
    this.currentSlideIndex = selectedIndex;
    this.loadSlidesAround(selectedIndex);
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
    this.resetPan();
  }

  zoomOut(): void {
    this.zoom = Math.max(this.zoom - 0.25, 0.5);
    this.resetPan();
  }

  rotate(): void {
    this.rotation = (this.rotation + 90) % 360;
    this.resetPan();
  }

  resetImage(): void {
    this.zoom = 1;
    this.rotation = 0;
    this.resetPan();
    this.isPanning = false;
  }

  previous(): void {
    this.carousel?.emblaApi?.scrollPrev();
  }

  next(): void {
    this.carousel?.emblaApi?.scrollNext();
  }

  /**
   * Whether a full-size slide should be requested
   * @param index slide index
   */
  isSlideLoaded(index: number): boolean {
    return this.loadedSlideIndexes.has(index);
  }

  /**
   * Whether the current image can be dragged to inspect overflowed areas
   */
  canPan(): boolean {
    return this.zoom > 1 || this.rotation % 180 !== 0;
  }

  /**
   * Start panning the current image when it is zoomed or rotated
   * @param event pointer event
   * @param slideIndex index of the slide that received the event
   */
  onPointerDown(event: PointerEvent, slideIndex: number): void {
    if (slideIndex !== this.currentSlideIndex || !this.canPan()) {
      return;
    }
    this.isPanning = true;
    this.panStartX = event.clientX;
    this.panStartY = event.clientY;
    this.panOriginX = this.panX;
    this.panOriginY = this.panY;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }

  /**
   * Update pan offsets while dragging a zoomed or rotated image
   * @param event pointer event
   */
  onPointerMove(event: PointerEvent): void {
    if (!this.isPanning) {
      return;
    }
    this.panX = this.panOriginX + (event.clientX - this.panStartX);
    this.panY = this.panOriginY + (event.clientY - this.panStartY);
  }

  /**
   * Stop panning the preview image
   */
  onPointerUp(): void {
    this.isPanning = false;
  }

  private canSwipe(): boolean {
    return this.zoom === 1 && this.rotation === 0 && !this.isPanning;
  }

  private loadSlidesAround(index: number): void {
    const nextLoaded = new Set(this.loadedSlideIndexes);
    [index - 1, index, index + 1]
      .filter(slideIndex => slideIndex >= 0 && slideIndex < this.galleryImages.length)
      .forEach(slideIndex => nextLoaded.add(slideIndex));
    this.loadedSlideIndexes = nextLoaded;
  }

  private resetPan(): void {
    this.panX = 0;
    this.panY = 0;
  }

}
