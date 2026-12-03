import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ItemPageTitleFieldComponent as BaseComponent } from '../../../../../../../../app/item-page/simple/field-components/specific-field/title/item-page-title-field.component';
import { MetadataDirective } from '../../../../../../../../app/shared/metadata.directive';

@Component({
  selector: 'ds-themed-item-page-title-field',
  // templateUrl: './item-page-title-field.component.html',
  templateUrl: '../../../../../../../../app/item-page/simple/field-components/specific-field/title/item-page-title-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MetadataDirective,
    TranslatePipe,
  ],
})
export class ItemPageTitleFieldComponent extends BaseComponent {
}
