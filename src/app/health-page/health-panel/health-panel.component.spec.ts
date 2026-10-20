import { CommonModule } from '@angular/common';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HealthResponseObj } from '@dspace/core/testing/health-endpoint.mocks';
import {
  NgbAccordionModule,
  NgbNav,
  NgbNavContent,
  NgbNavItem,
  NgbNavLink,
  NgbNavOutlet,
} from '@ng-bootstrap/ng-bootstrap';
import { provideTranslateService } from '@ngx-translate/core';

import { ObjNgFor } from '../../shared/utils/object-ngfor.pipe';
import { HealthComponentComponent } from './health-component/health-component.component';
import { HealthPanelComponent } from './health-panel.component';
import { HealthStatusComponent } from './health-status/health-status.component';

describe('HealthPanelComponent', () => {
  let component: HealthPanelComponent;
  let fixture: ComponentFixture<HealthPanelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        NgbNav,
        NgbNavContent,
        NgbNavItem,
        NgbNavLink,
        NgbNavOutlet,
        NgbAccordionModule,
        CommonModule,
        BrowserAnimationsModule,
        HealthPanelComponent,
        ObjNgFor,
      ],
      providers: [
        provideTranslateService(),
      ],
    })
      .overrideComponent(HealthPanelComponent, {
        remove: {
          imports: [HealthComponentComponent, HealthStatusComponent],
        },
      })
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(HealthPanelComponent);
    component = fixture.componentInstance;
    component.healthResponse = HealthResponseObj;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render a panel for each component', () => {
    const components = fixture.debugElement.queryAll(By.css('[data-test="component"]'));
    expect(components.length).toBe(5);
  });

});
