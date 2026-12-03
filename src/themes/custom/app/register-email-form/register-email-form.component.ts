import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import {
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { AlertComponent } from 'src/app/shared/alert/alert.component';
import { GoogleRecaptchaComponent } from 'src/app/shared/google-recaptcha/google-recaptcha.component';

import { RegisterEmailFormComponent as BaseComponent } from '../../../../app/register-email-form/register-email-form.component';
import { BtnDisabledDirective } from '../../../../app/shared/btn-disabled.directive';

@Component({
  selector: 'ds-themed-register-email-form',
  // templateUrl: './register-email-form.component.html',
  templateUrl: '../../../../app/register-email-form/register-email-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AlertComponent,
    AsyncPipe,
    BtnDisabledDirective,
    FormsModule,
    GoogleRecaptchaComponent,
    ReactiveFormsModule,
    TranslatePipe,
  ],
})
export class RegisterEmailFormComponent extends BaseComponent {
}
