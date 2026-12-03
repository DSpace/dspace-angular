import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { SubmissionSubmitComponent as BaseComponent } from '../../../../../app/submission/submit/submission-submit.component';

@Component({
  selector: 'ds-themed-submission-submit',
  // styleUrls: ['./submission-submit.component.scss'],
  styleUrls: ['../../../../../app/submission/submit/submission-submit.component.scss'],
  // templateUrl: './submission-submit.component.html'
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: '../../../../../app/submission/submit/submission-submit.component.html',
})
export class SubmissionSubmitComponent extends BaseComponent {
}
