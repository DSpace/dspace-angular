import { KeyValuePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { Policy } from '@dspace/core/submission/models/opf-policies-details.model';
import { TranslatePipe } from '@ngx-translate/core';

import { AlertType } from '../../../../shared/alert/alert-type';
import { ContentAccordionComponent } from '../content-accordion/content-accordion.component';

/**
 * This component represents a section that contains the publisher policy information.
 */
@Component({
  selector: 'ds-publisher-policy',
  templateUrl: './publisher-policy.component.html',
  styleUrls: ['./publisher-policy.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ContentAccordionComponent,
    KeyValuePipe,
    TranslatePipe,
  ],
})
export class PublisherPolicyComponent {

  /**
   * Policy to show information from
   */
  @Input() policy: Policy;


  /**
   * The AlertType enumeration
   * @type {AlertType}
   */
  public AlertTypeEnum = AlertType;

}
