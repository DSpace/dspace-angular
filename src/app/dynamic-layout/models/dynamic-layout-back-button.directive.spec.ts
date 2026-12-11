import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouteService } from '@dspace/core/services/route.service';
import { RouterMock } from '@dspace/core/testing/router.mock';
import { of } from 'rxjs';

import { DynamicLayoutBackButtonDirective } from './dynamic-layout-back-button.directive';

@Component({
  selector: 'ds-test-back-button',
  template: '',
})
class TestBackButtonComponent extends DynamicLayoutBackButtonDirective {}

describe('DynamicLayoutBackButtonDirective', () => {
  let component: TestBackButtonComponent;
  let routeService: jasmine.SpyObj<RouteService>;
  let router: RouterMock;

  const SESSION_KEY = 'item-previous-url';

  const createComponent = (previousUrl: string, storedUrl: string | null = null) => {
    routeService.getPreviousUrl.and.returnValue(of(previousUrl));
    routeService.getUrlFromSession.and.returnValue(storedUrl);
    component = TestBed.createComponent(TestBackButtonComponent).componentInstance;
  };

  const getShowBackButton = (): boolean => {
    let result: boolean;
    component.showBackButton$.subscribe((value) => result = value);
    return result;
  };

  beforeEach(() => {
    routeService = jasmine.createSpyObj('RouteService', ['getPreviousUrl', 'storeUrlInSession', 'getUrlFromSession']);
    router = new RouterMock();

    TestBed.configureTestingModule({
      imports: [TestBackButtonComponent],
      providers: [
        { provide: RouteService, useValue: routeService },
        { provide: Router, useValue: router },
      ],
    });
  });

  describe('showBackButton$', () => {
    [
      '/home',
      '/search?query=test',
      '/browse/title',
      '/communities/123',
      '/collections/123',
      '/admin/search',
      '/mydspace',
    ].forEach((url) => {
      it(`should emit true and store the url in session when coming from ${url}`, () => {
        createComponent(url);

        expect(getShowBackButton()).toBeTrue();
        expect(routeService.storeUrlInSession).toHaveBeenCalledWith(SESSION_KEY, url);
        expect(routeService.getUrlFromSession).not.toHaveBeenCalled();
      });
    });

    it('should fall back to the url stored in session when the previous url is not allowed', () => {
      createComponent('/entities/publication/123', '/browse/title');

      expect(getShowBackButton()).toBeTrue();
      expect(routeService.getUrlFromSession).toHaveBeenCalledWith(SESSION_KEY);
      expect(routeService.storeUrlInSession).not.toHaveBeenCalled();
    });

    it('should emit false when neither the previous nor the stored url is allowed', () => {
      createComponent('/entities/publication/123', '/entities/person/456');

      expect(getShowBackButton()).toBeFalse();
      expect(routeService.storeUrlInSession).not.toHaveBeenCalled();
    });

    it('should emit false when there is no previous nor stored url', () => {
      createComponent(undefined, null);

      expect(getShowBackButton()).toBeFalse();
    });

    it('should not evaluate the previous url until subscribed', () => {
      createComponent('/search');

      expect(routeService.storeUrlInSession).not.toHaveBeenCalled();
    });
  });

  describe('back', () => {
    it('should navigate to the previous url', () => {
      createComponent('/search?query=test');
      getShowBackButton();

      component.back();

      expect(router.navigateByUrl).toHaveBeenCalledWith('/search?query=test');
    });

    it('should navigate to the url stored in session when the previous url is not allowed', () => {
      createComponent('/entities/publication/123', '/browse/title');
      getShowBackButton();

      component.back();

      expect(router.navigateByUrl).toHaveBeenCalledWith('/browse/title');
    });
  });
});
