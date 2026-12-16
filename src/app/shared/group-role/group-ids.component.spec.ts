import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { Group } from '@dspace/core/eperson/models/group.model';
import { TranslateModule } from '@ngx-translate/core';

import { GroupIdsComponent } from './group-ids.component';

describe('GroupIdsComponent', () => {
  let fixture: ComponentFixture<GroupIdsComponent>;

  function render(name: string): HTMLElement {
    fixture.componentRef.setInput('group', Object.assign(new Group(), { id: 'group-id', uuid: 'group-id', name }));
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TranslateModule.forRoot(), GroupIdsComponent] });
    fixture = TestBed.createComponent(GroupIdsComponent);
  });

  it('should show the id and the generated name of a role group', () => {
    const el = render('COLLECTION_282164f5-d325-4740-8dd1-fa4d6d3e7200_WORKFLOW_ROLE_editor');
    expect(el.querySelectorAll('ds-copy-text').length).toBe(2);
    expect(el.querySelector('[data-test="group-name"]').textContent).toContain('COLLECTION_282164f5-d325-4740-8dd1-fa4d6d3e7200_WORKFLOW_ROLE_editor');
  });

  it('should show only the id of another group', () => {
    const el = render('Librarians');
    expect(el.querySelectorAll('ds-copy-text').length).toBe(1);
    expect(el.textContent).toContain('group-id');
  });
});
