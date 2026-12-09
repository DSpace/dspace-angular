import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { GroupDataService } from '@dspace/core/eperson/group-data.service';
import { Group } from '@dspace/core/eperson/models/group.model';
import { ResourcePolicy } from '@dspace/core/resource-policy/models/resource-policy.model';
import { DSONameServiceMock } from '@dspace/core/testing/dso-name.service.mock';
import { createSuccessfulRemoteDataObject$ } from '@dspace/core/utilities/remote-data.utils';
import {
  TranslateLoader,
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import {
  firstValueFrom,
  Observable,
  of,
} from 'rxjs';

import { SubmissionSectionUploadAccessConditionsComponent } from './submission-section-upload-access-conditions.component';

class AccessConditionsTranslateLoader implements TranslateLoader {
  getTranslation(lang: string): Observable<any> {
    return of({
      'access-condition-option.openaccess': 'Open access',
      'access-condition-option.embargo': 'Open access from a date',
      'access-condition-option.lease': 'Open access until a date',
      'access-control-option-start-date': 'Grant access from',
      'access-control-option-end-date': 'Grant access until',
    });
  }
}

function policy(values: Partial<ResourcePolicy>): ResourcePolicy {
  return Object.assign(new ResourcePolicy(), { action: 'READ' }, values);
}

describe('SubmissionSectionUploadAccessConditionsComponent', () => {
  let fixture: ComponentFixture<SubmissionSectionUploadAccessConditionsComponent>;
  let component: SubmissionSectionUploadAccessConditionsComponent;
  let groupService: jasmine.SpyObj<GroupDataService>;

  beforeEach(async () => {
    groupService = jasmine.createSpyObj('GroupDataService', ['findByHref']);
    groupService.findByHref.and.returnValue(
      createSuccessfulRemoteDataObject$(Object.assign(new Group(), { name: 'Some group' })));

    await TestBed.configureTestingModule({
      imports: [
        SubmissionSectionUploadAccessConditionsComponent,
        TranslateModule.forRoot({
          loader: { provide: TranslateLoader, useClass: AccessConditionsTranslateLoader },
        }),
      ],
      providers: [
        { provide: DSONameService, useClass: DSONameServiceMock },
        { provide: GroupDataService, useValue: groupService },
      ],
    }).compileComponents();

    await firstValueFrom(TestBed.inject(TranslateService).use('en'));
  });

  function render(accessConditions: ResourcePolicy[]): string[] {
    fixture = TestBed.createComponent(SubmissionSectionUploadAccessConditionsComponent);
    component = fixture.componentInstance;
    component.accessConditions = accessConditions;
    fixture.detectChanges();
    return Array.from(fixture.nativeElement.querySelectorAll('.badge'))
      .map((badge: HTMLElement) => badge.textContent.replace(/\s+/g, ' ').trim());
  }

  it('should show a translated option without dates by its name only', () => {
    expect(render([policy({ name: 'openaccess' })])).toEqual(['Open access']);
  });

  it('should show the start date of an option that has one', () => {
    expect(render([policy({ name: 'embargo', startDate: '2030-01-01' })]))
      .toEqual(['Open access from a date – Grant access from 2030-01-01']);
  });

  it('should show the end date of an option that has one', () => {
    expect(render([policy({ name: 'lease', endDate: '2030-01-01' })]))
      .toEqual(['Open access until a date – Grant access until 2030-01-01']);
  });

  it('should show options with other names too, falling back to the raw name', () => {
    expect(render([policy({ name: 'custom-option', startDate: '2030-01-01' })]))
      .toEqual(['custom-option – Grant access from 2030-01-01']);
  });

  it('should name an unnamed policy after its group', () => {
    const unnamed = policy({ name: null, _links: { group: { href: 'group-href' } } as any });
    expect(render([unnamed])).toEqual(['Some group']);
    expect(groupService.findByHref).toHaveBeenCalledWith('group-href');
  });
});
