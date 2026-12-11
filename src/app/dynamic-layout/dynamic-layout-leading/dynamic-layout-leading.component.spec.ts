import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouteService } from '@dspace/core/services/route.service';
import { RouterMock } from '@dspace/core/testing/router.mock';
import { of } from 'rxjs';

import { DsoEditMenuComponent } from '../../shared/dso-page/dso-edit-menu/dso-edit-menu.component';
import { ThemedResultsBackButtonComponent } from '../../shared/results-back-button/themed-results-back-button.component';
import { DynamicLayoutMatrixComponent } from '../dynamic-layout-matrix/dynamic-layout-matrix.component';
import { DynamicLayoutLeadingComponent } from './dynamic-layout-leading.component';

describe('DynamicLayoutLeadingComponent', () => {
  let component: DynamicLayoutLeadingComponent;
  let fixture: ComponentFixture<DynamicLayoutLeadingComponent>;
  let routeService: jasmine.SpyObj<RouteService>;
  let router: RouterMock;

  const createComponent = (previousUrl: string, storedUrl: string | null = null, showContextMenu = true) => {
    routeService.getPreviousUrl.and.returnValue(of(previousUrl));
    routeService.getUrlFromSession.and.returnValue(storedUrl);
    fixture = TestBed.createComponent(DynamicLayoutLeadingComponent);
    component = fixture.componentInstance;
    component.showContextMenu = showContextMenu;
    fixture.detectChanges();
  };

  const backButton = () => fixture.debugElement.query(By.css('ds-results-back-button'));

  beforeEach(async () => {
    routeService = jasmine.createSpyObj('RouteService', ['getPreviousUrl', 'storeUrlInSession', 'getUrlFromSession']);
    router = new RouterMock();

    await TestBed.configureTestingModule({
      imports: [DynamicLayoutLeadingComponent],
      providers: [
        { provide: RouteService, useValue: routeService },
        { provide: Router, useValue: router },
      ],
    })
      .overrideComponent(DynamicLayoutLeadingComponent, {
        remove: { imports: [DynamicLayoutMatrixComponent, DsoEditMenuComponent, ThemedResultsBackButtonComponent] },
      }).compileComponents();
  });

  it('should create', () => {
    createComponent('/search?query=test');
    expect(component).toBeTruthy();
  });

  describe('back button', () => {
    it('should be shown when coming from an allowed route and store the url in session', () => {
      createComponent('/search?query=test');
      expect(backButton()).toBeTruthy();
      expect(routeService.storeUrlInSession).toHaveBeenCalledWith('item-previous-url', '/search?query=test');
    });

    it('should be shown when the previous url is not allowed but an allowed one is stored in session', () => {
      createComponent('/entities/publication/123', '/browse/title');
      expect(backButton()).toBeTruthy();
    });

    it('should be hidden when no allowed url is available', () => {
      createComponent('/entities/publication/123');
      expect(backButton()).toBeNull();
    });

    it('should be shown even when the context menu is hidden', () => {
      createComponent('/search', null, false);
      expect(backButton()).toBeTruthy();
      expect(fixture.debugElement.query(By.css('ds-dso-edit-menu'))).toBeNull();
    });

    it('should be rendered to the left of the edit menu', () => {
      createComponent('/search');
      const children = Array.from(fixture.debugElement.query(By.css('.container')).nativeElement.children) as HTMLElement[];
      expect(children.map((el) => el.tagName.toLowerCase())).toEqual(['ds-results-back-button', 'ds-dso-edit-menu']);
    });

    it('should navigate to the stored previous url on back', () => {
      createComponent('/search?query=test');
      component.back();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/search?query=test');
    });
  });
});
