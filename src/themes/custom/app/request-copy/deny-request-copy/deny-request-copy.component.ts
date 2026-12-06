import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { DenyRequestCopyComponent as BaseComponent } from '../../../../../app/request-copy/deny-request-copy/deny-request-copy.component';
import { ThemedEmailRequestCopyComponent } from '../../../../../app/request-copy/email-request-copy/themed-email-request-copy.component';
import { ThemedLoadingComponent } from '../../../../../app/shared/loading/themed-loading.component';
import { VarDirective } from '../../../../../app/shared/utils/var.directive';

@Component({
  selector: 'ds-themed-deny-request-copy',
  // styleUrls: ['./deny-request-copy.component.scss'],
  styleUrls: ['../../../../../app/request-copy/deny-request-copy/deny-request-copy.component.scss'],
  // templateUrl: './deny-request-copy.component.html',
  templateUrl: '../../../../../app/request-copy/deny-request-copy/deny-request-copy.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    ThemedEmailRequestCopyComponent,
    ThemedLoadingComponent,
    TranslatePipe,
    VarDirective,
  ],
})
export class DenyRequestCopyComponent extends BaseComponent {
}
