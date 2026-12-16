import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { AuthService } from '@dspace/core/auth/auth.service';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import { buildPaginatedList } from '@dspace/core/data/paginated-list.model';
import { GroupDataService } from '@dspace/core/eperson/group-data.service';
import { EPerson } from '@dspace/core/eperson/models/eperson.model';
import { Group } from '@dspace/core/eperson/models/group.model';
import { Collection } from '@dspace/core/shared/collection.model';
import { Community } from '@dspace/core/shared/community.model';
import { PageInfo } from '@dspace/core/shared/page-info.model';
import { DSONameServiceMock } from '@dspace/core/testing/dso-name.service.mock';
import {
  createFailedRemoteDataObject$,
  createSuccessfulRemoteDataObject$,
} from '@dspace/core/utilities/remote-data.utils';
import { TranslateModule } from '@ngx-translate/core';

import { ThemedLoadingComponent } from '../../shared/loading/themed-loading.component';
import { ProfilePageGroupsComponent } from './profile-page-groups.component';

const COL = '282164f5-d325-4740-8dd1-fa4d6d3e7200';
const COM = '9a3e1c0b-55aa-4f1e-9b7c-0123456789ab';
const GROUPS_HREF = 'https://rest.api/server/api/eperson/epersons/user-id/groups';

function group(name: string): Group {
  return Object.assign(new Group(), { id: name, uuid: name, _name: name });
}

function page(groups: Group[], totalPages = 1) {
  return createSuccessfulRemoteDataObject$(buildPaginatedList(
    Object.assign(new PageInfo(), { totalPages, totalElements: groups.length, currentPage: 1, elementsPerPage: 100 }),
    groups,
  ));
}

