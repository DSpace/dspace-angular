import { Injectable } from '@angular/core';
import {
  hasNoValue,
  hasValue,
} from '@dspace/shared/utils/empty.util';
import {
  defer,
  Observable,
  of,
} from 'rxjs';
import {
  filter,
  map,
  switchMap,
  take,
} from 'rxjs/operators';

import { dataService } from '../cache/builders/build-decorators';
import { RemoteDataBuildService } from '../cache/builders/remote-data-build.service';
import { ObjectCacheService } from '../cache/object-cache.service';
import { FollowLinkConfig } from '../shared/follow-link-config.model';
import { HALEndpointService } from '../shared/hal-endpoint.service';
import { BaseDataService } from './base/base-data.service';
import { RemoteData } from './remote-data';
import { GetRequest } from './request.models';
import { RequestService } from './request.service';
import { RequestEntry } from './request-entry.model';
import {
  hasCompleted,
  isLoading,
} from './request-entry-state.model';
import { Root } from './root.model';
import { ROOT } from './root.resource-type';

/**
 * A service to retrieve the {@link Root} object from the REST API.
 */
@Injectable({ providedIn: 'root' })
@dataService(ROOT)
export class RootDataService extends BaseDataService<Root> {
  constructor(
    protected requestService: RequestService,
    protected rdbService: RemoteDataBuildService,
    protected objectCache: ObjectCacheService,
    protected halService: HALEndpointService,
  ) {
    super('', requestService, rdbService, objectCache, halService, 6 * 60 * 60 * 1000);
  }

  /**
   * Check if root endpoint is available
   *
   * This does not go through {@link findRoot}, because findRoot skips stale responses. A root
   * request that is marked stale while it is in flight (e.g. by
   * BrowserInitService.externalAuthCheck(), which marks all REST requests stale) completes as
   * stale, and no new request is sent while it is in flight, so findRoot would never emit.
   *
   * On subscribe, this sends a root request unless there is a usable one, and waits for the
   * request that is used to complete. A stale response of that request counts as well.
   */
  checkServerAvailability(): Observable<boolean> {
    return defer(() => {
      const rootHref = this.halService.getRootHref();
      const request = new GetRequest(this.requestService.generateRequestId(), rootHref);
      request.responseMsToLive = this.responseMsToLive;
      return this.getRootRequestUUID(request).pipe(
        switchMap((uuid: string) => this.requestService.getByUUID(uuid)),
        filter((entry: RequestEntry) => hasValue(entry) && hasCompleted(entry.state)),
        take(1),
        map((entry: RequestEntry) => entry.response.statusCode === 200),
      );
    });
  }

  /**
   * Send the given root request, unless there is a usable one, and emit the uuid of the request
   * to wait for. This follows the order of {@link RequestService.shouldDispatchRequest} for a GET
   * request that may use a cached version, but looks at each source only once, so the request it
   * waits for is the one that made it skip sending.
   * @param request the root request to send
   */
  protected getRootRequestUUID(request: GetRequest): Observable<string> {
    if (this.requestService.isPending(request)) {
      // A root request is in flight and not stale, or it was just sent and is not in the store yet.
      return this.getLoadingRootRequestUUID(request.href);
    }

    // The root request in the cache: usable if it has a response that is not stale and has not
    // expired, or if it is still in flight, possibly marked stale.
    const cachedEntry = this.getCurrentValue(this.requestService.getByHref(request.href));
    if (this.requestService.isValid(cachedEntry)) {
      return of(cachedEntry.request.uuid);
    }

    // The request the Root object in the object cache came with, if that one is still usable.
    const objectCacheEntry = this.getCurrentValue(this.objectCache.getByHref(request.href));
    const objectRequestUUID = objectCacheEntry?.requestUUIDs?.[0];
    if (hasValue(objectRequestUUID) &&
      this.requestService.isValid(this.getCurrentValue(this.requestService.getByUUID(objectRequestUUID)))) {
      return of(objectRequestUUID);
    }

    // Nothing usable: send a new request. Nothing is pending, so send() shouldn't refuse it. If it
    // does, another root request is pending after all: wait for that one.
    if (this.requestService.send(request, false)) {
      return of(request.uuid);
    }
    return this.getLoadingRootRequestUUID(request.href);
  }

  /**
   * Emit the uuid of the first root request in the store that is still loading. An entry that has
   * already completed is a previous request.
   * @param rootHref the href of the root endpoint
   */
  private getLoadingRootRequestUUID(rootHref: string): Observable<string> {
    return this.requestService.getByHref(rootHref).pipe(
      filter((entry: RequestEntry) => hasValue(entry) && isLoading(entry.state)),
      take(1),
      map((entry: RequestEntry) => entry.request.uuid),
    );
  }

  /**
   * The value the given store observable has right now, or undefined if it has none
   */
  private getCurrentValue<T>(source$: Observable<T>): T {
    let value: T;
    source$.pipe(take(1)).subscribe((v: T) => value = v).unsubscribe();
    return value;
  }

  /**
   * Find the {@link Root} object of the REST API
   * @param useCachedVersionIfAvailable If this is true, the request will only be sent if there's
   *                                    no valid cached version. Defaults to true
   * @param reRequestOnStale            Whether or not the request should automatically be re-
   *                                    requested after the response becomes stale
   * @param linksToFollow               List of {@link FollowLinkConfig} that indicate which
   *                                    {@link HALLink}s should be automatically resolved
   */
  findRoot(useCachedVersionIfAvailable = true, reRequestOnStale = true, ...linksToFollow: FollowLinkConfig<Root>[]): Observable<RemoteData<Root>> {
    return this.findByHref(this.halService.getRootHref(), useCachedVersionIfAvailable, reRequestOnStale, ...linksToFollow);
  }

  /**
   * Set the cached root endpoint response to stale, so the next request for it goes to the REST API.
   *
   * A root request that is still in flight is left alone: its response shows whether the backend
   * is up just as well, so the {@link ServerCheckGuard} of the next navigation can wait for it.
   */
  invalidateRootCache() {
    const rootHref = this.halService.getRootHref();
    this.requestService.getByHref(rootHref).pipe(
      take(1),
    ).subscribe((entry: RequestEntry) => {
      if (hasNoValue(entry) || !isLoading(entry.state)) {
        this.requestService.setStaleByHref(rootHref);
      }
    });
  }
}
