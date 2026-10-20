import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HealthInfoResponseObj } from '@dspace/core/testing/health-endpoint.mocks';
import { NgbAccordionModule } from '@ng-bootstrap/ng-bootstrap';
import { provideTranslateService } from '@ngx-translate/core';

import { ObjNgFor } from '../../shared/utils/object-ngfor.pipe';
import { HealthInfoComponent } from './health-info.component';

describe('HealthInfoComponent', () => {
  let component: HealthInfoComponent;
  let fixture: ComponentFixture<HealthInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        NgbAccordionModule,
        HealthInfoComponent,
        ObjNgFor,
      ],
      providers: [
        provideTranslateService(),
      ],
    })
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(HealthInfoComponent);
    component = fixture.componentInstance;
    component.healthInfoResponse = HealthInfoResponseObj;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should create info component properly', () => {
    const components = fixture.debugElement.queryAll(By.css('[data-test="info-component"]'));
    expect(components.length).toBe(7);
  });
});
