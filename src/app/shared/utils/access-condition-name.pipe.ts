import {
  Pipe,
  PipeTransform,
} from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

/**
 * Prefix of the i18n keys of the access condition options configured in the backend's
 * access-conditions.xml, e.g. `access-condition-option.openaccess`.
 */
export const ACCESS_CONDITION_OPTION_PREFIX = 'access-condition-option.';

/**
 * The label of an access condition option (or of a resource policy named after one).
 * The backend only sends the option's `name`. It is looked up as
 * `access-condition-option.<name>` in the current language, then in the fallback
 * language; when neither has it, the name itself is returned, so custom options
 * without a translation keep showing their configured name.
 */
export function accessConditionLabel(translate: TranslateService, name: string): string {
  if (!name) {
    return name;
  }
  const key = ACCESS_CONDITION_OPTION_PREFIX + name;
  const label = translate.instant(key);
  return label && label !== key ? label : name;
}

/**
 * Template form of {@link accessConditionLabel}:
 * {{ 'openaccess' | dsAccessConditionName }} -> 'Open access'
 *
 * Impure, like the translate pipe, so it follows a language switch.
 */
@Pipe({
  name: 'dsAccessConditionName',
  standalone: true,
  pure: false,
})
export class AccessConditionNamePipe implements PipeTransform {
  constructor(private translate: TranslateService) {
  }

  transform(name: string): string {
    return accessConditionLabel(this.translate, name);
  }
}
