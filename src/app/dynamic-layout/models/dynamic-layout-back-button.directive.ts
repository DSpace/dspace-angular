import {
  Directive,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { RouteService } from '@dspace/core/services/route.service';
import { Observable } from 'rxjs';
import {
  map,
  take,
} from 'rxjs/operators';

import { DynamicLayoutPageDirective } from './dynamic-layout-page.directive';

/**
 * Base class for dynamic layout components that show the "back to results" button.
 */
@Directive()
export abstract class DynamicLayoutBackButtonDirective extends DynamicLayoutPageDirective {

  protected readonly routeService = inject(RouteService);
  protected readonly router = inject(Router);

  /**
   * Session storage key for storing the previous URL before entering item page
   */
  private readonly ITEM_PREVIOUS_URL_SESSION_KEY = 'item-previous-url';

  /**
   * This regex matches previous routes. The button is shown
   * for matching paths and hidden in other cases.
   */
  private readonly previousRoute = /^(\/home|\/search|\/browse|\/communities|\/collections|\/admin\/search|\/mydspace)/;

  /**
   * Stores the previous URL retrieved either from RouteService or sessionStorage
   */
  private storedPreviousUrl: string;

  /**
   * Used to show or hide the back to results button in the view.
   * It is cold: the previous URL is evaluated only when the template subscribes to it.
   */
  readonly showBackButton$: Observable<boolean> = this.routeService.getPreviousUrl().pipe(
    take(1),
    map((url) => {
      const fromRoute = this.pickAllowedPrevious(url);

      if (fromRoute) {
        this.routeService.storeUrlInSession(this.ITEM_PREVIOUS_URL_SESSION_KEY, fromRoute);
        this.storedPreviousUrl = fromRoute;
        return true;
      }

      const storedUrl = this.routeService.getUrlFromSession(this.ITEM_PREVIOUS_URL_SESSION_KEY);
      if (this.pickAllowedPrevious(storedUrl)) {
        this.storedPreviousUrl = storedUrl;
        return true;
      }

      return false;
    }),
  );

  /**
   * Return to the list from the item.
   */
  back = () => {
    void this.router.navigateByUrl(this.storedPreviousUrl);
  };

  /**
   * Helper to check if a URL is from an allowed previous route and return it, otherwise null
   */
  private pickAllowedPrevious(url?: string | null): string | null {
    return url && this.previousRoute.test(url) ? url : null;
  }
}
