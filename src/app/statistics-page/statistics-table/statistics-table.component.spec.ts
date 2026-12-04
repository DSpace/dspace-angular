import { DebugElement } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import { UsageReport } from '@dspace/core/statistics/models/usage-report.model';
import {
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';

import { StatisticsTableComponent } from './statistics-table.component';

describe('StatisticsTableComponent', () => {

  let component: StatisticsTableComponent;
  let de: DebugElement;
  let fixture: ComponentFixture<StatisticsTableComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslateModule.forRoot(),
        StatisticsTableComponent,
      ],
      providers: [
        { provide: DSpaceObjectDataService, useValue: {} },
        { provide: DSONameService, useValue: {} },
      ],
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(StatisticsTableComponent);
    component = fixture.componentInstance;
    de = fixture.debugElement;
    component.report = Object.assign(new UsageReport(), {
      points: [],
    });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('when the storage report is empty', () => {

    it ('should not display a table', () => {
      expect(de.query(By.css('table'))).toBeNull();
    });
  });

  describe('when the storage report has data', () => {

    beforeEach(() => {
      component.report = Object.assign(new UsageReport(), {
        points: [
          {
            id: 'item_1',
            values: {
              views: 7,
              downloads: 4,
            },
          },
          {
            id: 'item_2',
            values: {
              views: 8,
              downloads: 8,
            },
          },
        ],
      });
      component.ngOnInit();
      fixture.detectChanges();
    });

    it ('should display a table with the correct data', () => {

      expect(de.query(By.css('table'))).toBeTruthy();

      expect(de.query(By.css('th.views-header')).nativeElement.innerText)
        .toEqual('statistics.table.header.views');
      expect(de.query(By.css('th.downloads-header')).nativeElement.innerText)
        .toEqual('statistics.table.header.downloads');

      expect(de.query(By.css('td.item_1-views-data')).nativeElement.innerText)
        .toEqual('7');
      expect(de.query(By.css('td.item_1-downloads-data')).nativeElement.innerText)
        .toEqual('4');
      expect(de.query(By.css('td.item_2-views-data')).nativeElement.innerText)
        .toEqual('8');
      expect(de.query(By.css('td.item_2-downloads-data')).nativeElement.innerText)
        .toEqual('8');
    });
  });

  describe('when the report contains a metric count', () => {
    beforeEach(() => {
      const translate = TestBed.inject(TranslateService);
      translate.setTranslation('en', {
        'statistics.table.header.views': 'Views',
        'statistics.table.header.downloads': 'Downloads',
      });
      translate.use('en');
    });

    const cases = [
      { reportType: 'TotalDownloads', metric: 'views', pointType: 'bitstream', expectedLabel: 'Downloads' },
      { reportType: 'TotalDownloads', metric: 'downloads', pointType: 'bitstream', expectedLabel: 'Downloads' },
      { reportType: 'TotalVisits', metric: 'views', pointType: 'item', expectedLabel: 'Views' },
    ];

    for (const { reportType, metric, pointType, expectedLabel } of cases) {
      it(`should label the ${metric} metric in ${reportType} as ${expectedLabel}`, () => {
        component.report = Object.assign(new UsageReport(), {
          reportType,
          points: [
            { id: 'report_point', label: 'Report point', type: pointType, values: { [metric]: 8 } },
          ],
        });
        component.ngOnInit();
        fixture.detectChanges();

        expect(de.query(By.css(`th[scope="col"].${metric}-header`)).nativeElement.textContent.trim())
          .toBe(expectedLabel);
        expect(de.query(By.css(`td.report_point-${metric}-data`)).nativeElement.textContent.trim())
          .toBe('8');
      });
    }
  });
});
