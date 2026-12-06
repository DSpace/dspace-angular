import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { BtnDisabledDirective } from '../../../../../../../app/shared/btn-disabled.directive';
import { SubmissionSectionUploadFileComponent as BaseComponent } from '../../../../../../../app/submission/sections/upload/file/section-upload-file.component';
import { SubmissionSectionUploadFileViewComponent } from '../../../../../../../app/submission/sections/upload/file/view/section-upload-file-view.component';

@Component({
  selector: 'ds-themed-submission-upload-section-file',
  // styleUrls: ['./section-upload-file.component.scss'],
  styleUrls: ['../../../../../../../app/submission/sections/upload/file/section-upload-file.component.scss'],
  // templateUrl: './section-upload-file.component.html'
  templateUrl: '../../../../../../../app/submission/sections/upload/file/section-upload-file.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    BtnDisabledDirective,
    SubmissionSectionUploadFileViewComponent,
    TranslatePipe,
  ],
})
export class SubmissionSectionUploadFileComponent extends BaseComponent {
}
