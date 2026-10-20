import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { Audit } from '@dspace/core/audit/model/audit.model';
import { AuditDataService } from '@dspace/core/data/audit-data.service';
import { PaginationService } from '@dspace/core/pagination/pagination.service';
import { AuditMock } from '@dspace/core/testing/audit.mock';
import { PaginationServiceStub } from '@dspace/core/testing/pagination-service.stub';
import { createPaginatedList } from '@dspace/core/testing/utils.test';
import { createSuccessfulRemoteDataObject$ } from '@dspace/core/utilities/remote-data.utils';
import { provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { AuditTableComponent } from '../audit-table/audit-table.component';
import { AuditOverviewComponent } from './audit-overview.component';

describe('AuditOverviewComponent', () => {
  let component: AuditOverviewComponent;
  let fixture: ComponentFixture<AuditOverviewComponent>;

  let auditService: AuditDataService;
  let audits: Audit[];
  const paginationService = new PaginationServiceStub();

  function init() {
    audits = [ AuditMock ];
    auditService = jasmine.createSpyObj('auditService', {
      findAll: createSuccessfulRemoteDataObject$(createPaginatedList(audits)),
      getEpersonName: of('Eperson Name'),
      auditHasDetails: false,
    });
  }

  beforeEach(waitForAsync(() => {
    init();
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), AuditTableComponent, AuditOverviewComponent],
      providers: [
        { provide: AuditDataService, useValue: auditService },
        { provide: PaginationService, useValue: paginationService },
        provideMockStore({}),
        provideTranslateService(),
      ],
    })
      .overrideComponent(AuditOverviewComponent, {
        remove: {
          imports: [AuditTableComponent],
        },
      })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AuditOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('audit page overview data settings', () => {
    it('should set audits on init', (done) => {
      component.auditsRD$.subscribe(auditsRD => {
        expect(auditsRD).toBeTruthy();
        expect(auditsRD.payload.page.length).toBe(1);
        const audit = auditsRD.payload.page[0];
        expect(audit.epersonName).toEqual('Eperson Name');
        expect(audit.hasDetails).toBeFalsy();
        done();
      });
    });
  });
});
