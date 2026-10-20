import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { LogOutComponent } from '../shared/log-out/log-out.component';

@Component({
  selector: 'ds-base-logout-page',
  styleUrls: ['./logout-page.component.scss'],
  templateUrl: './logout-page.component.html',
  imports: [
    LogOutComponent,
    TranslatePipe,
  ],
})
export class LogoutPageComponent {

}
