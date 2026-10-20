import { CommonModule } from '@angular/common';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import {
  ActivatedRoute,
  RouterModule,
} from '@angular/router';
import { CollectionDataService } from '@dspace/core/data/collection-data.service';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { EditCollectionPageComponent } from './edit-collection-page.component';

describe('EditCollectionPageComponent', () => {
  let comp: EditCollectionPageComponent;
  let fixture: ComponentFixture<EditCollectionPageComponent>;

  const routeStub = {
    data: of({
      dso: { payload: {} },
    }),
    routeConfig: {
      children: [
        {
          path: 'mockUrl',
          data: {
            hideReturnButton: false,
          },
        },
      ],
    },
    snapshot: {
      data: {},
      firstChild: {
        routeConfig: {
          path: 'mockUrl',
        },
      },
    },
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [CommonModule, RouterModule.forRoot([]), EditCollectionPageComponent],
      providers: [
        { provide: CollectionDataService, useValue: {} },
        { provide: ActivatedRoute, useValue: routeStub },
        provideTranslateService(),
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(EditCollectionPageComponent);
    comp = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('type', () => {
    it('should have the right type set', () => {
      expect((comp as any).type).toEqual('collection');
    });
  });
});
