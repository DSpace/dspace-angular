import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import {
  ComponentFixture,
  inject,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import {
  FormsModule,
  ReactiveFormsModule,
  UntypedFormBuilder,
} from '@angular/forms';
import { createTestComponent } from '@dspace/core/testing/utils.test';
import { provideTranslateService } from '@ngx-translate/core';

import { SearchEvent } from '../eperson-group-list-event-type';
import { GroupSearchBoxComponent } from './group-search-box.component';

describe('GroupSearchBoxComponent test suite', () => {
  let comp: GroupSearchBoxComponent;
  let compAsAny: any;
  let fixture: ComponentFixture<GroupSearchBoxComponent>;
  let de;
  let formBuilder: UntypedFormBuilder;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        FormsModule,
        ReactiveFormsModule,
        GroupSearchBoxComponent,
        TestComponent,
      ],
      providers: [
        UntypedFormBuilder,
        GroupSearchBoxComponent,
        provideTranslateService(),
      ],
    }).compileComponents();
  }));

  describe('', () => {
    let testComp: TestComponent;
    let testFixture: ComponentFixture<TestComponent>;

    // synchronous beforeEach
    beforeEach(() => {
      const html = `
        <ds-group-search-box></ds-group-search-box>`;

      testFixture = createTestComponent(html, TestComponent) as ComponentFixture<TestComponent>;
      testComp = testFixture.componentInstance;
    });

    afterEach(() => {
      testFixture.destroy();
    });

    it('should create GroupSearchBoxComponent', inject([GroupSearchBoxComponent], (app: GroupSearchBoxComponent) => {

      expect(app).toBeDefined();

    }));
  });

  describe('', () => {
    beforeEach(() => {
      // initTestScheduler();
      fixture = TestBed.createComponent(GroupSearchBoxComponent);
      formBuilder = TestBed.inject(UntypedFormBuilder);
      comp = fixture.componentInstance;
      compAsAny = fixture.componentInstance;
    });

    afterEach(() => {
      comp = null;
      compAsAny = null;
      de = null;
      fixture.destroy();
    });

    it('should reset the form', () => {
      comp.searchForm = formBuilder.group(({
        query: 'test',
      }));

      comp.reset();

      expect(comp.searchForm.controls.query.value).toBe('');
    });

    it('should emit new search event', () => {
      const data = {
        query: 'test',
      };

      const event: SearchEvent = {
        scope: '',
        query: 'test',
      };
      spyOn(comp.search, 'emit');

      comp.submit(data);

      expect(comp.search.emit).toHaveBeenCalledWith(event);
    });
  });
});

// declare a test component
@Component({
  selector: 'ds-test-cmp',
  template: ``,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule,
    ReactiveFormsModule],
})
class TestComponent {

}
