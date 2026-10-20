import { CommonModule } from '@angular/common';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';

import { ThemedRegisterEmailFormComponent } from '../../register-email-form/themed-registry-email-form.component';
import { ForgotEmailComponent } from './forgot-email.component';

describe('ForgotEmailComponent', () => {
  let comp: ForgotEmailComponent;
  let fixture: ComponentFixture<ForgotEmailComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [CommonModule, ReactiveFormsModule, ForgotEmailComponent],
      providers: [provideTranslateService()],
    })
      .overrideComponent(ForgotEmailComponent, {
        remove: {
          imports: [ThemedRegisterEmailFormComponent],
        },
      })
      .compileComponents();
  }));
  beforeEach(() => {
    fixture = TestBed.createComponent(ForgotEmailComponent);
    comp = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should be defined', () => {
    expect(comp).toBeDefined();
  });
});
