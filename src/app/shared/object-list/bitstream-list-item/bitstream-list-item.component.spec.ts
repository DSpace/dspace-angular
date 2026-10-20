import { CommonModule } from '@angular/common';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { DSONameServiceMock } from '@dspace/core/testing/dso-name.service.mock';
import { provideTranslateService } from '@ngx-translate/core';

import { BitstreamListItemComponent } from './bitstream-list-item.component';

describe('BitstreamListItemComponent', () => {
  let component: BitstreamListItemComponent;
  let fixture: ComponentFixture<BitstreamListItemComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterModule.forRoot([]), BitstreamListItemComponent],
      providers: [{ provide: DSONameService, useValue: new DSONameServiceMock() }, provideTranslateService()],
    })
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(BitstreamListItemComponent);
    component = fixture.componentInstance;
    // @ts-ignore
    component.object = { name: 'test' };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
