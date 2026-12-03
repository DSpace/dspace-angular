import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

import { ThemedComponent } from '../../shared/theme-support/themed.component';
import { TopLevelCommunityListComponent } from './top-level-community-list.component';

@Component({
  selector: 'ds-top-level-community-list',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: '../../shared/theme-support/themed.component.html',
})
export class ThemedTopLevelCommunityListComponent extends ThemedComponent<TopLevelCommunityListComponent> {
  protected inAndOutputNames: (keyof TopLevelCommunityListComponent & keyof this)[];

  protected getComponentName(): string {
    return 'TopLevelCommunityListComponent';
  }

  protected importThemedComponent(themeName: string): Promise<any> {
    return import(`../../../themes/${themeName}/app/home-page/top-level-community-list/top-level-community-list.component`);
  }

  protected importUnthemedComponent(): Promise<any> {
    return import(`./top-level-community-list.component`);
  }

}
