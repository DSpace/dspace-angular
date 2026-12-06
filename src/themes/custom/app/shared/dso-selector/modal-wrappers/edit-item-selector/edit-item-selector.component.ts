import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { DSOSelectorComponent } from '../../../../../../../app/shared/dso-selector/dso-selector/dso-selector.component';
import { EditItemSelectorComponent as BaseComponent } from '../../../../../../../app/shared/dso-selector/modal-wrappers/edit-item-selector/edit-item-selector.component';

@Component({
  selector: 'ds-themed-edit-item-selector',
  // styleUrls: ['./edit-item-selector.component.scss'],
  // templateUrl: './edit-item-selector.component.html',
  templateUrl: '../../../../../../../app/shared/dso-selector/modal-wrappers/dso-selector-modal-wrapper.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DSOSelectorComponent,
    TranslatePipe,
  ],
})
export class EditItemSelectorComponent extends BaseComponent {
}
