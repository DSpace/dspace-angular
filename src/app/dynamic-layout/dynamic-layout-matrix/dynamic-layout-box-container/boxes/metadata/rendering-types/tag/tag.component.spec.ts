import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { LayoutField } from '@dspace/core/layout/models/box.model';
import { Item } from '@dspace/core/shared/item.model';
import { MetadataValue } from '@dspace/core/shared/metadata.models';
import { TranslateLoaderMock } from '@dspace/core/testing/translate-loader.mock';
import {
  TranslateLoader,
  TranslateModule,
} from '@ngx-translate/core';

import { FieldRenderingType } from '../field-rendering-type';
import { TagComponent } from './tag.component';

describe('TagComponent', () => {
  let component: TagComponent;
  let fixture: ComponentFixture<TagComponent>;

  const metadataValues = [
    Object.assign(new MetadataValue(), { value: 'HKU', language: null, authority: null, confidence: -1, place: 0 }),
    Object.assign(new MetadataValue(), { value: 'ASDF', language: null, authority: null, confidence: -1, place: 1 }),
  ];

  const testItem = Object.assign(new Item(), {
    type: 'item',
    metadata: {
      'dc.subject': metadataValues,
    },
    uuid: 'test-item-uuid',
  });

  const mockField: LayoutField = {
    metadata: 'dc.subject',
    label: 'Subject',
    rendering: FieldRenderingType.TAG,
    fieldType: 'METADATA',
    style: 'test-style',
    styleLabel: 'test-style-label',
    styleValue: 'test-style-value',
    labelAsHeading: false,
    valuesInline: true,
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslateModule.forRoot({
          loader: {
            provide: TranslateLoader,
            useClass: TranslateLoaderMock,
          },
        }),
        BrowserAnimationsModule,
        TagComponent,
      ],
      providers: [
        { provide: 'fieldProvider', useValue: mockField },
        { provide: 'itemProvider', useValue: testItem },
        { provide: 'renderingSubTypeProvider', useValue: '' },
        { provide: 'tabNameProvider', useValue: '' },
      ],
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TagComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not use the chips component', () => {
    expect(fixture.debugElement.query(By.css('ds-chips'))).toBeNull();
  });

  it('should render all values as non-interactive tags if it has no indexToBeRendered', () => {
    const tags = fixture.debugElement.queryAll(By.css('div[role="listitem"] span.nav-link'));
    expect(tags.length).toBe(2);
    expect(tags[0].nativeElement.textContent).toContain('HKU');
    expect(tags[1].nativeElement.textContent).toContain('ASDF');
    tags.forEach((tag) => {
      expect(tag.nativeElement.getAttribute('tabindex')).toBeNull();
      expect(tag.nativeElement.getAttribute('title')).toBeNull();
    });
  });

  it('should render a single tag if it has indexToBeRendered', () => {
    component.indexToBeRendered = 1;
    component.ngOnInit();
    fixture.detectChanges();

    const tags = fixture.debugElement.queryAll(By.css('div[role="listitem"] span.nav-link'));
    expect(tags.length).toBe(1);
    expect(tags[0].nativeElement.textContent).toContain('ASDF');
  });
});
