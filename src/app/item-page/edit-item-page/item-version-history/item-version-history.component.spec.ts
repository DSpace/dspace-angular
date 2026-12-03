import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import {
  ActivatedRoute,
  RouterModule,
} from '@angular/router';
import { Item } from '@dspace/core/shared/item.model';
import { createSuccessfulRemoteDataObject } from '@dspace/core/utilities/remote-data.utils';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { VarDirective } from '../../../shared/utils/var.directive';
import { ItemVersionsComponent } from '../../versions/item-versions.component';
import { ItemVersionHistoryComponent } from './item-version-history.component';

describe('ItemVersionHistoryComponent', () => {
  let component: ItemVersionHistoryComponent;
  let fixture: ComponentFixture<ItemVersionHistoryComponent>;

  const item = Object.assign(new Item(), {
    uuid: 'item-identifier-1',
    handle: '123456789/1',
  });

  const activatedRoute = {
    parent: {
      parent: {
        data: of({ dso: createSuccessfulRemoteDataObject(item) }),
      },
    },
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        RouterModule.forRoot([]),
        ItemVersionHistoryComponent,
        VarDirective,
      ],
      providers: [
        { provide: ActivatedRoute, useValue: activatedRoute },
        provideTranslateService(),
      ],
    })
      .overrideComponent(ItemVersionHistoryComponent, {
        remove: { imports: [ItemVersionsComponent] },
        add: { imports: [MockItemVersionsComponent] },
      })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ItemVersionHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize the itemRD$ from the route\'s data', (done) => {
    component.itemRD$.subscribe((itemRD) => {
      expect(itemRD.payload).toBe(item);
      done();
    });
  });
});

@Component({
  selector: 'ds-item-versions',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '',
})
class MockItemVersionsComponent {}
