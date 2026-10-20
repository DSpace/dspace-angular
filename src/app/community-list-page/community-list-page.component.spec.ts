import {
  ComponentFixture,
  inject,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { getMockThemeService } from '../shared/theme-support/test/theme-service.mock';
import { ThemeService } from '../shared/theme-support/theme.service';
import { CommunityListPageComponent } from './community-list-page.component';
import { CommunityListService } from './community-list-service';

describe('CommunityListPageComponent', () => {
  let component: CommunityListPageComponent;
  let fixture: ComponentFixture<CommunityListPageComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        CommunityListPageComponent,
      ],
      providers: [
        CommunityListPageComponent,
        { provide: ThemeService, useValue: getMockThemeService() },
        { provide: CommunityListService, useValue: {} },
        provideTranslateService(),
      ],
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CommunityListPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', inject([CommunityListPageComponent], (comp: CommunityListPageComponent) => {
    expect(comp).toBeTruthy();
  }));

});
