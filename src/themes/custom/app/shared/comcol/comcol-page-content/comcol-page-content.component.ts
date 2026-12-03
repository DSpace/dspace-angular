import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ComcolPageContentComponent as BaseComponent } from '../../../../../../app/shared/comcol/comcol-page-content/comcol-page-content.component';

@Component({
  selector: 'ds-themed-comcol-page-content',
  // styleUrls: ['./comcol-page-content.component.scss'],
  styleUrls: ['../../../../../../app/shared/comcol/comcol-page-content/comcol-page-content.component.scss'],
  // templateUrl: './comcol-page-content.component.html',
  templateUrl: '../../../../../../app/shared/comcol/comcol-page-content/comcol-page-content.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    TranslatePipe,
  ],
})
export class ComcolPageContentComponent extends BaseComponent {
}
