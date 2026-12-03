
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { Journal } from '@dspace/core/submission/models/opf-policies-details.model';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * This component represents a section that contains the journal publication information.
 */
@Component({
  selector: 'ds-publication-information',
  templateUrl: './publication-information.component.html',
  styleUrls: ['./publication-information.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    TranslatePipe,
  ],
})
export class PublicationInformationComponent {
  /**
   * Journal to show information from
   */
  @Input() journal: Journal;

}
