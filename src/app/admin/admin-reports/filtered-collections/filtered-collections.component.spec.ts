import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { APP_CONFIG } from '@dspace/config/app-config.interface';
import { DspaceRestService } from '@dspace/core/dspace-rest/dspace-rest.service';
import { RawRestResponse } from '@dspace/core/dspace-rest/raw-rest-response.model';
import {
  NgbAccordion,
  NgbAccordionModule,
} from '@ng-bootstrap/ng-bootstrap';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { environment } from '../../../../environments/environment.test';
import { FilteredCollectionsComponent } from './filtered-collections.component';

describe('FiltersComponent', () => {
  let component: FilteredCollectionsComponent;
  let fixture: ComponentFixture<FilteredCollectionsComponent>;
  let formBuilder: FormBuilder;

  const expected = {
    payload: {
      collections: [],
      summary: {
        label: 'Test',
      },
    },
    statusCode: 200,
    statusText: 'OK',
  } as RawRestResponse;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [NgbAccordionModule,
        FilteredCollectionsComponent],
      providers: [
        FormBuilder,
        DspaceRestService,
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: APP_CONFIG, useValue: environment },
      ],
    });
  }));

  beforeEach(waitForAsync(() => {
    formBuilder = TestBed.inject(FormBuilder);

    fixture = TestBed.createComponent(FilteredCollectionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should be displaying the filters panel initially', () => {
    let accordion: NgbAccordion = component.accordionComponent;
    expect(accordion.isExpanded('filters')).toBeTrue();
  });

  describe('toggle', () => {
    beforeEach(() => {
      spyOn(component, 'getFilteredCollections').and.returnValue(of(expected));
      spyOn(component.results, 'deserialize');
      spyOn(component.accordionComponent, 'expand').and.callThrough();
      spyOn(component.accordionComponent, 'collapse').and.callThrough();
      component.submit();
      fixture.detectChanges();
    });

    it('should be displaying the collections panel after submitting', waitForAsync(() => {
      fixture.whenStable().then(() => {
        expect(component.accordionComponent.expand).toHaveBeenCalledWith('collections');
        expect(component.accordionComponent.isExpanded('collections')).toBeTrue();
      });
    }));

    it('should collapse the filters panel after submitting', waitForAsync(() => {
      fixture.whenStable().then(() => {
        expect(component.accordionComponent.isExpanded('filters')).toBeFalse();
      });
    }));
  });

  it('should allow both accordions to be open at the same time', () => {
    let accordion: NgbAccordion = component.accordionComponent;
    accordion.expand('filters');
    accordion.expand('collections');
    expect(accordion.isExpanded('filters')).toBeTrue();
    expect(accordion.isExpanded('collections')).toBeTrue();
  });
});
