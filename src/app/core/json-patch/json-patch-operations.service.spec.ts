import {
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import { EffectsModule } from '@ngrx/effects';
import {
  combineReducers,
  Store,
  StoreModule,
} from '@ngrx/store';
import { deepClone } from 'fast-json-patch';
import {
  getTestScheduler,
  hot,
} from 'jasmine-marbles';
import {
  of,
  Subject,
} from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TestScheduler } from 'rxjs/testing';

import { RemoteDataBuildService } from '../cache/builders/remote-data-build.service';
import { CoreState } from '../core-state.model';
import { RemoteData } from '../data/remote-data';
import { SubmissionPatchRequest } from '../data/request.models';
import { RequestService } from '../data/request.service';
import { RequestEntry } from '../data/request-entry.model';
import { HALEndpointService } from '../shared/hal-endpoint.service';
import { SubmitDataResponseDefinitionObject } from '../shared/submit-data-response-definition.model';
import { HALEndpointServiceStub } from '../testing/hal-endpoint-service.stub';
import { getMockRemoteDataBuildService } from '../testing/remote-data-build.service.mock';
import { getMockRequestService } from '../testing/request.service.mock';
import {
  createFailedRemoteDataObject,
  createSuccessfulRemoteDataObject,
} from '../utilities/remote-data.utils';
import {
  CommitPatchOperationsAction,
  DeletePendingJsonPatchOperationsAction,
  NewPatchAddOperationAction,
  RollbacktPatchOperationsAction,
  StartTransactionPatchOperationsAction,
} from './json-patch-operations.actions';
import { JsonPatchOperationsEffects } from './json-patch-operations.effects';
import {
  JsonPatchOperationsEntry,
  jsonPatchOperationsReducer,
  JsonPatchOperationsResourceEntry,
} from './json-patch-operations.reducer';
import { JsonPatchOperationsService } from './json-patch-operations.service';


class TestService extends JsonPatchOperationsService<SubmitDataResponseDefinitionObject, SubmissionPatchRequest> {
  protected linkPath = '';
  protected patchRequestConstructor = SubmissionPatchRequest;

  constructor(
    protected requestService: RequestService,
    protected store: Store<CoreState>,
    protected halService: HALEndpointService,
    protected rdbService: RemoteDataBuildService) {

    super();
  }
}

