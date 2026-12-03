import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { ThemedComponent } from 'src/app/shared/theme-support/themed.component';

import { DenyRequestCopyComponent } from './deny-request-copy.component';

/**
 * Themed wrapper for deny-request-copy.component
 */
@Component({
  selector: 'ds-deny-request-copy',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './../../shared/theme-support/themed.component.html',
})
export class ThemedDenyRequestCopyComponent extends ThemedComponent<DenyRequestCopyComponent> {
  protected getComponentName(): string {
    return 'DenyRequestCopyComponent';
  }

  protected importThemedComponent(themeName: string): Promise<any> {
    return import(`../../../themes/${themeName}/app/request-copy/deny-request-copy/deny-request-copy.component`);
  }

  protected importUnthemedComponent(): Promise<any> {
    return import('./deny-request-copy.component');
  }
}
