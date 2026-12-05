import {
  fakeAsync,
  flush,
  TestBed,
  tick,
} from '@angular/core/testing';
import { APP_CONFIG } from '@dspace/config/app-config.interface';
import { EffectsModule } from '@ngrx/effects';
import {
  Action,
  Store,
  StoreModule,
} from '@ngrx/store';
import {
  Observable,
  of,
  Subscription,
} from 'rxjs';
import {
  take,
  tap,
} from 'rxjs/operators';

import { RemoteDataBuildService } from '../cache/builders/remote-data-build.service';
import { AddToObjectCacheAction } from '../cache/object-cache.actions';
import { ObjectCacheService } from '../cache/object-cache.service';
import { coreReducers } from '../core.reducers';
import { CoreState } from '../core-state.model';
import { UUIDIndexEffects } from '../index/index.effects';
import { HALEndpointService } from '../shared/hal-endpoint.service';
import { UUIDService } from '../shared/uuid.service';
import { createSuccessfulRemoteDataObject$ } from '../utilities/remote-data.utils';
import { RemoteData } from './remote-data';
import {
  RequestErrorAction,
  RequestSuccessAction,
} from './request.actions';
import {
  EndpointMapRequest,
  GetRequest,
} from './request.models';
import { RequestService } from './request.service';
import { RequestEntry } from './request-entry.model';
import {
  isLoading,
  RequestEntryState,
} from './request-entry-state.model';
import { Root } from './root.model';
import { ROOT } from './root.resource-type';
import { RootDataService } from './root-data.service';

