import {
  AsyncPipe,
  NgClass,
} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { NavbarComponent as BaseComponent } from '../../../../app/navbar/navbar.component';
import { slideMobileNav } from '../../../../app/shared/animations/slide';
import { ThemedUserMenuComponent } from '../../../../app/shared/auth-nav-menu/user-menu/themed-user-menu.component';
import { MenuComponentLoaderComponent } from '../../../../app/shared/menu/menu-component-loader/menu-component-loader.component';

@Component({
  selector: 'ds-themed-navbar',
  // styleUrls: ['./navbar.component.scss'],
  styleUrls: ['../../../../app/navbar/navbar.component.scss'],
  // templateUrl: './navbar.component.html',
  templateUrl: '../../../../app/navbar/navbar.component.html',
  animations: [slideMobileNav],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    MenuComponentLoaderComponent,
    NgbDropdownModule,
    NgClass,
    ThemedUserMenuComponent,
    TranslatePipe,
  ],
})
export class NavbarComponent extends BaseComponent {
}
