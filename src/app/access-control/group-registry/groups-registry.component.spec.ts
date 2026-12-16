import { NO_ERRORS_SCHEMA } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import {
  provideRouter,
  RouterLink,
} from '@angular/router';
import { RouteService } from '@dspace/core/services/route.service';
import { TranslateModule } from '@ngx-translate/core';
import { BehaviorSubject } from 'rxjs';

import { GroupsRegistryComponent } from './groups-registry.component';

describe('GroupsRegistryComponent', () => {
  let fixture: ComponentFixture<GroupsRegistryComponent>;
  let view$: BehaviorSubject<string>;

  beforeEach(async () => {
    view$ = new BehaviorSubject<string>(undefined);
    await TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot(), GroupsRegistryComponent],
      providers: [
        provideRouter([]),
        { provide: RouteService, useValue: { getQueryParameterValue: () => view$ } },
      ],
    })
      .overrideComponent(GroupsRegistryComponent, {
        set: { imports: [RouterLink, TranslateModule], schemas: [NO_ERRORS_SCHEMA] },
      })
      .compileComponents();
    fixture = TestBed.createComponent(GroupsRegistryComponent);
    fixture.detectChanges();
  });

  it('should show the tree by default', () => {
    expect(fixture.componentInstance.view).toBe('tree');
    expect(fixture.nativeElement.querySelector('[data-test="view-tree"]').classList).toContain('active');
  });

  it('should show the list with ?view=list', () => {
    view$.next('list');
    fixture.detectChanges();
    expect(fixture.componentInstance.view).toBe('list');
    expect(fixture.nativeElement.querySelector('[data-test="view-list"]').classList).toContain('active');
  });

  it('should have the button to add a group', () => {
    expect(fixture.nativeElement.querySelector('button').textContent).toContain('button.add');
  });
});