describe('RootDataService', () => {
  let service: RootDataService;
  let halService: HALEndpointService;
  let requestService;
  let rootEndpoint;
  let findByHrefSpy;

  beforeEach(() => {
    rootEndpoint = 'root-endpoint';
    halService = jasmine.createSpyObj('halService', {
      getRootHref: rootEndpoint,
    });
    requestService = jasmine.createSpyObj('requestService', {
      setStaleByHref: undefined,
      getByHref: of(undefined),
    });
    service = new RootDataService(requestService, null, null, halService);

    findByHrefSpy = spyOn(service as any, 'findByHref');
    findByHrefSpy.and.returnValue(createSuccessfulRemoteDataObject$({}));
  });

  describe('findRoot', () => {
    let result$: Observable<RemoteData<Root>>;

    beforeEach(() => {
      result$ = service.findRoot();
    });

    it('should call findByHref using the root endpoint', (done) => {
      result$.subscribe(() => {
        expect(findByHrefSpy).toHaveBeenCalledWith(rootEndpoint, true, true);
        done();
      });
    });
  });

  describe(`invalidateRootCache`, () => {
    const entryWithState = (state: RequestEntryState) => ({ state } as RequestEntry);

    it(`should set the cached root request to stale`, () => {
      requestService.getByHref.and.returnValue(of(entryWithState(RequestEntryState.Success)));
      service.invalidateRootCache();
      expect(halService.getRootHref).toHaveBeenCalled();
      expect(requestService.getByHref).toHaveBeenCalledWith(rootEndpoint);
      expect(requestService.setStaleByHref).toHaveBeenCalledWith(rootEndpoint);
    });

    it(`should set the root request to stale if there is none in the cache yet`, () => {
      service.invalidateRootCache();
      expect(requestService.setStaleByHref).toHaveBeenCalledWith(rootEndpoint);
    });

    [
      RequestEntryState.RequestPending,
      RequestEntryState.ResponsePending,
      RequestEntryState.ResponsePendingStale,
    ].forEach((state: RequestEntryState) => {
      it(`should not set the root request to stale while it is still in flight (${state})`, () => {
        requestService.getByHref.and.returnValue(of(entryWithState(state)));
        service.invalidateRootCache();
        expect(requestService.setStaleByHref).not.toHaveBeenCalled();
      });
    });

    [
      RequestEntryState.Error,
      RequestEntryState.SuccessStale,
      RequestEntryState.ErrorStale,
    ].forEach((state: RequestEntryState) => {
      it(`should set a finished root request to stale (${state})`, () => {
        requestService.getByHref.and.returnValue(of(entryWithState(state)));
        service.invalidateRootCache();
        expect(requestService.setStaleByHref).toHaveBeenCalledWith(rootEndpoint);
      });
    });
  });

  // These use the real RequestService and ObjectCacheService, the real core reducers and the real
  // UUIDIndexEffects, so requests, stale marks and the href index behave as in the app. HTTP,
  // RequestEffects and response parsing are left out: respond() dispatches the success or error
  // actions for the root requests that are waiting for a response. The specs run in fakeAsync, so
  // the clock only moves with tick(). Without a tick, all actions get the same timestamp.
  describe('checkServerAvailability', () => {
    const rootHref = 'https://rest.api/server/api';
    const rootTimeToLive = 6 * 60 * 60 * 1000;
    let store: Store<CoreState>;
    let realRequestService: RequestService;
    // the uuids of the root requests whose results the checks reported
    let usedUUIDs: string[];

    let previousCheck: Subscription;

    const subscribe = (check$: Observable<boolean>): boolean[] => {
      const results: boolean[] = [];
      previousCheck = check$.subscribe((available: boolean) => results.push(available));
      return results;
    };

    const check = (): boolean[] => {
      const results = subscribe(service.checkServerAvailability());
      flush();
      return results;
    };

    // what happens when a navigation starts: the router cancels the previous navigation, which
    // unsubscribes from its guards, BrowserInitService invalidates the root, and ServerCheckGuard
    // checks the server again
    const navigate = (): boolean[] => {
      previousCheck?.unsubscribe();
      service.invalidateRootCache();
      return check();
    };

    const rootRequests = (): RequestEntry[] => {
      let requests: { [uuid: string]: RequestEntry };
      store.pipe(take(1)).subscribe((state: any) => requests = state.core['data/request']);
      return Object.values(requests).filter((entry: RequestEntry) => entry.request.href === rootHref);
    };

    const lastRootRequestUUID = (): string => rootRequests()[rootRequests().length - 1].request.uuid;


    // answer every root request that is waiting for its response, and then the ones that were sent
    // because of those answers, each one 100ms later
    const respond = (createAction: (uuid: string) => Action) => {
      for (let round = 0; round < 5; round++) {
        const waiting = rootRequests().filter((entry: RequestEntry) => isLoading(entry.state));
        if (waiting.length === 0) {
          return;
        }
        if (round > 0) {
          tick(100);
        }
        waiting.forEach((entry: RequestEntry) => store.dispatch(createAction(entry.request.uuid)));
        flush();
      }
    };

    // like a 200 response: the Root object goes into the object cache, the request links to it
    const ok = (uuid: string): Action => {
      const root = Object.assign(new Root(), { type: ROOT, _links: { self: { href: rootHref } } });
      store.dispatch(new AddToObjectCacheAction(root, new Date().getTime(), rootTimeToLive, uuid));
      return new RequestSuccessAction(uuid, 200, { href: rootHref });
    };
    // what an unreachable backend gives
    const down = (uuid: string): Action => new RequestErrorAction(uuid, 0, 'Unknown Error');

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [
          StoreModule.forRoot({}),
          StoreModule.forFeature('core', coreReducers),
          EffectsModule.forRoot([UUIDIndexEffects]),
        ],
        providers: [
          { provide: APP_CONFIG, useValue: { cache: { msToLive: { default: 15 * 60 * 1000 } } } },
          { provide: ObjectCacheService, useFactory: (s: Store<CoreState>) => new ObjectCacheService(s, null), deps: [Store] },
          // a real one, so that every request gets its own uuid and can be counted
          UUIDService,
          RequestService,
        ],
      });
      store = TestBed.inject(Store);
      realRequestService = TestBed.inject(RequestService);
      const objectCache = TestBed.inject(ObjectCacheService);
      const rdbService = new RemoteDataBuildService(objectCache, null, realRequestService);
      halService = jasmine.createSpyObj('halService', { getRootHref: rootHref });
      service = new RootDataService(realRequestService, rdbService, objectCache, halService);
      usedUUIDs = [];
      const getRootRequestUUID = (service as any).getRootRequestUUID.bind(service);
      spyOn(service as any, 'getRootRequestUUID').and.callFake((request: GetRequest) => getRootRequestUUID(request).pipe(
        tap((uuid: string) => usedUUIDs.push(uuid)),
      ));
      previousCheck = undefined;
    });

    it(`should report true when the backend answers`, fakeAsync(() => {
      const results = navigate();
      tick(100);
      respond(ok);

      expect(results).toEqual([true]);
      expect(rootRequests().length).toBe(1);
    }));

    it(`should report false when the backend is down`, fakeAsync(() => {
      const results = navigate();
      tick(100);
      respond(down);

      expect(results).toEqual([false]);
    }));

    it(`should reuse a valid root response`, fakeAsync(() => {
      check();
      const firstUUID = lastRootRequestUUID();
      tick(100);
      respond(ok);
      tick(100);
      usedUUIDs = [];

      expect(check()).toEqual([true]);
      expect(rootRequests().length).toBe(1);
      expect(usedUUIDs).toEqual([firstUUID]);
    }));

    it(`should use the request the cached root object came with, if that was for another href`, fakeAsync(() => {
      // e.g. the root object came with a request for the root with other query params
      const otherRequest = new GetRequest(realRequestService.generateRequestId(), `${rootHref}?projection=full`);
      realRequestService.send(otherRequest, false);
      flush();
      store.dispatch(ok(otherRequest.uuid));
      flush();
      tick(100);

      expect(check()).toEqual([true]);
      expect(rootRequests().length).toBe(0);
      expect(usedUUIDs).toEqual([otherRequest.uuid]);
    }));

    it(`should send the request when it is subscribed to, not when it is created`, fakeAsync(() => {
      const check$ = service.checkServerAvailability();
      navigate();
      tick(100);
      respond(ok);
      service.invalidateRootCache();
      flush();

      usedUUIDs = [];
      const results = subscribe(check$);
      flush();
      expect(results).toEqual([]);
      respond(down);

      expect(results).toEqual([false]);
      expect(rootRequests().length).toBe(2);
      expect(usedUUIDs).toEqual([lastRootRequestUUID()]);
    }));

    // The old response must not be used once a new root request is sent, not even when it
    // completed in the same millisecond.
    describe(`when the cached root response is replaced in the same millisecond`, () => {
      it(`should report the new response if it fails after an old success`, fakeAsync(() => {
        navigate();
        tick(100);
        respond(ok);
        const oldUUID = lastRootRequestUUID();
        usedUUIDs = [];

        const results = navigate();
        expect(results).toEqual([]);
        respond(down);

        expect(results).toEqual([false]);
        expect(rootRequests().length).toBe(2);
        expect(usedUUIDs).toEqual([lastRootRequestUUID()]);
        expect(usedUUIDs).not.toContain(oldUUID);
      }));

      it(`should report the new response if it succeeds after an old error`, fakeAsync(() => {
        navigate();
        tick(100);
        respond(down);
        const oldUUID = lastRootRequestUUID();
        usedUUIDs = [];

        const results = navigate();
        expect(results).toEqual([]);
        respond(ok);

        expect(results).toEqual([true]);
        expect(rootRequests().length).toBe(2);
        expect(usedUUIDs).toEqual([lastRootRequestUUID()]);
        expect(usedUUIDs).not.toContain(oldUUID);
      }));
    });

    // e.g. the ServerCheckGuard of several child routes in one navigation
    describe(`when two checks start in the same tick and the cached root response has expired`, () => {
      [
        { name: 'succeeds', respondWith: ok, expected: true },
        { name: 'fails', respondWith: down, expected: false },
      ].forEach(({ name, respondWith, expected }) => {
        it(`should report the new response for both if it ${name}`, fakeAsync(() => {
          check();
          tick(100);
          respond(expected ? down : ok);
          const oldUUID = lastRootRequestUUID();
          usedUUIDs = [];
          // past the time to live of the root response; it is not marked stale yet
          tick(rootTimeToLive + 1);

          const first = subscribe(service.checkServerAvailability());
          const second = subscribe(service.checkServerAvailability());
          flush();
          expect(first).toEqual([]);
          expect(second).toEqual([]);
          respond(respondWith);

          expect(first).toEqual([expected]);
          expect(second).toEqual([expected]);
          expect(rootRequests().length).toBe(2);
          expect(usedUUIDs).toEqual([lastRootRequestUUID(), lastRootRequestUUID()]);
          expect(usedUUIDs).not.toContain(oldUUID);
        }));
      });
    });

    // The cached root response expires right after the check found it valid. The check must
    // stick to that decision, not look at the cache again and then wait for something else.
    describe(`when the cached root response expires right after the check found it valid`, () => {
      let isValid: (entry: RequestEntry) => boolean;
      let crossed: boolean;

      // move the clock past the time to live right after isValid() said yes for the request with
      // the given uuid, when the check has just read it from the cache
      const expireRightAfterTheDecision = (uuid: string) => {
        isValid = realRequestService.isValid;
        crossed = false;
        let armed = false;
        const getCurrentValue = (service as any).getCurrentValue.bind(service);
        spyOn(service as any, 'getCurrentValue').and.callFake((source$: Observable<any>) => {
          const value = getCurrentValue(source$);
          armed = value?.request?.uuid === uuid;
          return value;
        });
        spyOn(realRequestService, 'isValid').and.callFake((entry: RequestEntry) => {
          const valid = isValid(entry);
          if (armed && valid && entry?.request?.uuid === uuid) {
            armed = false;
            tick(2);
            crossed = true;
          }
          return valid;
        });
      };

      const entryIsValidNow = (uuid: string): boolean => {
        let entry: RequestEntry;
        store.pipe(take(1)).subscribe((state: any) => entry = state.core['data/request'][uuid]);
        return isValid(entry);
      };

      it(`should use the response it decided on, if the object cache has no Root`, fakeAsync(() => {
        check();
        tick(100);
        respond(down);
        const errorUUID = lastRootRequestUUID();
        tick(rootTimeToLive - 1);
        usedUUIDs = [];
        expireRightAfterTheDecision(errorUUID);

        expect(check()).toEqual([false]);
        expect(crossed).toBeTrue();
        expect(entryIsValidNow(errorUUID)).toBeFalse();
        expect(rootRequests().length).toBe(1);
        expect(usedUUIDs).toEqual([errorUUID]);
      }));

      it(`should use the response it decided on, if the object cache has a Root from an older request`, fakeAsync(() => {
        check();
        tick(100);
        respond(ok);
        navigate();
        tick(100);
        respond(down);
        const errorUUID = lastRootRequestUUID();
        tick(rootTimeToLive - 1);
        usedUUIDs = [];
        expireRightAfterTheDecision(errorUUID);

        expect(check()).toEqual([false]);
        expect(crossed).toBeTrue();
        expect(entryIsValidNow(errorUUID)).toBeFalse();
        expect(rootRequests().length).toBe(2);
        expect(usedUUIDs).toEqual([errorUUID]);
      }));
    });

    it(`should wait for a root request that shows up, if a new request can't be sent after all`, fakeAsync(() => {
      check();
      tick(100);
      respond(ok);
      service.invalidateRootCache();
      flush();
      // nothing usable is cached, but send() refuses, as if another root request was just sent
      const send = realRequestService.send.bind(realRequestService);
      const sendSpy = spyOn(realRequestService, 'send').and.returnValue(false);
      usedUUIDs = [];

      const results = check();
      expect(results).toEqual([]);
      const otherRequest = new GetRequest(realRequestService.generateRequestId(), rootHref);
      send(otherRequest, false);
      flush();
      respond(down);

      expect(sendSpy).toHaveBeenCalled();
      expect(results).toEqual([false]);
      expect(usedUUIDs).toEqual([otherRequest.uuid]);
    }));

    it(`should wait for an endpoint map request for the root that is in flight`, fakeAsync(() => {
      realRequestService.send(new EndpointMapRequest(realRequestService.generateRequestId(), rootHref), true);
      flush();
      const endpointMapUUID = lastRootRequestUUID();
      tick(100);

      const results = check();
      respond(ok);

      expect(results).toEqual([true]);
      expect(rootRequests().length).toBe(1);
      expect(usedUUIDs).toEqual([endpointMapUUID]);
    }));

    // https://github.com/DSpace/dspace-angular/issues/5855
    describe(`when a navigation starts while the root request of the previous one is in flight`, () => {
      // ms is the time between the second navigation and the response. 0 means the same
      // millisecond, so both store updates get the same lastUpdated.
      [100, 0].forEach((ms: number) => {
        describe(ms === 0 ? `and the response arrives in the same millisecond` : `and the response arrives later`, () => {
          it(`should let the check of the new navigation complete once the response arrives`, fakeAsync(() => {
            navigate();
            const firstUUID = lastRootRequestUUID();
            tick(100);
            usedUUIDs = [];
            const second = navigate();
            tick(ms);
            respond(ok);

            expect(second).toEqual([true]);
            expect(rootRequests().length).toBe(1);
            expect(usedUUIDs).toEqual([firstUUID]);
          }));

          it(`should report false if the request fails`, fakeAsync(() => {
            navigate();
            tick(100);
            const second = navigate();
            tick(ms);
            respond(down);

            expect(second).toEqual([false]);
          }));

          it(`should complete if the request was already stale before (e.g. by BrowserInitService.externalAuthCheck())`, fakeAsync(() => {
            navigate();
            const firstUUID = lastRootRequestUUID();
            tick(100);
            realRequestService.setStaleByHrefSubstring(rootHref).subscribe();
            flush();
            tick(100);
            usedUUIDs = [];
            const second = navigate();
            tick(ms);
            respond(ok);

            expect(second).toEqual([true]);
            expect(rootRequests().length).toBe(1);
            expect(usedUUIDs).toEqual([firstUUID]);
          }));
        });
      });
    });
  });
});
