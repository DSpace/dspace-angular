import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import {
  ComponentFixture,
  inject,
  TestBed,
} from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { AuthService } from '@dspace/core/auth/auth.service';
import { CookieService } from '@dspace/core/cookies/cookie.service';
import { EntityTypeDataService } from '@dspace/core/data/entity-type-data.service';
import { DragService } from '@dspace/core/drag.service';
import { NotificationsService } from '@dspace/core/notification-system/notifications.service';
import { HALEndpointService } from '@dspace/core/shared/hal-endpoint.service';
import { AuthServiceStub } from '@dspace/core/testing/auth-service.stub';
import { CookieServiceMock } from '@dspace/core/testing/cookie.service.mock';
import { HALEndpointServiceStub } from '@dspace/core/testing/hal-endpoint-service.stub';
import { HostWindowServiceStub } from '@dspace/core/testing/host-window-service.stub';
import { NotificationsServiceStub } from '@dspace/core/testing/notifications-service.stub';
import { createTestComponent } from '@dspace/core/testing/utils.test';
import {
  NgbModal,
  NgbModule,
} from '@ng-bootstrap/ng-bootstrap';
import { provideTranslateService } from '@ngx-translate/core';

import { HostWindowService } from '../../shared/host-window.service';
import { LiveRegionService } from '../../shared/live-region/live-region.service';
import { getLiveRegionServiceStub } from '../../shared/live-region/live-region.service.stub';
import { MyDSpaceNewExternalDropdownComponent } from './my-dspace-new-external-dropdown/my-dspace-new-external-dropdown.component';
import { MyDSpaceNewSubmissionComponent } from './my-dspace-new-submission.component';
import { MyDSpaceNewSubmissionDropdownComponent } from './my-dspace-new-submission-dropdown/my-dspace-new-submission-dropdown.component';
import { getMockEntityTypeService } from './my-dspace-new-submission-dropdown/my-dspace-new-submission-dropdown.component.spec';

describe('MyDSpaceNewSubmissionComponent', () => {

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        NgbModule,
        RouterModule.forRoot([]),
        MyDSpaceNewSubmissionComponent,
        TestComponent,
      ],
      providers: [
        { provide: AuthService, useClass: AuthServiceStub },
        { provide: HALEndpointService, useValue: new HALEndpointServiceStub('workspaceitems') },
        { provide: NotificationsService, useValue: new NotificationsServiceStub() },
        NgbModal,
        ChangeDetectorRef,
        MyDSpaceNewSubmissionComponent,
        DragService,
        { provide: CookieService, useValue: new CookieServiceMock() },
        { provide: HostWindowService, useValue: new HostWindowServiceStub(800) },
        { provide: EntityTypeDataService, useValue: getMockEntityTypeService() },
        { provide: LiveRegionService, useValue: getLiveRegionServiceStub() },
        provideTranslateService(),
      ],
    }).overrideComponent(MyDSpaceNewSubmissionComponent, {
      add: {
        schemas: [CUSTOM_ELEMENTS_SCHEMA],
      },
      remove: {
        imports: [
          MyDSpaceNewExternalDropdownComponent,
          MyDSpaceNewSubmissionDropdownComponent,
        ],
      },
    }).compileComponents();
  });

  describe('', () => {
    let testFixture: ComponentFixture<TestComponent>;

    // synchronous beforeEach
    beforeEach(() => {
      const html = `
        <ds-my-dspace-new-submission (uploadEnd)="reload($event)"></ds-my-dspace-new-submission>`;

      testFixture = createTestComponent(html, TestComponent) as ComponentFixture<TestComponent>;
    });

    afterEach(() => {
      testFixture.destroy();
    });

    it('should create MyDSpaceNewSubmissionComponent', inject([MyDSpaceNewSubmissionComponent], (app: MyDSpaceNewSubmissionComponent) => {
      expect(app).toBeDefined();
    }));
  });

  describe('', () => {
    let fixture: ComponentFixture<MyDSpaceNewSubmissionComponent>;
    let comp: MyDSpaceNewSubmissionComponent;

    beforeEach(() => {
      fixture = TestBed.createComponent(MyDSpaceNewSubmissionComponent);
      comp = fixture.componentInstance;
      comp.uploadFilesOptions.authToken = 'user-auth-token';
      comp.uploadFilesOptions.url = 'https://fake.upload-api.url';
      fixture.detectChanges();
    });

    it('should show a collection selector if only one file are uploaded', (done) => {
      spyOn((comp as any).modalService, 'open').and.returnValue({
        result: new Promise((res, rej) => {/****/
        }),
      });
      comp.afterFileLoaded(['']);
      expect((comp as any).modalService.open).toHaveBeenCalled();
      done();
    });
  });
});

// declare a test component
@Component({
  selector: 'ds-test-cmp',
  template: ``,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NgbModule,
  ],
})
class TestComponent {

  reload = (event) => {
    return;
  };
}
