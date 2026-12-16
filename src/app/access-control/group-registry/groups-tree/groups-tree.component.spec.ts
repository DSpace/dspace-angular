import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { CommunityDataService } from '@dspace/core/data/community-data.service';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import { buildPaginatedList } from '@dspace/core/data/paginated-list.model';
import { EPersonDataService } from '@dspace/core/eperson/eperson-data.service';
import { GroupDataService } from '@dspace/core/eperson/group-data.service';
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
import { of } from 'rxjs';

import { GroupRegistryService } from '../group-registry.service';
import { GroupsTreeComponent } from './groups-tree.component';

const FAC = 'd3ca56b6-dcf8-40ad-be18-51a57671eef0';
const THESES = 'dcee0387-623f-4747-b3b6-947bd2d09da4';
const FAC_HREF = `https://rest.api/server/api/core/communities/${FAC}`;

function group(id: string, name: string): Group {
  return Object.assign(new Group(), {
    id, uuid: id, name, _name: name,
    _links: {
      self: { href: `https://rest.api/groups/${id}` },
      epersons: { href: `https://rest.api/groups/${id}/epersons` },
      subgroups: { href: `https://rest.api/groups/${id}/subgroups` },
    },
  });
}

function page<T>(list: T[], totalPages = 1, totalElements = list.length) {
  return createSuccessfulRemoteDataObject$(buildPaginatedList(
    Object.assign(new PageInfo(), { totalPages, totalElements, currentPage: 1, elementsPerPage: 100 }), list,
  ));
}

