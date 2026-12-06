import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { StatusBadgeComponent as BaseComponent } from '../../../../../../../../app/shared/object-collection/shared/badges/status-badge/status-badge.component';

@Component({
  selector: 'ds-themed-status-badge',
  // styleUrls: ['./status-badge.component.scss'],
  // templateUrl: './status-badge.component.html',
  templateUrl: '../../../../../../../../app/shared/object-collection/shared/badges/status-badge/status-badge.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    TranslatePipe,
  ],
})
export class StatusBadgeComponent extends BaseComponent {
}
