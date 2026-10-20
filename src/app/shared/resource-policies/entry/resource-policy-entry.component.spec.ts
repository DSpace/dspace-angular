/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */

import { CommonModule } from '@angular/common';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  ActivatedRoute,
  Router,
} from '@angular/router';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { GroupDataService } from '@dspace/core/eperson/group-data.service';
import { ActionType } from '@dspace/core/resource-policy/models/action-type.model';
import { PolicyType } from '@dspace/core/resource-policy/models/policy-type.model';
import { Item } from '@dspace/core/shared/item.model';
import { EPersonMock } from '@dspace/core/testing/eperson.mock';
import { GroupMock } from '@dspace/core/testing/group-mock';
import { RouterStub } from '@dspace/core/testing/router.stub';
import { createSuccessfulRemoteDataObject } from '@dspace/core/utilities/remote-data.utils';
import { provideTranslateService } from '@ngx-translate/core';
import { cold } from 'jasmine-marbles';
import { of } from 'rxjs';

import { ResourcePolicyEntryComponent } from './resource-policy-entry.component';
import createSpyObj = jasmine.createSpyObj;

const groupRP: any = {
  id: '1',
  name: null,
  description: null,
  policyType: PolicyType.TYPE_SUBMISSION,
  action: ActionType.READ,
  startDate: null,
  endDate: null,
  type: 'resourcepolicy',
  uuid: 'resource-policy-1',
  _links: {
    eperson: {
      href: 'https://rest.api/rest/api/resourcepolicies/1/eperson',
    },
    group: {
      href: 'https://rest.api/rest/api/resourcepolicies/1/group',
    },
    self: {
      href: 'https://rest.api/rest/api/resourcepolicies/1',
    },
  },
  eperson: of(createSuccessfulRemoteDataObject(undefined)),
  group: of(createSuccessfulRemoteDataObject(GroupMock)),
};

const epersonRP: any = {
  id: '1',
  name: null,
  description: null,
  policyType: PolicyType.TYPE_SUBMISSION,
  action: ActionType.READ,
  startDate: null,
  endDate: null,
  type: 'resourcepolicy',
  uuid: 'resource-policy-1',
  _links: {
    eperson: {
      href: 'https://rest.api/rest/api/resourcepolicies/1/eperson',
    },
    group: {
      href: 'https://rest.api/rest/api/resourcepolicies/1/group',
    },
    self: {
      href: 'https://rest.api/rest/api/resourcepolicies/1',
    },
  },
  eperson: of(createSuccessfulRemoteDataObject(EPersonMock)),
  group: of(createSuccessfulRemoteDataObject(undefined)),
};

const item = Object.assign(new Item(), {
  uuid: 'itemUUID',
  id: 'itemUUID',
  _links: {
    self: { href: 'item-selflink' },
  },
});

describe('ResourcePolicyEntryComponent', () => {
  let fixture: ComponentFixture<ResourcePolicyEntryComponent>;
  let comp: ResourcePolicyEntryComponent;
  let compAsAny: any;

  let dsoNameService;
  let groupService;
  let routeStub;
  let routerStub;

  it('should pass', () => {
    expect(true).toBe(true);
  });

  beforeEach(() => {
    dsoNameService = createSpyObj('dsoNameMock', {
      getName: 'NAME',
    });
    groupService = jasmine.createSpyObj('groupService', {
      findByHref: jasmine.createSpy('findByHref'),
    });
    routeStub = {
      data: of({
        item: createSuccessfulRemoteDataObject(item),
      }),
    };
    routerStub = Object.assign(new RouterStub(), {
      url: `url/edit`,
    });


    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        ResourcePolicyEntryComponent,
      ],
      providers: [
        { provide: ActivatedRoute, useValue: routeStub },
        { provide: Router, useValue: routerStub },
        { provide: GroupDataService, useValue: groupService },
        { provide: DSONameService, useValue: dsoNameService },
        provideTranslateService(),
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ResourcePolicyEntryComponent);
    comp = fixture.componentInstance;
    compAsAny = comp;
  });

  describe('target DSO is an EPerson', () => {
    beforeEach(() => {
      comp.entry = {
        id: 'test',
        policy: epersonRP,
        checked: false,
      };
      comp.ngOnInit();
    });

    it('should have a valid epersonName$', () => {
      expect(compAsAny.epersonName$).toBeObservable(cold('(n|)', { u: undefined, n: 'NAME' }));
    });

    it('should have an undefined groupName$', () => {
      expect(compAsAny.groupName$).toBeObservable(cold('(u|)', { u: undefined, n: 'NAME' }));
    });
  });

  describe('target DSO is a Group ', () => {
    beforeEach(() => {
      comp.entry = {
        id: 'test',
        policy: groupRP,
        checked: false,
      };
      comp.ngOnInit();
    });

    it('should have a valid groupName$', () => {
      expect(compAsAny.groupName$).toBeObservable(cold('(n|)', { u: undefined, n: 'NAME' }));
    });

    it('should have an undefined epersonName$', () => {
      expect(compAsAny.epersonName$).toBeObservable(cold('(u|)', { u: undefined, n: 'NAME' }));
    });
  });

  describe('', () => {
    beforeEach(() => {
      comp.entry = {
        id: 'test',
        policy: groupRP,
        checked: false,
      };
      comp.ngOnInit();
    });

    it('should format date properly', () => {
      expect(comp.formatDate('2020-04-14T12:00:00Z')).toBe('2020-04-14');
    });

    it('should redirect to ResourcePolicy edit page', () => {

      comp.redirectToResourcePolicyEditPage();
      expect(compAsAny.router.navigate).toHaveBeenCalled();
    });

    it('should redirect to Group edit page', () => {
      compAsAny.groupService.findByHref.and.returnValue(of(createSuccessfulRemoteDataObject(GroupMock)));

      comp.redirectToGroupEditPage();
      expect(compAsAny.router.navigate).toHaveBeenCalled();
    });

    it('should emit new state when checkbox is toggled', () => {
      spyOn(comp.toggleCheckbox, 'emit');

      const checkbox = fixture.debugElement.query(By.css('input[type="checkbox"]'));

      comp.entry.checked = false;
      checkbox.triggerEventHandler('ngModelChange', true);
      expect(comp.toggleCheckbox.emit).toHaveBeenCalledWith(true);

      comp.entry.checked = true;
      checkbox.triggerEventHandler('ngModelChange', false);
      expect(comp.toggleCheckbox.emit).toHaveBeenCalledWith(false);
    });

    it('should return "DELETE" for ActionType.DELETE', () => {
      expect(comp.getActionDisplayLabel(ActionType.DELETE)).toBe('DELETE');
    });

    it('should return string value for other action types', () => {
      expect(comp.getActionDisplayLabel(ActionType.READ)).toBe('READ');
      expect(comp.getActionDisplayLabel(ActionType.WRITE)).toBe('WRITE');
      expect(comp.getActionDisplayLabel(ActionType.ADD)).toBe('ADD');
      expect(comp.getActionDisplayLabel(ActionType.REMOVE)).toBe('REMOVE');
      expect(comp.getActionDisplayLabel(ActionType.ADMIN)).toBe('ADMIN');
    });
  });
});
