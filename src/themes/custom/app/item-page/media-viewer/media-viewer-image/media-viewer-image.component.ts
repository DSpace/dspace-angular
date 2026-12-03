import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { EmblaCarouselDirective } from 'embla-carousel-angular';

import { MediaViewerImageComponent as BaseComponent } from '../../../../../../app/item-page/media-viewer/media-viewer-image/media-viewer-image.component';
import { BtnDisabledDirective } from '../../../../../../app/shared/btn-disabled.directive';

@Component({
  selector: 'ds-themed-media-viewer-image',
  // templateUrl: './media-viewer-image.component.html',
  templateUrl: '../../../../../../app/item-page/media-viewer/media-viewer-image/media-viewer-image.component.html',
  // styleUrls: ['./media-viewer-image.component.scss'],
  styleUrls: ['../../../../../../app/item-page/media-viewer/media-viewer-image/media-viewer-image.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    BtnDisabledDirective,
    EmblaCarouselDirective,
    TranslatePipe,
  ],
})
export class MediaViewerImageComponent extends BaseComponent {
}
