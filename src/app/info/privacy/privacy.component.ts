import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { PrivacyContentComponent } from './privacy-content/privacy-content.component';

@Component({
  selector: 'ds-base-privacy',
  templateUrl: './privacy.component.html',
  styleUrls: ['./privacy.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    PrivacyContentComponent,
  ],
})
/**
 * Component displaying the Privacy Statement
 */
export class PrivacyComponent {
}
