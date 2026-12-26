import { TranslateService } from '@ngx-translate/core';

import {
  accessConditionLabel,
  AccessConditionNamePipe,
} from './access-condition-name.pipe';

describe('AccessConditionNamePipe', () => {
  let translate: jasmine.SpyObj<TranslateService>;
  let pipe: AccessConditionNamePipe;

  beforeEach(() => {
    translate = jasmine.createSpyObj('TranslateService', ['instant']);
    translate.instant.and.callFake((key: string) =>
      key === 'access-condition-option.openaccess' ? 'Nyilvános' : key);
    pipe = new AccessConditionNamePipe(translate);
  });

  it('should translate a known option name', () => {
    expect(pipe.transform('openaccess')).toBe('Nyilvános');
    expect(translate.instant).toHaveBeenCalledWith('access-condition-option.openaccess');
  });

  it('should fall back to the raw name when there is no translation', () => {
    expect(pipe.transform('Some group name')).toBe('Some group name');
  });

  it('should pass empty names through without a lookup', () => {
    expect(accessConditionLabel(translate, '')).toBe('');
    expect(accessConditionLabel(translate, undefined)).toBeUndefined();
    expect(translate.instant).not.toHaveBeenCalled();
  });
});
