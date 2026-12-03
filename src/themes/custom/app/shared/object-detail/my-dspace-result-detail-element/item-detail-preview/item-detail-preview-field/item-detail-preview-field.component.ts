import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { MetadataDirective } from '../../../../../../../../app/shared/metadata.directive';
import { MetadataFieldWrapperComponent } from '../../../../../../../../app/shared/metadata-field-wrapper/metadata-field-wrapper.component';
import { ItemDetailPreviewFieldComponent as BaseComponent } from '../../../../../../../../app/shared/object-detail/my-dspace-result-detail-element/item-detail-preview/item-detail-preview-field/item-detail-preview-field.component';

@Component({
  selector: 'ds-themed-item-detail-preview-field',
  // templateUrl: './item-detail-preview-field.component.html',
  templateUrl: '../../../../../../../../app/shared/object-detail/my-dspace-result-detail-element/item-detail-preview/item-detail-preview-field/item-detail-preview-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MetadataDirective,
    MetadataFieldWrapperComponent,
    TranslatePipe,
  ],
})
export class ItemDetailPreviewFieldComponent extends BaseComponent {
}
