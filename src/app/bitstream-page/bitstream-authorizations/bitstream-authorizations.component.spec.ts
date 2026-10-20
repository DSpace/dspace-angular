import { CommonModule } from '@angular/common';
import { ChangeDetectorRef } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Bitstream } from '@dspace/core/shared/bitstream.model';
import { DSpaceObject } from '@dspace/core/shared/dspace-object.model';
import { createSuccessfulRemoteDataObject } from '@dspace/core/utilities/remote-data.utils';
import { provideTranslateService } from '@ngx-translate/core';
import { cold } from 'jasmine-marbles';
import { of } from 'rxjs';

import { ResourcePoliciesComponent } from '../../shared/resource-policies/resource-policies.component';
import { BitstreamAuthorizationsComponent } from './bitstream-authorizations.component';

describe('BitstreamAuthorizationsComponent', () => {
  let comp: BitstreamAuthorizationsComponent<DSpaceObject>;
  let fixture: ComponentFixture<BitstreamAuthorizationsComponent<any>>;

  const bitstream = Object.assign(new Bitstream(), {
    sizeBytes: 10000,
    metadata: {
      'dc.title': [
        {
          value: 'file name',
          language: null,
        },
      ],
    },
    _links: {
      content: { href: 'file-selflink' },
    },
  });

  const bitstreamRD = createSuccessfulRemoteDataObject(bitstream);

  const routeStub = {
    data: of({
      bitstream: bitstreamRD,
    }),
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        BitstreamAuthorizationsComponent,
      ],
      providers: [
        { provide: ActivatedRoute, useValue: routeStub },
        ChangeDetectorRef,
        BitstreamAuthorizationsComponent,
        provideTranslateService(),
      ],
    })
      .overrideComponent(BitstreamAuthorizationsComponent, {
        remove: { imports: [ResourcePoliciesComponent] },
      })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BitstreamAuthorizationsComponent);
    comp = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    comp = null;
    fixture.destroy();
  });

  it('should create', () => {
    expect(comp).toBeTruthy();
  });

  it('should init dso remote data properly', (done) => {
    const expected = cold('(a|)', { a: bitstreamRD });
    expect(comp.dsoRD$).toBeObservable(expected);
    done();
  });
});
