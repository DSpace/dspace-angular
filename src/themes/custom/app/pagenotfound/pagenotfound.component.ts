import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { PageNotFoundComponent as BaseComponent } from '../../../../app/pagenotfound/pagenotfound.component';

@Component({
  selector: 'ds-themed-pagenotfound',
  // styleUrls: ['./pagenotfound.component.scss'],
  styleUrls: ['../../../../app/pagenotfound/pagenotfound.component.scss'],
  // templateUrl: './pagenotfound.component.html'
  templateUrl: '../../../../app/pagenotfound/pagenotfound.component.html',
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [
    RouterLink,
    TranslatePipe,
  ],
})
export class PageNotFoundComponent extends BaseComponent {
}