describe('JsonPatchOperationsService test suite', () => {
  let scheduler: TestScheduler;
  let service: TestService;
  let requestService: RequestService;
  let rdbService: RemoteDataBuildService;
  let halService: any;
  let store: any;

  const timestamp = 1545994811991;
  const timestampResponse = 1545994811992;
  const mockState = {
    'json/patch': {
      testResourceType: {
        children: {
          testResourceId: {
            body: [
              {
                operation: {
                  op: 'add',
                  path: '/testResourceType/testResourceId/testField',
                  value: ['test'],
                },
                timeCompleted: timestamp,
              },
            ],
          } as JsonPatchOperationsEntry,
        },
        transactionStartTime: null,
        commitPending: false,
      } as JsonPatchOperationsResourceEntry,
    },
  };
  const resourceEndpointURL = 'https://rest.api/endpoint';
  const resourceEndpoint = 'resource';
  const resourceScope = '260';
  const resourceHref = resourceEndpointURL + '/' + resourceEndpoint + '/' + resourceScope;

  const testJsonPatchResourceType = 'testResourceType';
  const testJsonPatchResourceId = 'testResourceId';
  const patchOpBody = [{
    op: 'add',
    path: '/testResourceType/testResourceId/testField',
    value: ['test'],
  }];

  const getRequestEntry$ = (successful: boolean) => {
    return of({
      response: { isSuccessful: successful, timeCompleted: timestampResponse } as any,
    } as RequestEntry);
  };

  function initTestService(): TestService {
    return new TestService(
      requestService,
      store,
      halService,
      rdbService,
    );

  }

  function getStore() {
    return jasmine.createSpyObj('store', {
      dispatch: {},
      select: of(mockState['json/patch'][testJsonPatchResourceType]),
      pipe: of(true),
    });
  }

  function spyOnRdbServiceAndReturnSuccessfulRemoteData() {
    spyOn(rdbService, 'buildFromRequestUUID').and.returnValue(
      of(Object.assign(createSuccessfulRemoteDataObject({ dataDefinition: 'test' }), { timeCompleted: new Date().getTime() + 10000 })),
    );
  }

  function spyOnRdbServiceAndReturnFailedRemoteData() {
    spyOn(rdbService, 'buildFromRequestUUID').and.returnValue(
      of(Object.assign(createFailedRemoteDataObject('Error', 500), { timeCompleted: new Date().getTime() + 10000 })),
    );
  }

  beforeEach(() => {
    store = getStore();
    requestService = getMockRequestService(getRequestEntry$(true));
    rdbService = getMockRemoteDataBuildService();
    scheduler = getTestScheduler();
    halService = new HALEndpointServiceStub(resourceEndpointURL);
    service = initTestService();
    spyOnRdbServiceAndReturnSuccessfulRemoteData();

    spyOn(Date.prototype, 'getTime').and.callFake(() => {
      return timestamp;
    });
  });

  describe('jsonPatchByResourceType', () => {

    it('should call submitJsonPatchOperations method', () => {
      spyOn((service as any), 'submitJsonPatchOperations').and.callThrough();

      scheduler.schedule(() => service.jsonPatchByResourceType(resourceEndpointURL, resourceScope, testJsonPatchResourceType).subscribe());
      scheduler.flush();

      expect((service as any).submitJsonPatchOperations).toHaveBeenCalled();
    });

    it('should send a new SubmissionPatchRequest', () => {
      const expected = new SubmissionPatchRequest(requestService.generateRequestId(), resourceHref, patchOpBody);
      scheduler.schedule(() => service.jsonPatchByResourceType(resourceEndpoint, resourceScope, testJsonPatchResourceType).subscribe());
      scheduler.flush();

      expect(requestService.send).toHaveBeenCalledWith(expected);
    });

    it('should dispatch a new StartTransactionPatchOperationsAction', () => {
      const expectedAction = new StartTransactionPatchOperationsAction(testJsonPatchResourceType, undefined, timestamp);
      scheduler.schedule(() => service.jsonPatchByResourceType(resourceEndpoint, resourceScope, testJsonPatchResourceType).subscribe());
      scheduler.flush();

      expect(store.dispatch).toHaveBeenCalledWith(expectedAction);
    });

    describe('when request is successful', () => {
      it('should dispatch a new CommitPatchOperationsAction', () => {
        const expectedAction = new CommitPatchOperationsAction(testJsonPatchResourceType, undefined);
        scheduler.schedule(() => service.jsonPatchByResourceType(resourceEndpoint, resourceScope, testJsonPatchResourceType).subscribe());
        scheduler.flush();

        expect(store.dispatch).toHaveBeenCalledWith(expectedAction);
      });
    });

    describe('when request is not successful', () => {
      beforeEach(() => {
        store = getStore();
        requestService = getMockRequestService(getRequestEntry$(false));
        rdbService = getMockRemoteDataBuildService();
        scheduler = getTestScheduler();
        halService = new HALEndpointServiceStub(resourceEndpointURL);
        service = initTestService();
        spyOnRdbServiceAndReturnFailedRemoteData();

        store.select.and.returnValue(of(mockState['json/patch'][testJsonPatchResourceType]));
        store.dispatch.and.callThrough();
      });

      it('should dispatch a new RollbacktPatchOperationsAction', () => {

        const expectedAction = new RollbacktPatchOperationsAction(testJsonPatchResourceType, undefined);
        scheduler.schedule(() => service.jsonPatchByResourceType(resourceEndpoint, resourceScope, testJsonPatchResourceType)
          .pipe(catchError(() => of({})))
          .subscribe());
        scheduler.flush();

        expect(store.dispatch).toHaveBeenCalledWith(expectedAction);
      });
    });
  });

  describe('hasPendingOperations', () => {

    it('should return true when there are pending operations', () => {

      const expected = hot('(x|)', { x: true });

      const result = service.hasPendingOperations(testJsonPatchResourceType);
      expect(result).toBeObservable(expected);

    });

    it('should return false when there are not pending operations', () => {

      const mockStateNoOp = deepClone(mockState);
      mockStateNoOp['json/patch'][testJsonPatchResourceType].children = [];
      store.select.and.returnValue(of(mockStateNoOp['json/patch'][testJsonPatchResourceType]));

      const expected = hot('(x|)', { x: false });

      const result = service.hasPendingOperations(testJsonPatchResourceType);
      expect(result).toBeObservable(expected);

    });

  });

  describe('jsonPatchByResourceID', () => {

    it('should call submitJsonPatchOperations method', () => {
      spyOn((service as any), 'submitJsonPatchOperations').and.callThrough();

      scheduler.schedule(() => service.jsonPatchByResourceID(resourceEndpointURL, resourceScope, testJsonPatchResourceType, testJsonPatchResourceId).subscribe());
      scheduler.flush();

      expect((service as any).submitJsonPatchOperations).toHaveBeenCalled();
    });

    it('should send a new SubmissionPatchRequest', () => {
      const expected = new SubmissionPatchRequest(requestService.generateRequestId(), resourceHref, patchOpBody);
      scheduler.schedule(() => service.jsonPatchByResourceID(resourceEndpoint, resourceScope, testJsonPatchResourceType, testJsonPatchResourceId).subscribe());
      scheduler.flush();

      expect(requestService.send).toHaveBeenCalledWith(expected);
    });

    it('should dispatch a new StartTransactionPatchOperationsAction', () => {
      const expectedAction = new StartTransactionPatchOperationsAction(testJsonPatchResourceType, testJsonPatchResourceId, timestamp);
      scheduler.schedule(() => service.jsonPatchByResourceID(resourceEndpoint, resourceScope, testJsonPatchResourceType, testJsonPatchResourceId).subscribe());
      scheduler.flush();

      expect(store.dispatch).toHaveBeenCalledWith(expectedAction);
    });

    describe('when request is successful', () => {
      it('should dispatch a new CommitPatchOperationsAction', () => {
        const expectedAction = new CommitPatchOperationsAction(testJsonPatchResourceType, testJsonPatchResourceId);
        scheduler.schedule(() => service.jsonPatchByResourceID(resourceEndpoint, resourceScope, testJsonPatchResourceType, testJsonPatchResourceId).subscribe());
        scheduler.flush();

        expect(store.dispatch).toHaveBeenCalledWith(expectedAction);
      });
    });

    describe('when request is not successful', () => {
      beforeEach(() => {
        store = getStore();
        requestService = getMockRequestService(getRequestEntry$(false));
        rdbService = getMockRemoteDataBuildService();
        scheduler = getTestScheduler();
        halService = new HALEndpointServiceStub(resourceEndpointURL);
        service = initTestService();
        spyOnRdbServiceAndReturnFailedRemoteData();

        store.select.and.returnValue(of(mockState['json/patch'][testJsonPatchResourceType]));
        store.dispatch.and.callThrough();
      });

      it('should dispatch a new RollbacktPatchOperationsAction', () => {

        const expectedAction = new RollbacktPatchOperationsAction(testJsonPatchResourceType, testJsonPatchResourceId);
        scheduler.schedule(() => service.jsonPatchByResourceID(resourceEndpoint, resourceScope, testJsonPatchResourceType, testJsonPatchResourceId)
          .pipe(catchError(() => of({})))
          .subscribe());
        scheduler.flush();

        expect(store.dispatch).toHaveBeenCalledWith(expectedAction);
      });
    });
  });

  describe('deletePendingJsonPatchOperations', () => {
    beforeEach(() => {
      store.dispatch.and.callFake(() => { /* */ });
    });

    it('should dispatch a new DeletePendingJsonPatchOperationsAction', () => {

      const expectedAction = new DeletePendingJsonPatchOperationsAction();
      scheduler.schedule(() => service.deletePendingJsonPatchOperations());
      scheduler.flush();

      expect(store.dispatch).toHaveBeenCalledWith(expectedAction);
    });
  });

});

