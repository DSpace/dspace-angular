import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthorizedCommunitySelectorComponent } from '../../../../../../../app/shared/dso-selector/dso-selector/authorized-community-selector/authorized-community-selector.component';
import { CreateCollectionParentSelectorComponent as BaseComponent } from '../../../../../../../app/shared/dso-selector/modal-wrappers/create-collection-parent-selector/create-collection-parent-selector.component';

@Component({
  selector: 'ds-themed-create-collection-parent-selector',
  // styleUrls: ['./create-collection-parent-selector.component.scss'],
  // templateUrl: './create-collection-parent-selector.component.html',
  templateUrl: '../../../../../../../app/shared/dso-selector/modal-wrappers/create-collection-parent-selector/create-collection-parent-selector.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AuthorizedCommunitySelectorComponent,
    TranslatePipe,
  ],
})
export class CreateCollectionParentSelectorComponent extends BaseComponent {
}
