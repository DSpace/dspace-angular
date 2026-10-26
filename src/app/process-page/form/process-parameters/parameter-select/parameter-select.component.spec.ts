import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { ScriptParameter } from '@dspace/core/shared/scripts/script-parameter.model';
import { ScriptParameterType } from '@dspace/core/shared/scripts/script-parameter-type.model';
import { provideTranslateService } from '@ngx-translate/core';

import { ParameterValueInputComponent } from '../parameter-value-input/parameter-value-input.component';
import { ParameterSelectComponent } from './parameter-select.component';

describe('ParameterSelectComponent', () => {
  let component: ParameterSelectComponent;
  let fixture: ComponentFixture<ParameterSelectComponent>;
  let scriptParams: ScriptParameter[];

  function init() {
    scriptParams = [
      Object.assign(
        new ScriptParameter(),
        {
          name: '-a',
          type: ScriptParameterType.BOOLEAN,
        },
      ),
      Object.assign(
        new ScriptParameter(),
        {
          name: '-f',
          type: ScriptParameterType.FILE,
        },
      ),
    ];
  }
  beforeEach(async () => {
    init();
    await TestBed.configureTestingModule({
      imports: [FormsModule, ParameterSelectComponent],
      providers: [
        provideTranslateService(),
      ],
    }).overrideComponent(ParameterSelectComponent, {
      remove: {
        imports: [ParameterValueInputComponent],
      },
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ParameterSelectComponent);
    component = fixture.componentInstance;

    component.parameters = scriptParams;
  });

  it('should show the remove button when removable', () => {
    component.removable = true;
    fixture.detectChanges();

    const button = fixture.debugElement.query(By.css('button.remove-button'));
    expect(button).not.toBeNull();
  });

  it('should hide the remove button when not removable', () => {
    component.removable = false;
    fixture.detectChanges();

    const button = fixture.debugElement.query(By.css('button.remove-button'));
    expect(button).toBeNull();
  });
});
