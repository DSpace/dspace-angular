import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { LangSwitchComponent as BaseComponent } from '../../../../../app/shared/lang-switch/lang-switch.component';

@Component({
  selector: 'ds-themed-lang-switch',
  // styleUrls: ['./lang-switch.component.scss'],
  styleUrls: ['../../../../../app/shared/lang-switch/lang-switch.component.scss'],
  // templateUrl: './lang-switch.component.html',
  templateUrl: '../../../../../app/shared/lang-switch/lang-switch.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NgbDropdownModule,
    TranslatePipe,
  ],
})
export class LangSwitchComponent extends BaseComponent {
}
