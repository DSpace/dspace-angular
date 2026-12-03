import { TitleCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnInit,
} from '@angular/core';
import { HealthResponse } from '@dspace/core/shared/health-component.model';
import { NgbAccordionModule } from '@ng-bootstrap/ng-bootstrap';
import {
  TranslatePipe,
  TranslateService,
} from '@ngx-translate/core';

import { ObjNgFor } from '../../shared/utils/object-ngfor.pipe';
import { HealthComponentComponent } from './health-component/health-component.component';
import { HealthStatusComponent } from './health-status/health-status.component';

/**
 * Show the health panel
 */
@Component({
  selector: 'ds-health-panel',
  templateUrl: './health-panel.component.html',
  styleUrls: ['./health-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    HealthComponentComponent,
    HealthStatusComponent,
    NgbAccordionModule,
    ObjNgFor,
    TitleCasePipe,
    TranslatePipe,
  ],
})
export class HealthPanelComponent implements OnInit {

  /**
   * Health endpoint response
   */
  @Input() healthResponse: HealthResponse;

  /**
   * The first active panel id
   */
  activeId: string;

  constructor(private translate: TranslateService) {
  }

  ngOnInit(): void {
    this.activeId = Object.keys(this.healthResponse.components)[0];
  }

  /**
   * Return translated label if exist for the given property
   *
   * @param panelKey
   */
  public getPanelLabel(panelKey: string): string {
    const translationKey = `health-page.section.${panelKey}.title`;
    const translation = this.translate.instant(translationKey);

    return (translation === translationKey) ? panelKey : translation;
  }
}
