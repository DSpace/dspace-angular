import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { TypeBadgeComponent as BaseComponent } from '../../../../../../../../app/shared/object-collection/shared/badges/type-badge/type-badge.component';

@Component({
  selector: 'ds-themed-type-badge',
  // styleUrls: ['./type-badge.component.scss'],
  // templateUrl: './type-badge.component.html',
  templateUrl: '../../../../../../../../app/shared/object-collection/shared/badges/type-badge/type-badge.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    TranslatePipe,
  ],
})
export class TypeBadgeComponent extends BaseComponent {
}
