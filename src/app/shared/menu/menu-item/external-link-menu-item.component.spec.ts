import { DebugElement } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTranslateService } from '@ngx-translate/core';

import { ExternalLinkMenuItemComponent } from './external-link-menu-item.component';

describe('ExternalLinkMenuItemComponent', () => {
  let component: ExternalLinkMenuItemComponent;
  let fixture: ComponentFixture<ExternalLinkMenuItemComponent>;
  let debugElement: DebugElement;
  let text;
  let link;

  function init() {
    text = 'HELLO';
    link = 'https://google.com/';
  }

  beforeEach(waitForAsync(() => {
    init();
    TestBed.configureTestingModule({
      imports: [ExternalLinkMenuItemComponent],
      providers: [
        { provide: 'itemModelProvider', useValue: { text: text, href: link } },
        provideTranslateService(),
      ],
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExternalLinkMenuItemComponent);
    component = fixture.componentInstance;
    debugElement = fixture.debugElement;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should contain the correct text', () => {
    const textContent = debugElement.query(By.css('a')).nativeElement.textContent;
    expect(textContent).toEqual(text);
  });

  it('should have the right href attribute', () => {
    const links = fixture.debugElement.queryAll(By.css('a'));
    expect(links.length).toBe(1);
    expect(links[0].nativeElement.href).toBe(link);
  });
});
