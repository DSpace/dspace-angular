import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { LogoutPageComponent as BaseComponent } from '../../../../app/logout-page/logout-page.component';
import { LogOutComponent } from '../../../../app/shared/log-out/log-out.component';

@Component({
  selector: 'ds-themed-logout-page',
  // styleUrls: ['./logout-page.component.scss'],
  styleUrls: ['../../../../app/logout-page/logout-page.component.scss'],
  // templateUrl: './logout-page.component.html'
  templateUrl: '../../../../app/logout-page/logout-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    LogOutComponent,
    TranslatePipe,
  ],
})
export class LogoutPageComponent extends BaseComponent {
}
