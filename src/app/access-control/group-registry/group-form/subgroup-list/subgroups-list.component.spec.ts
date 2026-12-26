import { CommonModule } from '@angular/common';
import {
  DebugElement,
  NO_ERRORS_SCHEMA,
} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  flush,
  inject,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import {
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  BrowserModule,
  By,
} from '@angular/platform-browser';
import {
  ActivatedRoute,
  Router,
} from '@angular/router';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { RestResponse } from '@dspace/core/cache/response.models';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import {
  buildPaginatedList,
  PaginatedList,
} from '@dspace/core/data/paginated-list.model';
import { RemoteData } from '@dspace/core/data/remote-data';
import { GroupDataService } from '@dspace/core/eperson/group-data.service';
import { Group } from '@dspace/core/eperson/models/group.model';
import { NotificationsService } from '@dspace/core/notification-system/notifications.service';
import { PaginationService } from '@dspace/core/pagination/pagination.service';
import { PageInfo } from '@dspace/core/shared/page-info.model';
import { ActivatedRouteStub } from '@dspace/core/testing/active-router.stub';
import { DSONameServiceMock } from '@dspace/core/testing/dso-name.service.mock';
import { EPersonMock2 } from '@dspace/core/testing/eperson.mock';
import {
  GroupMock,
  GroupMock2,
} from '@dspace/core/testing/group-mock';
import { NotificationsServiceStub } from '@dspace/core/testing/notifications-service.stub';
import { PaginationServiceStub } from '@dspace/core/testing/pagination-service.stub';
import { RouterMock } from '@dspace/core/testing/router.mock';
import { getMockTranslateService } from '@dspace/core/testing/translate.service.mock';
import { TranslateLoaderMock } from '@dspace/core/testing/translate-loader.mock';
import { createSuccessfulRemoteDataObject$ } from '@dspace/core/utilities/remote-data.utils';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import {
  TranslateLoader,
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import {
  Observable,
  of,
} from 'rxjs';

import { ContextHelpDirective } from '../../../../shared/context-help.directive';
import { FormBuilderService } from '../../../../shared/form/builder/form-builder.service';
import { getMockFormBuilderService } from '../../../../shared/form/testing/form-builder-service.mock';
import { PaginationComponent } from '../../../../shared/pagination/pagination.component';
import { GroupRegistryService } from '../../group-registry.service';
import { SubgroupsListComponent } from './subgroups-list.component';

describe('SubgroupsListComponent', () => {
  let component: SubgroupsListComponent;
  let fixture: ComponentFixture<SubgroupsListComponent>;
  let translateService: TranslateService;
  let builderService: FormBuilderService;
  let ePersonDataServiceStub: any;
  let groupsDataServiceStub: any;
  let groupRegistryServiceStub: any;
  let activeGroup: Group;
  let subgroups: Group[];
  let groupNonMembers: Group[];
  let routerStub;
  let paginationService;
  // Define a new mock activegroup for all tests below
  let mockActiveGroup: Group = Object.assign(new Group(), {
    handle: null,
    subgroups: [GroupMock2],
    epersons: [EPersonMock2],
    selfRegistered: false,
    permanent: false,
    _links: {
      self: {
        href: 'https://rest.api/server/api/eperson/groups/activegroupid',
      },
      subgroups: { href: 'https://rest.api/server/api/eperson/groups/activegroupid/subgroups' },
      object: { href: 'https://rest.api/server/api/eperson/groups/activegroupid/object' },
      epersons: { href: 'https://rest.api/server/api/eperson/groups/activegroupid/epersons' },
    },
    _name: 'activegroupname',
    id: 'activegroupid',
    uuid: 'activegroupid',
    type: 'group',
  });

  beforeEach(waitForAsync(() => {
    activeGroup = mockActiveGroup;
    subgroups = [GroupMock2];
    groupNonMembers = [GroupMock];
    ePersonDataServiceStub = {};
    groupRegistryServiceStub = {
      getActiveGroup(): Observable<Group> {
        return of(activeGroup);
      },
    };
    groupsDataServiceStub = {
      activeGroup: activeGroup,
      subgroups: subgroups,
      groupNonMembers: groupNonMembers,
      getSubgroups(): Group {
        return this.subgroups;
      },
      // This method is used to get all the current subgroups
      findListByHref(_href: string): Observable<RemoteData<PaginatedList<Group>>> {
        return createSuccessfulRemoteDataObject$(buildPaginatedList<Group>(new PageInfo(), groupsDataServiceStub.getSubgroups()));
      },
      getGroupEditPageRouterLink(group: Group): string {
        return '/access-control/groups/' + group.id;
      },
      // This method is used to get all groups which are NOT currently a subgroup member
      searchNonMemberGroups(query: string, group: string): Observable<RemoteData<PaginatedList<Group>>> {
        if (query === '') {
          return createSuccessfulRemoteDataObject$(buildPaginatedList(new PageInfo(), groupNonMembers));
        }
        return createSuccessfulRemoteDataObject$(
          buildPaginatedList(new PageInfo(), []),
        );
      },
      addSubGroupToGroup(parentGroup, subgroupToAdd: Group): Observable<RestResponse> {
        // Add group to list of subgroups
        this.subgroups = [...this.subgroups, subgroupToAdd];
        // Remove group from list of non-members
        this.groupNonMembers.forEach( (group: Group, index: number) => {
          if (group.id === subgroupToAdd.id) {
            this.groupNonMembers.splice(index, 1);
          }
        });
        return of(new RestResponse(true, 200, 'Success'));
      },
      clearGroupsRequests() {
        // empty
      },
      clearGroupLinkRequests() {
        // empty
      },
      deleteSubGroupFromGroup(parentGroup, subgroupToDelete: Group): Observable<RestResponse> {
        // Remove group from list of subgroups
        this.subgroups.forEach( (group: Group, index: number) => {
          if (group.id === subgroupToDelete.id) {
            this.subgroups.splice(index, 1);
          }
        });
        // Add group to list of non-members
        this.groupNonMembers = [...this.groupNonMembers, subgroupToDelete];
        return of(new RestResponse(true, 200, 'Success'));
      },
    };
    routerStub = new RouterMock();
    builderService = getMockFormBuilderService();
    translateService = getMockTranslateService();
    paginationService = new PaginationServiceStub();
    return TestBed.configureTestingModule({
      imports: [
        CommonModule,
        NgbModule,
        FormsModule,
        ReactiveFormsModule,
        BrowserModule,
        // ContextHelpDirective,
        TranslateModule.forRoot({
          loader: {
            provide: TranslateLoader,
            useClass: TranslateLoaderMock,
          },
        }),
        SubgroupsListComponent,
      ],
      providers: [
        SubgroupsListComponent,
        { provide: DSONameService, useValue: new DSONameServiceMock() },
        { provide: DSpaceObjectDataService, useValue: jasmine.createSpyObj('dsoService', { findById: createSuccessfulRemoteDataObject$(undefined) }) },
        { provide: GroupDataService, useValue: groupsDataServiceStub },
        { provide: GroupRegistryService, useValue: groupRegistryServiceStub },
        {
          provide: NotificationsService,
          useValue: new NotificationsServiceStub(),
        },
        { provide: FormBuilderService, useValue: builderService },
        { provide: Router, useValue: routerStub },
        { provide: PaginationService, useValue: paginationService },
        { provide: ActivatedRoute, useValue: new ActivatedRouteStub() },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(SubgroupsListComponent, {
        remove: {
          imports: [ContextHelpDirective, PaginationComponent],
        },
      })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SubgroupsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });
  afterEach(fakeAsync(() => {
    fixture.destroy();
    fixture.debugElement.nativeElement.remove();
    flush();
    component = null;
  }));

  it('should create SubgroupsListComponent', inject([SubgroupsListComponent], (comp: SubgroupsListComponent) => {
    expect(comp).toBeDefined();
  }));

  describe('current subgroup list', () => {
    it('should show list of subgroups of current active group', () => {
      const groupIdsFound = fixture.debugElement.queryAll(By.css('#subgroupsOfGroup tr td:first-child'));
      expect(groupIdsFound.length).toEqual(1);
      subgroups.map((group: Group) => {
        expect(groupIdsFound.find((foundEl) => {
          return (foundEl.nativeElement.textContent.trim() === group.uuid);
        })).toBeTruthy();
      });
    });

    it('should show a delete button next to each subgroup', () => {
      const subgroupsFound = fixture.debugElement.queryAll(By.css('#subgroupsOfGroup tbody tr'));
      subgroupsFound.map((foundGroupRowElement: DebugElement) => {
        const addButton: DebugElement = foundGroupRowElement.query(By.css('td:last-child .fa-plus'));
        const deleteButton: DebugElement = foundGroupRowElement.query(By.css('td:last-child .fa-trash-alt'));
        expect(addButton).toBeNull();
        expect(deleteButton).not.toBeNull();
      });
    });

    describe('if first group delete button is pressed', () => {
      let groupsFound: DebugElement[];
      beforeEach(() => {
        const deleteButton = fixture.debugElement.query(By.css('#subgroupsOfGroup tbody .deleteButton'));
        deleteButton.nativeElement.click();
        fixture.detectChanges();
      });
      it('then no subgroup remains as a member of the active group', () => {
        groupsFound = fixture.debugElement.queryAll(By.css('#subgroupsOfGroup tbody tr'));
        expect(groupsFound.length).toEqual(0);
      });
    });
  });

  describe('search', () => {
    describe('when searching with empty query', () => {
      let groupsFound: DebugElement[];
      beforeEach(fakeAsync(() => {
        component.search({ query: '' });
        fixture.detectChanges();
        groupsFound = fixture.debugElement.queryAll(By.css('#groupsSearch tbody tr'));
      }));

      it('should display only non-member groups (i.e. groups that are not a subgroup)', () => {
        const groupIdsFound: DebugElement[] = fixture.debugElement.queryAll(By.css('#groupsSearch tbody tr td:first-child'));
        expect(groupIdsFound.length).toEqual(1);
        groupNonMembers.map((group: Group) => {
          expect(groupIdsFound.find((foundEl: DebugElement) => {
            return (foundEl.nativeElement.textContent.trim() === group.uuid);
          })).toBeTruthy();
        });
      });

      it('should display an add button next to non-member groups, not a delete button', () => {
        groupsFound.map((foundGroupRowElement: DebugElement) => {
          const addButton: DebugElement = foundGroupRowElement.query(By.css('td:last-child .fa-plus'));
          const deleteButton: DebugElement = foundGroupRowElement.query(By.css('td:last-child .fa-trash-alt'));
          expect(addButton).not.toBeNull();
          expect(deleteButton).toBeNull();
        });
      });

      describe('if first add button is pressed', () => {
        beforeEach(() => {
          const addButton: DebugElement = fixture.debugElement.query(By.css('#groupsSearch tbody .fa-plus'));
          addButton.nativeElement.click();
          fixture.detectChanges();
        });
        it('then all (two) Groups are subgroups of the active group. No non-members left', () => {
          groupsFound = fixture.debugElement.queryAll(By.css('#groupsSearch tbody tr'));
          expect(groupsFound.length).toEqual(0);
        });
      });
    });
  });

});
