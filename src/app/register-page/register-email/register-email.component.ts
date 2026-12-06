import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { TYPE_REQUEST_REGISTER } from '../../register-email-form/register-email-form.component';
import { ThemedRegisterEmailFormComponent } from '../../register-email-form/themed-registry-email-form.component';

@Component({
  selector: 'ds-base-register-email',
  styleUrls: ['./register-email.component.scss'],
  templateUrl: './register-email.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ThemedRegisterEmailFormComponent,
  ],
})
/**
 * Component responsible the email registration step when registering as a new user
 */
export class RegisterEmailComponent {
  typeRequest = TYPE_REQUEST_REGISTER;
}