describe('GroupsTreeComponent', () => {
  let fixture: ComponentFixture<GroupsTreeComponent>;
  let groupService: jasmine.SpyObj<GroupDataService>;
  let dsoService: jasmine.SpyObj<DSpaceObjectDataService>;
  let communityService: jasmine.SpyObj<CommunityDataService>;

  const faculty = Object.assign(new Community(), {
    uuid: FAC, id: FAC, type: 'community', _name: 'Faculty of Medicine',
    _links: { self: { href: FAC_HREF }, parentCommunity: { href: `${FAC_HREF}/parentCommunity` } },
  });
  const theses = Object.assign(new Collection(), {
    uuid: THESES, id: THESES, type: 'collection', _name: 'Theses',
    _links: { self: { href: 'x' }, parentCommunity: { href: `https://rest.api/collections/${THESES}/parentCommunity` } },
  });

  const el = (): HTMLElement => fixture.nativeElement;
  const nodes = () => Array.from(el().querySelectorAll('[data-test="node"]')).map((r) => r.textContent.replace(/\s+/g, ' ').trim());
  const groupRows = () => el().querySelectorAll('[data-test="group"]').length;
  function type(test: string, text: string) {
    const input = el().querySelector(`[data-test="${test}"]`) as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function create() {
    fixture = TestBed.createComponent(GroupsTreeComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    groupService = jasmine.createSpyObj('groupService', ['searchGroups', 'findListByHref']);
    groupService.searchGroups.and.returnValue(page([
      group('g1', `COLLECTION_${THESES}_WORKFLOW_ROLE_editor`),
      group('g2', `COMMUNITY_${FAC}_ADMIN`),
      group('g3', 'Librarians'),
    ]) as any);
    groupService.findListByHref.and.returnValue(page([], 1, 1) as any);
    dsoService = jasmine.createSpyObj('dsoService', ['findById']);
    dsoService.findById.and.callFake((uuid: string) => createSuccessfulRemoteDataObject$(uuid === FAC ? faculty : theses) as any);
    communityService = jasmine.createSpyObj('communityService', ['findByHref']);
    communityService.findByHref.and.callFake((href: string) => href.includes(THESES)
      ? createSuccessfulRemoteDataObject$(faculty) as any
      : createSuccessfulRemoteDataObject$(undefined) as any);
    const ePersonService = jasmine.createSpyObj('ePersonService', { findListByHref: page([], 1, 2) });

    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot(), GroupsTreeComponent],
      providers: [
        provideRouter([]),
        { provide: GroupDataService, useValue: groupService },
        { provide: DSpaceObjectDataService, useValue: dsoService },
        { provide: CommunityDataService, useValue: communityService },
        { provide: EPersonDataService, useValue: ePersonService },
        { provide: GroupRegistryService, useValue: jasmine.createSpyObj('groupRegistryService', ['startEditingNewGroup']) },
        { provide: DSONameService, useValue: new DSONameServiceMock() },
      ],
    });
  });

  it('should show the places first, collapsed', () => {
    create();
    expect(nodes().length).toBe(2);
    expect(nodes()[0]).toContain('Faculty of Medicine');
    expect(nodes()[1]).toContain('groups-tree.node.other');
    expect(groupRows()).toBe(0);
  });

  it('should expand a place into its groups and collections', () => {
    create();
    (el().querySelector('[data-test="node"] button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(nodes().length).toBe(3);
    expect(nodes()[1]).toContain('Theses');
    expect(groupRows()).toBe(1);
    expect(el().textContent).toContain('group-role.role.community-admin.name');
  });

  it('should expand and collapse everything', () => {
    create();
    (el().querySelector('[data-test="expand-all"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(groupRows()).toBe(3);
    expect(el().textContent).toContain('3');
    (el().querySelector('[data-test="collapse-all"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(groupRows()).toBe(0);
  });

  it('should filter by id or group name and expand what it keeps', () => {
    create();
    type('filter-id', THESES.slice(0, 8));
    expect(groupRows()).toBe(1);
    expect(nodes().length).toBe(2);
    type('filter-id', 'nothing-like-this');
    expect(el().querySelector('[data-test="empty"]')).not.toBeNull();
    (el().querySelector('[data-test="filter-reset"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(groupRows()).toBe(0);
  });

  it('should filter by the name of a place', () => {
    create();
    type('filter-name', 'theses');
    expect(groupRows()).toBe(1);
    type('filter-name', 'librarians');
    expect(groupRows()).toBe(1);
    expect(nodes()[0]).toContain('groups-tree.node.other');
  });

  it('should read every page of groups', () => {
    groupService.searchGroups.and.callFake((q, options) => options.currentPage === 1
      ? page([group('g1', 'A')], 2, 2) as any
      : page([group('g2', 'B')], 2, 2) as any);
    create();
    expect(groupService.searchGroups).toHaveBeenCalledTimes(2);
    (el().querySelector('[data-test="expand-all"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(groupRows()).toBe(2);
  });

  it('should put the groups of a place that cannot be read under "not available"', () => {
    dsoService.findById.and.returnValue(createFailedRemoteDataObject$() as any);
    create();
    expect(nodes().some((n) => n.includes('group-role.where.missing'))).toBeTrue();
  });

  it('should say when the groups cannot be loaded', () => {
    groupService.searchGroups.and.returnValue(createFailedRemoteDataObject$() as any);
    create();
    expect(el().textContent).toContain('groups-tree.failed');
  });

  it('should show a flat list with the place of each group in list mode', () => {
    fixture = TestBed.createComponent(GroupsTreeComponent);
    fixture.componentRef.setInput('mode', 'list');
    fixture.detectChanges();
    expect(nodes().length).toBe(0);
    expect(groupRows()).toBe(3);
    const places = Array.from(el().querySelectorAll('[data-test="place"]')).map((c) => c.textContent.replace(/\s+/g, ' ').trim());
    expect(places).toContain('Faculty of MedicineTheses');
    type('filter-name', 'theses');
    expect(groupRows()).toBe(1);
  });

  it('should filter by a picked place or role, shown as a removable button', () => {
    create();
    const event = { item: null, preventDefault: jasmine.createSpy('preventDefault') };
    const component = fixture.componentInstance;
    const thesesNode = component.tree()[0].children[0];
    component.pick({ ...event, item: { kind: 'place', node: thesesNode, path: [component.tree()[0]] } } as any);
    fixture.detectChanges();
    expect(event.preventDefault).toHaveBeenCalled();
    expect(groupRows()).toBe(1);
    expect(el().querySelector('[data-test="picked-place"]').textContent).toContain('Theses');
    (el().querySelector('[data-test="picked-place"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(groupRows()).toBe(0);
    component.pick({ ...event, item: { kind: 'role', role: 'community-admin' } } as any);
    fixture.detectChanges();
    expect(groupRows()).toBe(1);
    expect(el().querySelector('[data-test="picked-role"]')).not.toBeNull();
  });

  it('should suggest places as you type', (done) => {
    create();
    fixture.componentInstance.suggestions(of('thes')).subscribe((list) => {
      expect(list.length).toBe(1);
      expect(list[0].kind).toBe('place');
      done();
    });
  });
});
