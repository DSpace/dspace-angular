import { DebugElement } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OpfDataResponse } from '@dspace/core/testing/section-opf-policies.service.mock';
import { provideTranslateService } from '@ngx-translate/core';

import { MetadataInformationComponent } from './metadata-information.component';

describe('MetadataInformationComponent', () => {
  let component: MetadataInformationComponent;
  let fixture: ComponentFixture<MetadataInformationComponent>;
  let de: DebugElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        MetadataInformationComponent,
      ],
      providers: [provideTranslateService()],
    })
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(MetadataInformationComponent);
    component = fixture.componentInstance;
    de = fixture.debugElement;
    component.metadata = OpfDataResponse.opfResponse.metadata;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show 4 rows', () => {
    expect(de.queryAll(By.css('.row')).length).toEqual(4);
  });

});
