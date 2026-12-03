import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { ThemedFeedbackFormComponent } from './feedback-form/themed-feedback-form.component';

@Component({
  selector: 'ds-base-feedback',
  templateUrl: './feedback.component.html',
  styleUrls: ['./feedback.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ThemedFeedbackFormComponent,
  ],
})
/**
 * Component displaying the Feedback Statement
 */
export class FeedbackComponent {
}
