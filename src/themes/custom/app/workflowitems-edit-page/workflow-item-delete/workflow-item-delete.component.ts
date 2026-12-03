import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ModifyItemOverviewComponent } from '../../../../../app/item-page/edit-item-page/modify-item-overview/modify-item-overview.component';
import { VarDirective } from '../../../../../app/shared/utils/var.directive';
import { WorkflowItemDeleteComponent as BaseComponent } from '../../../../../app/workflowitems-edit-page/workflow-item-delete/workflow-item-delete.component';

@Component({
  selector: 'ds-themed-workflow-item-delete',
  // styleUrls: ['workflow-item-delete.component.scss'],
  // templateUrl: './workflow-item-delete.component.html'
  templateUrl: '../../../../../app/workflowitems-edit-page/workflow-item-action-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    ModifyItemOverviewComponent,
    TranslatePipe,
    VarDirective,
  ],
})
export class WorkflowItemDeleteComponent extends BaseComponent {
}
