import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { AccessStatusBadgeComponent as BaseComponent } from '../../../../../../../../app/shared/object-collection/shared/badges/access-status-badge/access-status-badge.component';

@Component({
  selector: 'ds-themed-access-status-badge',
  // styleUrls: ['./access-status-badge.component.scss'],
  // templateUrl: './access-status-badge.component.html',
  templateUrl: '../../../../../../../../app/shared/object-collection/shared/badges/access-status-badge/access-status-badge.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    TranslatePipe,
  ],
})
export class AccessStatusBadgeComponent extends BaseComponent {
}
