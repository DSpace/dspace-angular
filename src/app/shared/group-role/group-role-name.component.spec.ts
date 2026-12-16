import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import { Group } from '@dspace/core/eperson/models/group.model';
import { Collection } from '@dspace/core/shared/collection.model';
import { DSONameServiceMock } from '@dspace/core/testing/dso-name.service.mock';
import {
  createFailedRemoteDataObject$,
  createSuccessfulRemoteDataObject$,
} from '@dspace/core/utilities/remote-data.utils';
import {
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';

import { GroupRoleNameComponent } from './group-role-name.component';

const COL = '282164f5-d325-4740-8dd1-fa4d6d3e7200';

describe('GroupRoleNameComponent', () => {
  let fixture: ComponentFixture<GroupRoleNameComponent>;
  let dsoService: jasmine.SpyObj<DSpaceObjectDataService>;

  const collection = Object.assign(new Collection(), { uuid: COL, id: COL, _name: 'Theses' });

  function render(name: string): HTMLElement {
    fixture.componentRef.setInput('group', Object.assign(new Group(), { id: name, uuid: name, _name: name }));
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  function text(el: HTMLElement): string {
    return el.textContent.replace(/\s+/g, ' ').trim();
  }

  beforeEach(() => {
    dsoService = jasmine.createSpyObj('dsoService', ['findById']);
    dsoService.findById.and.returnValue(createSuccessfulRemoteDataObject$(collection) as any);
    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot(), GroupRoleNameComponent],
      providers: [
        { provide: DSpaceObjectDataService, useValue: dsoService },
        { provide: DSONameService, useValue: new DSONameServiceMock() },
      ],
    });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      'group-role.name-in': '{{ role }} — {{ where }}',
      'group-role.where.missing': '(not available)',
      'group-role.role.editor.name': 'Editor',
      'group-role.role.workflow.name': 'Workflow role: {{ role }}',
      'group-role.role.site-admin.name': 'Repository administrator',
    });
    translate.use('en');
    fixture = TestBed.createComponent(GroupRoleNameComponent);
  });

  it('should show the role and the collection', () => {
    const el = render(`COLLECTION_${COL}_WORKFLOW_ROLE_editor`);
    expect(dsoService.findById).toHaveBeenCalledWith(COL);
    expect(text(el)).toContain('Editor — Theses');
    expect(text(el)).not.toContain('COLLECTION_');
  });

  it('should name a workflow role of its own by its id', () => {
    expect(text(render(`COLLECTION_${COL}_WORKFLOW_ROLE_checkers`))).toContain('Workflow role: checkers — Theses');
  });

  it('should say when the collection cannot be read', () => {
    dsoService.findById.and.returnValue(createFailedRemoteDataObject$() as any);
    expect(text(render(`COLLECTION_${COL}_WORKFLOW_ROLE_editor`))).toContain('Editor — (not available)');
  });

  it('should show a repository role without a place', () => {
    const el = render('Administrator');
    expect(dsoService.findById).not.toHaveBeenCalled();
    expect(text(el)).toBe('Repository administrator');
  });

  it('should show any other group by its name only', () => {
    const el = render('Librarians');
    expect(text(el)).toBe('Librarians');
  });
});