describe('JsonPatchOperationsService with a commit already running', () => {
  const resourceType = 'sections';
  let service: TestService;
  let store: Store<any>;
  let requestService: jasmine.SpyObj<RequestService>;
  let responses: Subject<RemoteData<any>>[];

  const addOperation = (field: string) => store.dispatch(
    new NewPatchAddOperationAction(resourceType, 'form', `/sections/form/${field}`, field),
  );
  const patch = () => service.jsonPatchByResourceType('workspaceitems', '1', resourceType);
  const sentPaths = () => requestService.send.calls.allArgs()
    .map(([request]) => request.body.map((operation) => operation.path));
  const succeed = (index: number) => {
    responses[index].next(Object.assign(createSuccessfulRemoteDataObject({ dataDefinition: [`response ${index}`] }), { timeCompleted: Date.now() }));
    tick();
  };
  const fail = (index: number) => {
    responses[index].next(Object.assign(createFailedRemoteDataObject('Error', 500), { timeCompleted: Date.now() }));
    tick();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        StoreModule.forRoot({ core: combineReducers({ 'json/patch': jsonPatchOperationsReducer }) } as any),
        EffectsModule.forRoot([JsonPatchOperationsEffects]),
      ],
    });
    store = TestBed.inject(Store);
    responses = [];
    requestService = jasmine.createSpyObj('requestService', ['generateRequestId', 'send']);
    let requestCount = 0;
    requestService.generateRequestId.and.callFake(() => `request-${requestCount++}`);
    const responsesById: { [id: string]: Subject<RemoteData<any>> } = {};
    const rdbService: any = {
      buildFromRequestUUID: (id: string) => {
        responsesById[id] = new Subject();
        responses.push(responsesById[id]);
        return responsesById[id];
      },
    };
    service = new TestService(requestService, store, new HALEndpointServiceStub('https://rest.api') as any, rdbService);
  });

  it('should send the operations added in the meantime once the running commit has completed', fakeAsync(() => {
    const emitted = [];
    addOperation('title');
    tick(10);
    patch().subscribe();
    tick(10);
    addOperation('date');
    patch().subscribe((response) => emitted.push(response));
    tick(10);
    expect(sentPaths()).toEqual([['/sections/form/title']]);

    succeed(0);
    expect(sentPaths()).toEqual([['/sections/form/title'], ['/sections/form/date']]);
    expect(emitted).toEqual([]);

    tick(10);
    succeed(1);
    expect(emitted).toEqual([['response 1']]);
  }));

  it('should emit null without sending a request when the running commit leaves nothing to save', fakeAsync(() => {
    const emitted = [];
    addOperation('title');
    tick(10);
    patch().subscribe();
    patch().subscribe((response) => emitted.push(response));
    tick(10);
    expect(emitted).toEqual([]);

    succeed(0);
    expect(emitted).toEqual([null]);
    expect(requestService.send).toHaveBeenCalledTimes(1);
  }));

  it('should send the operations again when the running commit fails', fakeAsync(() => {
    addOperation('title');
    tick(10);
    patch().pipe(catchError(() => of(null))).subscribe();
    patch().subscribe();
    tick(10);

    fail(0);
    expect(sentPaths()).toEqual([['/sections/form/title'], ['/sections/form/title']]);
  }));

  it('should not send the same operations twice when several commits are waiting', fakeAsync(() => {
    const emitted = [];
    addOperation('title');
    tick(10);
    patch().subscribe();
    tick(10);
    addOperation('date');
    patch().subscribe((response) => emitted.push(response));
    patch().subscribe((response) => emitted.push(response));
    tick(10);

    succeed(0);
    expect(sentPaths()).toEqual([['/sections/form/title'], ['/sections/form/date']]);

    tick(10);
    succeed(1);
    expect(requestService.send).toHaveBeenCalledTimes(2);
    expect(emitted).toEqual([['response 1'], null]);
  }));

  it('should complete without emitting when the pending operations are deleted while waiting', fakeAsync(() => {
    const emitted = [];
    let completed = false;
    addOperation('title');
    tick(10);
    patch().subscribe();
    patch().subscribe({ next: (response) => emitted.push(response), complete: () => completed = true });
    tick(10);

    service.deletePendingJsonPatchOperations();
    tick();
    expect(completed).toBeTrue();
    expect(emitted).toEqual([]);
    expect(requestService.send).toHaveBeenCalledTimes(1);
  }));
});