describe('ProfilePageGroupsComponent', () => {
  let component: ProfilePageGroupsComponent;
  let fixture: ComponentFixture<ProfilePageGroupsComponent>;
  let groupService: jasmine.SpyObj<GroupDataService>;
  let dsoService: jasmine.SpyObj<DSpaceObjectDataService>;
  let authService: jasmine.SpyObj<AuthService>;

  const user = Object.assign(new EPerson(), {
    id: 'user-id',
    _links: { self: { href: 'https://rest.api/server/api/eperson/epersons/user-id' }, groups: { href: GROUPS_HREF } },
  });
  const collection = Object.assign(new Collection(), { uuid: COL, id: COL, _name: 'Theses' });
  const community = Object.assign(new Community(), { uuid: COM, id: COM, _name: 'Faculty of Medicine' });

  beforeEach(waitForAsync(() => {
    groupService = jasmine.createSpyObj('groupService', ['findListByHref']);
    dsoService = jasmine.createSpyObj('dsoService', ['findById']);
    authService = jasmine.createSpyObj('authService', ['getSpecialGroupsFromAuthStatus']);
    groupService.findListByHref.and.returnValue(page([
      group(`COLLECTION_${COL}_SUBMIT`),
      group(`COLLECTION_${COL}_WORKFLOW_ROLE_reviewer`),
      group(`COMMUNITY_${COM}_ADMIN`),
      group('Librarians'),
    ]));
    dsoService.findById.and.callFake((uuid: string) => createSuccessfulRemoteDataObject$(uuid === COL ? collection : community) as any);
    authService.getSpecialGroupsFromAuthStatus.and.returnValue(page([group('Campus network')]));

    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot(), ProfilePageGroupsComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: GroupDataService, useValue: groupService },
        { provide: DSpaceObjectDataService, useValue: dsoService },
        { provide: AuthService, useValue: authService },
        { provide: DSONameService, useValue: new DSONameServiceMock() },
      ],
    })
      .overrideComponent(ProfilePageGroupsComponent, { remove: { imports: [ThemedLoadingComponent] } })
      .compileComponents();
  }));

  function create() {
    fixture = TestBed.createComponent(ProfilePageGroupsComponent);
    component = fixture.componentInstance;
    component.user = user;
    fixture.detectChanges();
  }

  function cells(): string[][] {
    return fixture.debugElement.queryAll(By.css('tbody tr')).map((tr) =>
      tr.queryAll(By.css('td, th')).map((cell) => cell.nativeElement.textContent.trim().replace(/\s+/g, ' ')));
  }

  it('should show a row per group, with the collection or community name instead of the UUID', () => {
    create();
    const rows = cells();
    expect(rows.length).toBe(5);
    expect(rows[0][0]).toContain('Faculty of Medicine');
    expect(rows[0][1]).toBe('group-role.role.community-admin.name');
    expect(rows[1][0]).toContain('Theses');
    expect(rows[1][1]).toBe('group-role.role.submitter.name');
    expect(rows[2][1]).toBe('group-role.role.reviewer.name');
    expect(rows.map((r) => r[1])).toContain('Librarians');
    expect(rows.map((r) => r[1])).toContain('Campus network');
    expect(fixture.nativeElement.textContent).not.toContain(COL);
  });

  it('should look up each collection or community once', () => {
    create();
    expect(dsoService.findById.calls.allArgs().map((args) => args[0]).sort()).toEqual([COL, COM].sort());
  });

  it('should link the collection and community pages', () => {
    create();
    const links = fixture.debugElement.queryAll(By.css('tbody a')).map((a) => a.nativeElement.getAttribute('href'));
    expect(links).toEqual([`/communities/${COM}`, `/collections/${COL}`, `/collections/${COL}`]);
  });

  it('should read all pages of the groups', () => {
    groupService.findListByHref.and.callFake((href: any, options: any) => options.currentPage === 1
      ? page([group(`COLLECTION_${COL}_SUBMIT`)], 2)
      : page([group(`COLLECTION_${COL}_ADMIN`)], 2));
    create();
    expect(groupService.findListByHref).toHaveBeenCalledTimes(2);
    expect(cells().map((r) => r[1])).toContain('group-role.role.collection-admin.name');
  });

  it('should say when a collection cannot be read', () => {
    dsoService.findById.and.returnValue(createFailedRemoteDataObject$('not found', 404));
    create();
    expect(cells()[0][0]).toContain('profile.groups.where.missing');
  });

  it('should not show the filter for a short list', () => {
    create();
    expect(fixture.debugElement.query(By.css('form[role="search"]'))).toBeNull();
  });

  describe('with a long list', () => {
    beforeEach(() => {
      groupService.findListByHref.and.returnValue(page([
        group(`COLLECTION_${COL}_SUBMIT`),
        group(`COLLECTION_${COL}_ADMIN`),
        group(`COLLECTION_${COL}_WORKFLOW_ROLE_editor`),
        group(`COMMUNITY_${COM}_ADMIN`),
        group('Librarians'),
        group('Administrator'),
      ]));
      create();
    });

    it('should show the filter', () => {
      expect(fixture.debugElement.query(By.css('form[role="search"]'))).toBeTruthy();
    });

    it('should filter by text', () => {
      component.setText('librar');
      fixture.detectChanges();
      expect(cells().map((r) => r[1])).toEqual(['Librarians']);
    });

    it('should filter by where and role, and clear the filter', () => {
      component.setScope('collection');
      fixture.detectChanges();
      expect(cells().length).toBe(3);
      component.setRole('submitter');
      fixture.detectChanges();
      expect(cells().length).toBe(1);
      component.reset();
      fixture.detectChanges();
      expect(cells().length).toBe(7);
    });

    it('should say when nothing matches', () => {
      component.setText('no such thing');
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.css('table'))).toBeNull();
      expect(fixture.nativeElement.textContent).toContain('profile.groups.filter.empty');
    });
  });

  it('should show an error when the groups cannot be read, and still the special groups', () => {
    groupService.findListByHref.and.returnValue(createFailedRemoteDataObject$('error', 500));
    create();
    expect(fixture.debugElement.query(By.css('ds-error'))).toBeTruthy();
    expect(cells().map((r) => r[1])).toEqual(['Campus network']);
  });

  it('should say when the user belongs to no group', () => {
    groupService.findListByHref.and.returnValue(page([]));
    authService.getSpecialGroupsFromAuthStatus.and.returnValue(page([]));
    create();
    expect(fixture.debugElement.query(By.css('table'))).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('profile.groups.none');
  });
});
