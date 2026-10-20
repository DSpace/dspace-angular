import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';

import { VarDirective } from '../../../shared/utils/var.directive';
import { DsoEditMetadataHeadersComponent } from './dso-edit-metadata-headers.component';

describe('DsoEditMetadataHeadersComponent', () => {
  let component: DsoEditMetadataHeadersComponent;
  let fixture: ComponentFixture<DsoEditMetadataHeadersComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), DsoEditMetadataHeadersComponent, VarDirective],
      providers: [provideTranslateService()],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DsoEditMetadataHeadersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should display five headers', () => {
    expect(fixture.debugElement.queryAll(By.css('.ds-flex-cell')).length).toEqual(5);
  });
});
