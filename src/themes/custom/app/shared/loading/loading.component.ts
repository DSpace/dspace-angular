import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { LoadingComponent as BaseComponent } from '../../../../../app/shared/loading/loading.component';

@Component({
  selector: 'ds-themed-loading',
  styleUrls: ['../../../../../app/shared/loading/loading.component.scss'],
  // styleUrls: ['./loading.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: '../../../../../app/shared/loading/loading.component.html',
  // templateUrl: './loading.component.html'
})
export class LoadingComponent extends BaseComponent {
}
