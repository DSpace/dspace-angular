import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { MyDSpaceStatusBadgeComponent as BaseComponent } from '../../../../../../../../app/shared/object-collection/shared/badges/my-dspace-status-badge/my-dspace-status-badge.component';

@Component({
  selector: 'ds-themed-my-dspace-status-badge',
  // styleUrls: ['./my-dspace-status-badge.component.scss'],
  styleUrls: ['../../../../../../../../app/shared/object-collection/shared/badges/my-dspace-status-badge/my-dspace-status-badge.component.scss'],
  // templateUrl: './my-dspace-status-badge.component.html',
  templateUrl: '../../../../../../../../app/shared/object-collection/shared/badges/my-dspace-status-badge/my-dspace-status-badge.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    TranslatePipe,
  ],
})
export class MyDSpaceStatusBadgeComponent extends BaseComponent {
}
