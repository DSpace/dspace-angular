import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import {
  ActivatedRoute,
  Router,
} from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { IdentifierDataService } from '@dspace/core/data/identifier-data.service';
import { ItemDataService } from '@dspace/core/data/item-data.service';
import { NotificationsService } from '@dspace/core/notification-system/notifications.service';
import { Item } from '@dspace/core/shared/item.model';
import { NotificationsServiceStub } from '@dspace/core/testing/notifications-service.stub';
import { RouterStub } from '@dspace/core/testing/router.stub';
import {
  createFailedRemoteDataObject,
  createSuccessfulRemoteDataObject,
  createSuccessfulRemoteDataObject$,
} from '@dspace/core/utilities/remote-data.utils';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import {
  of,
  Subject,
  throwError,
} from 'rxjs';

import { ItemRegisterDoiComponent } from './item-register-doi.component';

let comp: ItemRegisterDoiComponent;
let fixture: ComponentFixture<ItemRegisterDoiComponent>;

let mockItem;
let itemPageUrl;
let routerStub;
let mockItemDataService: ItemDataService;
let mockIdentifierDataService: IdentifierDataService;
let routeStub;
let notificationsServiceStub;

describe('ItemRegisterDoiComponent', () => {
  beforeEach(waitForAsync(() => {

    mockItem = Object.assign(new Item(), {
      id: 'fake-id',
      handle: 'fake/handle',
      lastModified: '2018',
      isWithdrawn: true,
    });

    itemPageUrl = `fake-url/${mockItem.id}`;
    routerStub = Object.assign(new RouterStub(), {
      url: `${itemPageUrl}/edit`,
    });

    mockIdentifierDataService = jasmine.createSpyObj('mockIdentifierDataService', {
      getIdentifierDataFor: createSuccessfulRemoteDataObject$({ 'identifiers': [] }),
      getIdentifierRegistrationConfiguration: createSuccessfulRemoteDataObject$('true'),
      registerIdentifier: createSuccessfulRemoteDataObject$({ 'identifiers': [] }),
    });

    mockItemDataService = jasmine.createSpyObj('mockItemDataService', {
      registerDOI: createSuccessfulRemoteDataObject$(mockItem),
      findById: createSuccessfulRemoteDataObject$(mockItem),
    });

    routeStub = {
      data: of({
        dso: createSuccessfulRemoteDataObject(Object.assign(new Item(), {
          id: 'fake-id',
        })),
      }),
    };

    notificationsServiceStub = new NotificationsServiceStub();

    TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, RouterTestingModule.withRoutes([]), TranslateModule.forRoot(), NgbModule, ItemRegisterDoiComponent],
      providers: [
        { provide: ActivatedRoute, useValue: routeStub },
        { provide: Router, useValue: routerStub },
        { provide: ItemDataService, useValue: mockItemDataService },
        { provide: IdentifierDataService, useValue: mockIdentifierDataService },
        { provide: NotificationsService, useValue: notificationsServiceStub },
      ], schemas: [
        CUSTOM_ELEMENTS_SCHEMA,
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ItemRegisterDoiComponent);
    comp = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render a page with messages based on the \'register-doi\' messageKey', () => {
    const header = fixture.debugElement.query(By.css('h2')).nativeElement;
    expect(header.innerHTML).toContain('item.edit.register-doi.header');
    const description = fixture.debugElement.query(By.css('p')).nativeElement;
    expect(description.innerHTML).toContain('item.edit.register-doi.description');
    const confirmButton = fixture.debugElement.query(By.css('button.perform-action')).nativeElement;
    expect(confirmButton.innerHTML).toContain('item.edit.register-doi.confirm');
    const cancelButton = fixture.debugElement.query(By.css('button.cancel')).nativeElement;
    expect(cancelButton.innerHTML).toContain('item.edit.register-doi.cancel');
  });

  describe('performAction', () => {
    it('should call registerDOI function from the ItemDataService', () => {
      spyOn(comp, 'processRestResponse');
      comp.performAction();
      expect(mockIdentifierDataService.registerIdentifier).toHaveBeenCalledWith(comp.item, 'doi');
      expect(comp.processRestResponse).toHaveBeenCalled();
    });
  });

  describe('registerDoi', () => {
    it('should show a success notification and go back to the edit page after a successful registration', () => {
      comp.registerDoi();
      expect(notificationsServiceStub.success).toHaveBeenCalledTimes(1);
      expect(notificationsServiceStub.error).not.toHaveBeenCalled();
      expect(routerStub.navigate).toHaveBeenCalled();
    });

    it('should handle a completed response only once, even if it is emitted again', () => {
      (mockIdentifierDataService.registerIdentifier as jasmine.Spy).and.returnValue(of(
        createFailedRemoteDataObject('already queued', 400),
        createFailedRemoteDataObject('already queued', 400),
      ));
      comp.registerDoi();
      expect(notificationsServiceStub.error).toHaveBeenCalledTimes(1);
    });

    it('should not send a second registration request while the first one is in progress', () => {
      const response$ = new Subject<any>();
      (mockIdentifierDataService.registerIdentifier as jasmine.Spy).and.returnValue(response$);
      comp.performAction();
      comp.performAction();
      fixture.detectChanges();
      expect(mockIdentifierDataService.registerIdentifier).toHaveBeenCalledTimes(1);
      const confirmButton = fixture.debugElement.query(By.css('button.perform-action')).nativeElement;
      expect(confirmButton.getAttribute('aria-disabled')).toBe('true');

      // the page navigates away after the response, so the button must stay disabled until then
      response$.next(createSuccessfulRemoteDataObject({}));
      fixture.detectChanges();
      expect(confirmButton.getAttribute('aria-disabled')).toBe('true');
    });

    it('should enable the button again if the request fails before a response arrives', () => {
      (mockIdentifierDataService.registerIdentifier as jasmine.Spy).and.returnValue(throwError(() => new Error('no endpoint')));
      comp.performAction();
      fixture.detectChanges();
      const confirmButton = fixture.debugElement.query(By.css('button.perform-action')).nativeElement;
      expect(comp.processing).toBeFalse();
      expect(confirmButton.getAttribute('aria-disabled')).toBe('false');
    });
  });
});
