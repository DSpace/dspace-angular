import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { CurationFormComponent } from '../../curation-form/curation-form.component';

/**
 * Component responsible for rendering the system wide Curation Task UI
 */
@Component({
  selector: 'ds-admin-curation-task',
  templateUrl: './admin-curation-tasks.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    CurationFormComponent,
    TranslatePipe,
  ],
})
export class AdminCurationTasksComponent {

}
