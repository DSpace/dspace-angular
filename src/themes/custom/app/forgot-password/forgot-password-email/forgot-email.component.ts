import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { ForgotEmailComponent as BaseComponent } from '../../../../../app/forgot-password/forgot-password-email/forgot-email.component';
import { ThemedRegisterEmailFormComponent } from '../../../../../app/register-email-form/themed-registry-email-form.component';

@Component({
  selector: 'ds-themed-forgot-email',
  // styleUrls: ['./forgot-email.component.scss'],
  styleUrls: ['../../../../../app/forgot-password/forgot-password-email/forgot-email.component.scss'],
  // templateUrl: './forgot-email.component.html'
  templateUrl: '../../../../../app/forgot-password/forgot-password-email/forgot-email.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ThemedRegisterEmailFormComponent,
  ],
})
export class ForgotEmailComponent extends BaseComponent {
}
