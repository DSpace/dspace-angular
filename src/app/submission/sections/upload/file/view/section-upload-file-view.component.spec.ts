import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import {
  ComponentFixture,
  inject,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { LocaleService } from '@dspace/core/locale/locale.service';
import { Metadata } from '@dspace/core/shared/metadata.utils';
import { createTestComponent } from '@dspace/core/testing/utils.test';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { FormComponent } from '../../../../../shared/form/form.component';
import { TruncatePipe } from '../../../../../shared/utils/truncate.pipe';
import { mockUploadFiles } from '../../../../utils/submission.mock';
import { SubmissionSectionUploadAccessConditionsComponent } from '../../accessConditions/submission-section-upload-access-conditions.component';
import { SubmissionSectionUploadFileViewComponent } from './section-upload-file-view.component';

describe('SubmissionSectionUploadFileViewComponent test suite', () => {

  let comp: SubmissionSectionUploadFileViewComponent;
  let compAsAny: any;
  let fixture: ComponentFixture<SubmissionSectionUploadFileViewComponent>;
  let localeService: any;
  const languageList = ['en;q=1', 'de;q=0.8'];
  const mockLocaleService = jasmine.createSpyObj('LocaleService', {
    getCurrentLanguageCode: jasmine.createSpy('getCurrentLanguageCode'),
    getLanguageCodeList: of(languageList),
  });

  const fileData: any = mockUploadFiles[0];

  beforeEach(waitForAsync(async () => {
    await TestBed.configureTestingModule({
      imports: [
        TruncatePipe,
        FormComponent,
        SubmissionSectionUploadFileViewComponent,
        TestComponent,
      ],
      providers: [
        SubmissionSectionUploadFileViewComponent,
        { provide: LocaleService, useValue: mockLocaleService },
        provideTranslateService(),
      ],
    })
      .overrideComponent(SubmissionSectionUploadFileViewComponent, {
        remove: {
          imports: [SubmissionSectionUploadAccessConditionsComponent],
        },
        add: {
          changeDetection: ChangeDetectionStrategy.Default,
        },
      })
      .compileComponents().then();
  }));

  describe('', () => {
    let testComp: TestComponent;
    let testFixture: ComponentFixture<TestComponent>;

    beforeEach(waitForAsync(async () => {
      const html = `
      <ds-submission-section-upload-file-view [fileData]="fileData"></ds-submission-section-upload-file-view>`;

      testFixture = createTestComponent(html, TestComponent) as ComponentFixture<TestComponent>;
      localeService = TestBed.inject(LocaleService);
      localeService.getCurrentLanguageCode.and.returnValue(of('en'));
      testComp = testFixture.componentInstance;
    }));

    afterEach(() => {
      testFixture.destroy();
    });

    it('should create SubmissionSectionUploadFileViewComponent', inject([SubmissionSectionUploadFileViewComponent], (app: SubmissionSectionUploadFileViewComponent) => {

      expect(app).toBeDefined();

    }));
  });

  describe('', () => {
    beforeEach(waitForAsync(async () => {
      localeService = TestBed.inject(LocaleService);
      localeService.getCurrentLanguageCode.and.returnValue(of('en'));
      fixture = TestBed.createComponent(SubmissionSectionUploadFileViewComponent);
      comp = fixture.componentInstance;
      compAsAny = comp;
    }));

    afterEach(() => {
      fixture.destroy();
      comp = null;
      compAsAny = null;
    });

    it('should init metadata array properly', () => {
      comp.fileData = fileData;
      const expectMetadataMap = {
        [comp.fileTitleKey]: Metadata.all(fileData.metadata, 'dc.title'),
        [comp.fileDescrKey]: [],
      };

      fixture.detectChanges();

      expect(comp.metadata).toEqual(expectMetadataMap);

    });

  });
});

// declare a test component
@Component({
  selector: 'ds-test-cmp',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ``,
})
class TestComponent {

  fileData = mockUploadFiles[0];
}
