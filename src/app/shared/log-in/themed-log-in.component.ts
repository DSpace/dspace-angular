import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { AuthMethodType } from '@dspace/core/auth/models/auth.method-type';

import { ThemedComponent } from '../theme-support/themed.component';
import { LogInComponent } from './log-in.component';

/**
 * Themed wrapper for {@link LogInComponent}
 */
@Component({
  selector: 'ds-log-in',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './../theme-support/themed.component.html',
})
export class ThemedLogInComponent extends ThemedComponent<LogInComponent> {

  @Input() isStandalonePage: boolean;

  @Input() excludedAuthMethod: AuthMethodType;

  @Input() showRegisterLink: boolean;

  protected inAndOutputNames: (keyof LogInComponent & keyof this)[] = [
    'isStandalonePage', 'excludedAuthMethod', 'showRegisterLink',
  ];

  protected getComponentName(): string {
    return 'LogInComponent';
  }

  protected importThemedComponent(themeName: string): Promise<any> {
    return import(`../../../themes/${themeName}/app/shared/log-in/log-in.component`);
  }

  protected importUnthemedComponent(): Promise<any> {
    return import('./log-in.component');
  }

}
