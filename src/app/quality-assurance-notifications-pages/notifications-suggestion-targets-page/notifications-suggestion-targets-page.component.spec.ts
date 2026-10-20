import { CommonModule } from '@angular/common';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ActivatedRouteStub } from '@dspace/core/testing/active-router.stub';
import { provideTranslateService } from '@ngx-translate/core';
import { MockComponent } from 'ng-mocks';

import { AdminNotificationsPublicationClaimPageComponent } from '../../admin/admin-notifications/admin-notifications-publication-claim-page/admin-notifications-publication-claim-page.component';
import { SuggestionSourcesComponent } from '../../notifications/suggestions/sources/suggestion-sources.component';
import { NotificationsSuggestionTargetsPageComponent } from './notifications-suggestion-targets-page.component';

describe('NotificationsSuggestionTargetsPageComponent', () => {
  let component: NotificationsSuggestionTargetsPageComponent;
  let fixture: ComponentFixture<NotificationsSuggestionTargetsPageComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        NotificationsSuggestionTargetsPageComponent,
        MockComponent(SuggestionSourcesComponent),
      ],
      providers: [
        AdminNotificationsPublicationClaimPageComponent,
        { provide: ActivatedRoute, useValue: new ActivatedRouteStub() },
        provideTranslateService(),
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(NotificationsSuggestionTargetsPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
