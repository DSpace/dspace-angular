import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { ResultsBackButtonComponent as BaseComponent } from '../../../../../app/shared/results-back-button/results-back-button.component';

@Component({
  selector: 'ds-themed-results-back-button',
  // styleUrls: ['./results-back-button.component.scss'],
  styleUrls: ['../../../../../app/shared/results-back-button/results-back-button.component.scss'],
  //templateUrl: './results-back-button.component.html',
  templateUrl: '../../../../../app/shared/results-back-button/results-back-button.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
  ],
})
export class ResultsBackButtonComponent extends BaseComponent {
}
