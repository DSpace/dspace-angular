import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { LoginPageComponent as BaseComponent } from '../../../../app/login-page/login-page.component';
import { ThemedLogInComponent } from '../../../../app/shared/log-in/themed-log-in.component';

@Component({
  selector: 'ds-themed-login-page',
  // styleUrls: ['./login-page.component.scss'],
  styleUrls: ['../../../../app/login-page/login-page.component.scss'],
  // templateUrl: './login-page.component.html'
  templateUrl: '../../../../app/login-page/login-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ThemedLogInComponent,
    TranslatePipe,
  ],
})
export class LoginPageComponent extends BaseComponent {
}
