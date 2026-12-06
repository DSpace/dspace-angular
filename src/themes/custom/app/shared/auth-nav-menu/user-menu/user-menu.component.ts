import {
  AsyncPipe,
  NgClass,
} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import {
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { UserMenuComponent as BaseComponent } from '../../../../../../app/shared/auth-nav-menu/user-menu/user-menu.component';
import { ThemedLoadingComponent } from '../../../../../../app/shared/loading/themed-loading.component';
import { LogOutComponent } from '../../../../../../app/shared/log-out/log-out.component';

@Component({
  selector: 'ds-themed-user-menu',
  // templateUrl: 'user-menu.component.html',
  templateUrl: '../../../../../../app/shared/auth-nav-menu/user-menu/user-menu.component.html',
  // styleUrls: ['user-menu.component.scss'],
  styleUrls: ['../../../../../../app/shared/auth-nav-menu/user-menu/user-menu.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    LogOutComponent,
    NgClass,
    RouterLink,
    RouterLinkActive,
    ThemedLoadingComponent,
    TranslatePipe,
  ],
})
export class UserMenuComponent extends BaseComponent {
}
