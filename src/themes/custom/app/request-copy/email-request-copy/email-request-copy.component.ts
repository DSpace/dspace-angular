import {
  AsyncPipe,
  NgClass,
} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { EmailRequestCopyComponent as BaseComponent } from '../../../../../app/request-copy/email-request-copy/email-request-copy.component';
import { BtnDisabledDirective } from '../../../../../app/shared/btn-disabled.directive';

@Component({
  selector: 'ds-themed-email-request-copy',
  // styleUrls: ['./email-request-copy.component.scss'],
  styleUrls: ['../../../../../app/request-copy/email-request-copy/email-request-copy.component.scss'],
  // templateUrl: './email-request-copy.component.html',
  templateUrl: '../../../../../app/request-copy/email-request-copy/email-request-copy.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    BtnDisabledDirective,
    FormsModule,
    NgbDropdownModule,
    NgClass,
    TranslatePipe,
  ],
})
export class EmailRequestCopyComponent extends BaseComponent {
}
