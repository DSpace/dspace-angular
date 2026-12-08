import { NO_ERRORS_SCHEMA } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { Audit } from '@dspace/core/audit/model/audit.model';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import { PaginatedList } from '@dspace/core/data/paginated-list.model';
import { DSpaceObject } from '@dspace/core/shared/dspace-object.model';
import { AuditMock } from '@dspace/core/testing/audit.mock';
import { DSONameServiceMock } from '@dspace/core/testing/dso-name.service.mock';
import { createSuccessfulRemoteDataObject$ } from '@dspace/core/utilities/remote-data.utils';
import { NgbConfig } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { PaginationComponent } from 'src/app/shared/pagination/pagination.component';

import { AuditTableComponent } from './audit-table.component';

describe('AuditTableComponent', () => {
  let component: AuditTableComponent;
  let fixture: ComponentFixture<AuditTableComponent>;

  let audits = new PaginatedList() as PaginatedList<Audit>;
  const dSpaceObjectDataService = jasmine.createSpyObj('DSpaceObjectDataService', { findById: createSuccessfulRemoteDataObject$(new DSpaceObject()) });


  beforeEach(waitForAsync(() => {
    audits.page = [ AuditMock ];
    TestBed.configureTestingModule({
      imports: [
        TranslateModule.forRoot(),
        RouterTestingModule.withRoutes([]),
        AuditTableComponent,
        PaginationComponent,
      ],
      providers: [
        { provide: DSONameService, useValue: new DSONameServiceMock() },
        { provide: DSpaceObjectDataService, useValue: dSpaceObjectDataService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(AuditTableComponent, {
        remove: { imports: [PaginationComponent] },
      })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AuditTableComponent);
    component = fixture.componentInstance;
    component.audits = audits;
    component.isOverviewPage = true;
    fixture.detectChanges();
  });

  describe('table structure', () => {

    it('should display the entityType in the first column', () => {
      const rowElements = fixture.debugElement.queryAll(By.css('tbody tr'));
      const el = rowElements[0].query(By.css('td:nth-child(1)')).nativeElement;
      expect(el.textContent).toContain(audits.page[0].eventType);
    });

    it('should display the eperson in the second column', () => {
      const rowElements = fixture.debugElement.queryAll(By.css('tbody tr'));
      const el = rowElements[0].query(By.css('td:nth-child(2)')).nativeElement;
      expect(el.textContent).toContain(audits.page[0].epersonName);
    });

    it('should display the timestamp in the third column', () => {
      const rowElements = fixture.debugElement.queryAll(By.css('tbody tr'));
      const el = rowElements[0].query(By.css('td:nth-child(3)')).nativeElement;
      expect(el.textContent).toContain('2020-11-13 10:41:06');
    });

    it('should display the objectUUID in the fourth column', () => {
      const rowElements = fixture.debugElement.queryAll(By.css('tbody tr'));
      const el = rowElements[0].query(By.css('td:nth-child(4)')).nativeElement;
      expect(el.textContent).toContain(audits.page[0].objectUUID);
    });

    it('should display the objectType in the fifth column', () => {
      const rowElements = fixture.debugElement.queryAll(By.css('tbody tr'));
      const el = rowElements[0].query(By.css('td:nth-child(5)')).nativeElement;
      expect(el.textContent).toContain(audits.page[0].objectType);
    });

    it('should display the subjectUUID in the sixth column', () => {
      const rowElements = fixture.debugElement.queryAll(By.css('tbody tr'));
      const el = rowElements[0].query(By.css('td:nth-child(6)')).nativeElement;
      expect(el.textContent).toContain(audits.page[0].subjectUUID);
    });

    it('should display the subjectType in the seventh column', () => {
      const rowElements = fixture.debugElement.queryAll(By.css('tbody tr'));
      const el = rowElements[0].query(By.css('td:nth-child(7)')).nativeElement;
      expect(el.textContent).toContain(audits.page[0].subjectType);
    });
  });

  describe('rows with details', () => {
    let detailedAudit: Audit;

    beforeEach(() => {
      // collapse without the transition, so the details row is shown or hidden as soon as it is toggled
      TestBed.inject(NgbConfig).animation = false;
      detailedAudit = Object.assign(new Audit(), AuditMock, {
        hasDetails: true,
        isCollapsed: true,
        metadataField: 'dc_title',
      });
      component.audits = Object.assign(new PaginatedList(), { page: [detailedAudit] }) as PaginatedList<Audit>;
      fixture.detectChanges();
    });

    function getToggle(): HTMLElement {
      const toggle = fixture.debugElement.query(By.css('tbody tr td:nth-child(1) [aria-controls]'));
      return toggle?.nativeElement;
    }

    it('should render the details toggle as a native, keyboard-operable button', () => {
      const toggle = getToggle();
      expect(toggle).toBeTruthy();
      expect(toggle.tagName).toBe('BUTTON');
      expect(toggle.getAttribute('type')).toBe('button');
      expect(toggle.hasAttribute('role')).toBeFalse();
      expect(toggle.textContent).toContain(detailedAudit.eventType);
    });

    it('should point aria-controls at the details row', () => {
      const toggle = getToggle();
      expect(toggle.getAttribute('aria-controls')).toBe(detailedAudit.id);
      const detailsRow = fixture.debugElement.query(By.css('tbody tr.nested-row')).nativeElement;
      expect(detailsRow.id).toBe(detailedAudit.id);
    });

    it('should reflect the collapsed state in aria-expanded when toggled', () => {
      const toggle = getToggle();
      expect(toggle.getAttribute('aria-expanded')).toBe('false');

      toggle.click();
      fixture.detectChanges();
      expect(detailedAudit.isCollapsed).toBeFalse();
      expect(toggle.getAttribute('aria-expanded')).toBe('true');

      toggle.click();
      fixture.detectChanges();
      expect(detailedAudit.isCollapsed).toBeTrue();
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
    });

    it('should show and hide the details row when the toggle is activated', () => {
      const toggle = getToggle();
      const detailsRow: HTMLElement = fixture.debugElement.query(By.css('tbody tr.nested-row')).nativeElement;
      expect(detailsRow.classList).not.toContain('show');
      expect(detailsRow.textContent).toContain('dc.title');

      toggle.click();
      fixture.detectChanges();
      expect(detailsRow.classList).toContain('show');

      toggle.click();
      fixture.detectChanges();
      expect(detailsRow.classList).not.toContain('show');
    });

    it('should be reachable with the keyboard', () => {
      const toggle = getToggle();
      expect(toggle.tabIndex).toBe(0);
      toggle.focus();
      expect(document.activeElement).toBe(toggle);
    });

    it('should toggle only its own row', () => {
      const otherAudit = Object.assign(new Audit(), detailedAudit, { id: 'other-audit-id' });
      component.audits = Object.assign(new PaginatedList(), { page: [detailedAudit, otherAudit] }) as PaginatedList<Audit>;
      fixture.detectChanges();
      const toggles = fixture.debugElement.queryAll(By.css('tbody [aria-controls]'));
      expect(toggles.length).toBe(2);

      toggles[1].nativeElement.click();
      fixture.detectChanges();
      expect(detailedAudit.isCollapsed).toBeTrue();
      expect(otherAudit.isCollapsed).toBeFalse();
      expect(toggles[0].nativeElement.getAttribute('aria-expanded')).toBe('false');
      expect(toggles[1].nativeElement.getAttribute('aria-expanded')).toBe('true');
      expect(toggles[1].nativeElement.getAttribute('aria-controls')).toBe('other-audit-id');
    });

    it('should render the same toggle on the item audit page', () => {
      component.isOverviewPage = false;
      fixture.detectChanges();
      const toggle = getToggle();
      expect(toggle.tagName).toBe('BUTTON');
      expect(fixture.debugElement.query(By.css('tbody tr.nested-row td')).nativeElement.getAttribute('colspan')).toBe('4');

      toggle.click();
      fixture.detectChanges();
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
    });

    it('should not render a toggle for rows without details', () => {
      detailedAudit.hasDetails = false;
      component.audits = Object.assign(new PaginatedList(), { page: [detailedAudit] }) as PaginatedList<Audit>;
      fixture.detectChanges();
      expect(getToggle()).toBeFalsy();
      expect(fixture.debugElement.query(By.css('tbody button'))).toBeNull();
    });
  });
});
