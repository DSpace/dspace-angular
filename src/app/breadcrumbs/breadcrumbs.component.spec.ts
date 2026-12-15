import { DebugElement } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { Breadcrumb } from '@dspace/core/breadcrumbs/models/breadcrumb.model';
import { TranslateLoaderMock } from '@dspace/core/testing/translate-loader.mock';
import {
  TranslateLoader,
  TranslateModule,
} from '@ngx-translate/core';
import { of } from 'rxjs';

import { environment } from '../../environments/environment';
import { VarDirective } from '../shared/utils/var.directive';
import { BreadcrumbsComponent } from './breadcrumbs.component';
import { BreadcrumbsService } from './breadcrumbs.service';

describe('BreadcrumbsComponent', () => {
  let component: BreadcrumbsComponent;
  let fixture: ComponentFixture<BreadcrumbsComponent>;
  let breadcrumbsServiceMock: BreadcrumbsService;

  const expectBreadcrumb = (listItem: DebugElement, text: string, url: string) => {
    const anchor = listItem.query(By.css('a'));

    const textSpan = listItem.query(By.css('span'));

    if (url == null) {
      expect(anchor).toBeNull();
    } else {
      expect(anchor).toBeInstanceOf(DebugElement);
      expect(anchor.attributes.href).toEqual(url);
    }
    expect(textSpan.nativeElement.innerHTML).toEqual(text);
  };

  beforeEach(waitForAsync(() => {
    breadcrumbsServiceMock = {
      breadcrumbs$: of([
        // NOTE: a root breadcrumb is automatically rendered
        new Breadcrumb('bc 1', 'example.com'),
        new Breadcrumb('bc 2', 'another.com'),
      ]),
      showBreadcrumbs$: of(true),
    } as BreadcrumbsService;

    TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([]),
        TranslateModule.forRoot({
          loader: {
            provide: TranslateLoader,
            useClass: TranslateLoaderMock,
          },
        }),
        BreadcrumbsComponent,
        VarDirective,
      ],
      providers: [
        { provide: BreadcrumbsService, useValue: breadcrumbsServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BreadcrumbsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the breadcrumbs', () => {
    const breadcrumbs = fixture.debugElement.queryAll(By.css('.breadcrumb-item'));
    expect(breadcrumbs.length).toBe(3);
    expectBreadcrumb(breadcrumbs[0], 'home.breadcrumbs', '/home');
    expectBreadcrumb(breadcrumbs[1], 'bc 1', '/example.com');
    expectBreadcrumb(breadcrumbs[2].query(By.css('.text-truncate')), 'bc 2', null);
  });

  it('should not render markdown when it is disabled', () => {
    expect(environment.markdown.enabled).toBeFalse();
    expect(fixture.debugElement.queryAll(By.css('.breadcrumb-item strong')).length).toBe(0);
  });

});

describe('BreadcrumbsComponent with markdown enabled', () => {
  let fixture: ComponentFixture<BreadcrumbsComponent>;
  let originalEnabled: boolean;

  beforeAll(async () => {
    await import('markdown-it');
  });

  beforeEach(async () => {
    originalEnabled = environment.markdown.enabled;
    environment.markdown.enabled = true;

    const breadcrumbsServiceMock = {
      breadcrumbs$: of([
        new Breadcrumb('**bold** title', 'example.com'),
        new Breadcrumb('*active* title<script>alert(1)</script>', 'another.com'),
      ]),
      showBreadcrumbs$: of(true),
    } as BreadcrumbsService;

    await TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([]),
        TranslateModule.forRoot({
          loader: {
            provide: TranslateLoader,
            useClass: TranslateLoaderMock,
          },
        }),
        BreadcrumbsComponent,
        VarDirective,
      ],
      providers: [
        { provide: BreadcrumbsService, useValue: breadcrumbsServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BreadcrumbsComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    environment.markdown.enabled = originalEnabled;
  });

  it('should render markdown in the linked breadcrumbs', async () => {
    const link = fixture.debugElement.queryAll(By.css('.breadcrumb-item'))[1].query(By.css('a'));
    await fixture.whenStable();
    expect(link.attributes.href).toEqual('/example.com');
    expect(link.nativeElement.innerHTML).toContain('<strong>bold</strong> title');
  });

  it('should render markdown in the active breadcrumb and sanitize it', async () => {
    const active = fixture.debugElement.query(By.css('.breadcrumb-item.active'));
    await fixture.whenStable();
    expect(active.nativeElement.innerHTML).toContain('<em>active</em> title');
    expect(active.nativeElement.innerHTML).not.toContain('<script');
  });
});
