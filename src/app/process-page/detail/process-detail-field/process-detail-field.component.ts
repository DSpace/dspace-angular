import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'ds-process-detail-field',
  templateUrl: './process-detail-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    TranslatePipe,
  ],
})
/**
 * A component displaying a single detail about a DSpace Process
 */
export class ProcessDetailFieldComponent {
  /**
   * I18n message for the header
   */
  @Input() title: string;
}
