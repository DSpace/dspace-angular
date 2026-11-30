import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  ActivatedRoute,
  Router,
} from '@angular/router';
import { RouteService } from '@dspace/core/services/route.service';
import { MockActivatedRoute } from '@dspace/core/testing/active-router.mock';
import { HostWindowServiceStub } from '@dspace/core/testing/host-window-service.stub';
import { loaderTabs } from '@dspace/core/testing/layout-tab.mocks';
import { RouterMock } from '@dspace/core/testing/router.mock';
import { of } from 'rxjs';

import { DsoEditMenuComponent } from '../../../shared/dso-page/dso-edit-menu/dso-edit-menu.component';
import { HostWindowService } from '../../../shared/host-window.service';
import { ThemedResultsBackButtonComponent } from '../../../shared/results-back-button/themed-results-back-button.component';
import { DynamicLayoutMatrixComponent } from '../../dynamic-layout-matrix/dynamic-layout-matrix.component';
import { DynamicLayoutNavbarComponent } from '../dynamic-layout-horizontal/dynamic-layout-navbar/dynamic-layout-navbar.component';
import { DynamicLayoutSidebarComponent } from './dynamic-layout-sidebar/dynamic-layout-sidebar.component';
import { DynamicLayoutVerticalComponent } from './dynamic-layout-vertical.component';

describe('DynamicLayoutVerticalComponent', () => {
  let component: DynamicLayoutVerticalComponent;
  let fixture: ComponentFixture<DynamicLayoutVerticalComponent>;
  let routeService: jasmine.SpyObj<RouteService>;

  beforeEach(async () => {
    routeService = jasmine.createSpyObj('RouteService', {
      getPreviousUrl: of('/search?query=test'),
      storeUrlInSession: undefined,
      getUrlFromSession: null,
    });
    await TestBed.configureTestingModule({
      imports: [DynamicLayoutVerticalComponent],
      providers: [
        { provide: HostWindowService, useValue: new HostWindowServiceStub(1200) },
        { provide: Router, useValue: new RouterMock() },
        { provide: RouteService, useValue: routeService },
        { provide: ActivatedRoute, useValue: new MockActivatedRoute() },
      ],
    })
      .overrideComponent(DynamicLayoutVerticalComponent, { remove: { imports: [DynamicLayoutSidebarComponent, DynamicLayoutMatrixComponent, DynamicLayoutNavbarComponent, DsoEditMenuComponent, ThemedResultsBackButtonComponent] } }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DynamicLayoutVerticalComponent);
    component = fixture.componentInstance;
    component.tabs = loaderTabs;
    component.leadingTabs = [];
    component.showContextMenu = true;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show sidebar', () => {
    expect(fixture.debugElement.query(By.css('ds-dynamic-layout-sidebar'))).toBeTruthy();
  });

  describe('back button', () => {
    it('should be rendered to the left of the edit menu', () => {
      const container = fixture.debugElement.query(By.css('ds-results-back-button')).parent.nativeElement;
      const children = Array.from(container.children) as HTMLElement[];
      expect(children.map((el) => el.tagName.toLowerCase())).toEqual(['ds-results-back-button', 'ds-dso-edit-menu']);
    });

    it('should not be shown when a leading tab is configured', () => {
      component.leadingTabs = [loaderTabs[0]];
      fixture.componentRef.changeDetectorRef.detectChanges();
      expect(fixture.debugElement.query(By.css('ds-results-back-button'))).toBeNull();
    });

    it('should not be shown when there is no allowed previous url', () => {
      routeService.getPreviousUrl.and.returnValue(of('/entities/publication/123'));
      fixture = TestBed.createComponent(DynamicLayoutVerticalComponent);
      fixture.componentInstance.tabs = loaderTabs;
      fixture.componentInstance.leadingTabs = [];
      fixture.componentInstance.showContextMenu = true;
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.css('ds-results-back-button'))).toBeNull();
    });
  });
});
