import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { ActivatedRouteStub } from '@dspace/core/testing/active-router.stub';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { PageErrorComponent } from './page-error.component';

describe('PageErrorComponent', () => {
  let component: PageErrorComponent;
  let fixture: ComponentFixture<PageErrorComponent>;
  const activatedRouteStub = Object.assign(new ActivatedRouteStub(), {
    queryParams: of({
      status: 401,
      code: 'orcid.generic-error',
    }),
  });
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        PageErrorComponent,
      ],
      providers: [
        { provide: ActivatedRoute, useValue: activatedRouteStub },
        provideTranslateService(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PageErrorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show error for 401 unauthorized', () => {
    const statusElement = fixture.debugElement.query(By.css('[data-test="status"]')).nativeElement;
    expect(statusElement.innerHTML).toEqual('401');
  });
});
