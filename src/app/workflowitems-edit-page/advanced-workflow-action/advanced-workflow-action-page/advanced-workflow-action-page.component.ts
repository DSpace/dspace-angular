import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { AdvancedWorkflowActionType } from '../advanced-workflow-action-type';
import { AdvancedWorkflowActionsLoaderComponent } from '../advanced-workflow-actions-loader/advanced-workflow-actions-loader.component';

/**
 * The Advanced Workflow page containing the correct {@link AdvancedWorkflowActionComponent}
 * based on the route parameters.
 */
@Component({
  selector: 'ds-advanced-workflow-action-page',
  templateUrl: './advanced-workflow-action-page.component.html',
  styleUrls: ['./advanced-workflow-action-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AdvancedWorkflowActionsLoaderComponent,
    TranslatePipe,
  ],
})
export class AdvancedWorkflowActionPageComponent implements OnInit {

  public type: AdvancedWorkflowActionType;

  constructor(
    protected route: ActivatedRoute,
  ) {
  }

  ngOnInit(): void {
    this.type = this.route.snapshot.queryParams.workflow;
  }

}
