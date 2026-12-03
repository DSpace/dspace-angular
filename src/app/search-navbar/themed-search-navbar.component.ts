import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { ThemedComponent } from '../shared/theme-support/themed.component';
import { SearchNavbarComponent } from './search-navbar.component';

@Component({
  selector: 'ds-search-navbar',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: '../shared/theme-support/themed.component.html',
})
export class ThemedSearchNavbarComponent extends ThemedComponent<SearchNavbarComponent> {

  protected getComponentName(): string {
    return 'SearchNavbarComponent';
  }

  protected importThemedComponent(themeName: string): Promise<any> {
    return import(`../../themes/${themeName}/app/search-navbar/search-navbar.component`);
  }

  protected importUnthemedComponent(): Promise<any> {
    return import(`./search-navbar.component`);
  }

}
