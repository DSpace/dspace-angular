import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { AdminNotifyMetricsBox } from '@dspace/config/admin-notify-metrics.config';
import { provideTranslateService } from '@ngx-translate/core';

import { NotificationBoxComponent } from './notification-box.component';

describe('NotificationBoxComponent', () => {
  let component: NotificationBoxComponent;
  let fixture: ComponentFixture<NotificationBoxComponent>;
  let mockBoxConfig: AdminNotifyMetricsBox;

  beforeEach(async () => {
    mockBoxConfig = {
      'color': '#D4EDDA',
      'title': 'admin-notify-dashboard.delivered',
      'config': 'NOTIFY.outgoing.delivered',
      'count': 79,
      'description': 'box description',
    };

    await TestBed.configureTestingModule({
      imports: [NotificationBoxComponent],
      providers: [provideTranslateService()],
    })
      .compileComponents();

    fixture = TestBed.createComponent(NotificationBoxComponent);
    component = fixture.componentInstance;
    component.boxConfig = mockBoxConfig;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
