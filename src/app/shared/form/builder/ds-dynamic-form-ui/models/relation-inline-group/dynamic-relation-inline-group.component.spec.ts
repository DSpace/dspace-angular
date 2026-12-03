import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
} from '@angular/core';
import {
  ComponentFixture,
  inject,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { APP_CONFIG } from '@dspace/config/app-config.interface';
import { FormRowModel } from '@dspace/core/config/models/config-submission-form.model';
import { SubmissionFormsModel } from '@dspace/core/config/models/config-submission-forms.model';
import { APP_DATA_SERVICES_MAP } from '@dspace/core/data-services-map-type';
import { PLACEHOLDER_PARENT_METADATA } from '@dspace/core/shared/form/ds-dynamic-form-constants';
import { FormFieldModel } from '@dspace/core/shared/form/models/form-field.model';
import { FormFieldMetadataValueObject } from '@dspace/core/shared/form/models/form-field-metadata-value.model';
import { SubmissionServiceStub } from '@dspace/core/testing/submission-service.stub';
import { createTestComponent } from '@dspace/core/testing/utils.test';
import { XSRFService } from '@dspace/core/xsrf/xsrf.service';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import {
  DYNAMIC_FORM_CONTROL_MAP_FN,
  DynamicFormControlEvent,
  DynamicFormGroupModel,
  DynamicFormLayoutService,
  DynamicFormValidationService,
} from '@ng-dynamic-forms/core';
import { provideMockActions } from '@ngrx/effects/testing';
import { provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService } from '@ngx-translate/core';
import {
  Observable,
  of,
} from 'rxjs';

import { environment } from '../../../../../../../environments/environment.test';
import { SubmissionService } from '../../../../../../submission/submission.service';
import { SubmissionObjectService } from '../../../../../../submission/submission-object.service';
import { LiveRegionService } from '../../../../../live-region/live-region.service';
import { FormComponent } from '../../../../form.component';
import { FormService } from '../../../../form.service';
import { FormBuilderService } from '../../../form-builder.service';
import { dsDynamicFormControlMapFn } from '../../ds-dynamic-form-control-map-fn';
import { DsDynamicInputModel } from '../ds-dynamic-input.model';
import { DynamicRowArrayModel } from '../ds-dynamic-row-array-model';
import { DynamicRowGroupModel } from '../ds-dynamic-row-group-model';
import {
  DynamicRelationGroupModel,
  DynamicRelationGroupModelConfig,
} from '../relation-group/dynamic-relation-group.model';
import { DsDynamicRelationInlineGroupComponent } from './dynamic-relation-inline-group.components';


export let FORM_GROUP_TEST_MODEL_CONFIG;

export let FORM_GROUP_TEST_GROUP;

const submissionId = '1234';
const metadataSecurity = {
  'uuid': null,
  'metadataSecurityDefault': [
    0,
    1,
  ],
  'metadataCustomSecurity': {},
  'type': 'securitysetting',
  '_links': {
    'self': {
      'href': 'http://localhost:8080/server/api/core/securitysettings',
    },
  },
};

const initialState: any = {
  core: {
    'bitstreamFormats': {},
    'cache/object': {},
    'cache/syncbuffer': {},
    'cache/object-updates': {},
    'data/request': {},
    'history': {},
    'index': {},
    'auth': {},
    'json/patch': {},
    'metaTag': {},
    'route': {},
  },
};

function init() {
  FORM_GROUP_TEST_MODEL_CONFIG = {
    disabled: false,
    errorMessages: { required: 'You must specify at least one author.' },
    formConfiguration: [{
      fields: [{
        hints: 'Enter the name of the author.',
        input: { type: 'onebox' },
        label: 'Author',
        languageCodes: [],
        mandatory: 'true',
        mandatoryMessage: 'Required field!',
        repeatable: false,
        selectableMetadata: [{
          controlledVocabulary: 'RPAuthority',
          closed: false,
          metadata: 'dc.contributor.author',
        }],
      } as FormFieldModel, {
        hints: 'Enter the affiliation of the author.',
        input: { type: 'onebox' },
        label: 'Affiliation',
        languageCodes: [],
        mandatory: 'false',
        repeatable: false,
        selectableMetadata: [{
          controlledVocabulary: 'OUAuthority',
          closed: false,
          metadata: 'local.contributor.affiliation',
        }],
      } as FormFieldModel],
    } as FormRowModel],
    submissionId,
    id: 'dc_contributor_author',
    label: 'Authors',
    isInlineGroup: true,
    mandatoryField: 'dc.contributor.author',
    name: 'dc.contributor.author',
    placeholder: 'Authors',
    readOnly: false,
    relationFields: ['local.contributor.affiliation'],
    required: true,
    scopeUUID: '43fe1f8c-09a6-4fcf-9c78-5d4fed8f2c8f',
    submissionScope: undefined,
    validators: { required: null },
    repeatable: false,
    metadataFields: [],
    hasSelectableMetadata: false,
  } as DynamicRelationGroupModelConfig;

  FORM_GROUP_TEST_GROUP = new FormGroup({
    dc_contributor_author: new FormControl(),
  });

}

describe('DsDynamicRelationInlineGroupComponent test suite', () => {
  let testComp: TestComponent;
  let groupComp: DsDynamicRelationInlineGroupComponent;
  let groupCompAsAny: any;
  let testFixture: ComponentFixture<TestComponent>;
  let groupFixture: ComponentFixture<DsDynamicRelationInlineGroupComponent>;
  let modelValue: any;
  let html;
  let control1: FormControl;
  let model1: DsDynamicInputModel;
  let control2: FormControl;
  let model2: DsDynamicInputModel;
  let event: DynamicFormControlEvent;
  const submissionServiceStub: any = new SubmissionServiceStub();

  // async beforeEach
  beforeEach(waitForAsync(() => {
    init();
    /* TODO make sure these files use mocks instead of real services/components https://github.com/DSpace/dspace-angular/issues/281 */
    TestBed.configureTestingModule({
      imports: [
        BrowserAnimationsModule,
        FormsModule,
        ReactiveFormsModule,
        NgbModule,
        // MockComponent(FormComponent),
        FormComponent,
        DsDynamicRelationInlineGroupComponent,
        TestComponent,
      ], // declare the test component
      providers: [
        ChangeDetectorRef,
        DsDynamicRelationInlineGroupComponent,
        DynamicFormValidationService,
        DynamicFormLayoutService,
        FormBuilderService,
        FormComponent,
        FormService,
        provideMockStore({ initialState }),
        provideMockActions(() => new Observable<any>()),
        { provide: SubmissionService, useValue: submissionServiceStub },
        { provide: XSRFService, useValue: {} },
        { provide: LiveRegionService, useValue: {} },
        { provide: APP_CONFIG, useValue: environment },
        { provide: APP_DATA_SERVICES_MAP, useValue: {} },
        { provide: DYNAMIC_FORM_CONTROL_MAP_FN, useValue: dsDynamicFormControlMapFn },
        { provide: HttpClient, useValue: {} },
        { provide: SubmissionObjectService, useValue: {} },
        provideTranslateService(),
      ],
    });

  }));

  describe('', () => {
    // synchronous beforeEach
    beforeEach(() => {
      submissionServiceStub.getSubmissionSecurityConfiguration.and.returnValue(of(metadataSecurity));
      html = `<ds-dynamic-relation-inline-group [model]="model"
                            [formId]="formId"
                            [group]="group"
                            (blur)="onBlur($event)"
                            (change)="onValueChange($event)"
                            (focus)="onFocus($event)"></ds-dynamic-relation-inline-group>`;

      testFixture = createTestComponent(html, TestComponent) as ComponentFixture<TestComponent>;
      testComp = testFixture.componentInstance;
    });

    afterEach(() => {
      testFixture.destroy();
      testComp = null;
    });

    it('should create DsDynamicRelationGroupComponent', inject([DsDynamicRelationInlineGroupComponent], (app: DsDynamicRelationInlineGroupComponent) => {

      expect(app).toBeDefined();
    }));
  });

  describe('when init model value is empty', () => {
    beforeEach(inject([FormBuilderService], (service: FormBuilderService) => {

      groupFixture = TestBed.createComponent(DsDynamicRelationInlineGroupComponent);
      service = TestBed.inject(FormBuilderService as any);
      submissionServiceStub.getSubmissionSecurityConfiguration.and.returnValue(of(metadataSecurity));
      groupComp = groupFixture.componentInstance; // FormComponent test instance
      groupCompAsAny = groupComp;
      groupComp.formId = 'testForm';
      groupComp.group = FORM_GROUP_TEST_GROUP;
      groupComp.model = new DynamicRelationGroupModel(FORM_GROUP_TEST_MODEL_CONFIG);
      groupFixture.detectChanges();
      control1 = service.getFormControlById('dc_contributor_author', groupCompAsAny.formRef.formGroup, groupComp.formModel) as FormControl;
      model1 = service.findById('dc_contributor_author', groupComp.formModel) as DsDynamicInputModel;
      control2 = service.getFormControlById('local_contributor_affiliation', groupCompAsAny.formRef.formGroup, groupComp.formModel) as FormControl;
      model2 = service.findById('local_contributor_affiliation', groupComp.formModel) as DsDynamicInputModel;

    }));

    afterEach(() => {
      groupFixture.destroy();
      groupComp = null;
    });

    it('should init component properly', () => {

      expect(groupComp.formModel.length).toEqual(1);
      expect((groupComp.formModel[0]) instanceof DynamicRowArrayModel).toBeTruthy();
    });

    it('should init array model', () => {
      const formConfig = { rows: groupComp.model.formConfiguration } as SubmissionFormsModel;
      const formArrayModel = groupComp.initArrayModel(formConfig);

      expect(formArrayModel.length).toEqual(1);
      expect((formArrayModel[0]) instanceof DynamicRowArrayModel).toBeTruthy();
      expect(formArrayModel[0].id).toBe('dc_contributor_author_array');

    });

    it('should init array item model', inject([FormBuilderService], (service: FormBuilderService) => {
      const formConfig = { rows: groupComp.model.formConfiguration } as SubmissionFormsModel;
      const expectedFormArrayItemModel = service.modelFromConfiguration(
        submissionId,
        formConfig,
        groupComp.model.scopeUUID,
        {},
        groupComp.model.submissionScope,
        groupComp.model.readOnly,
      );

      const formArrayItemModel: DynamicFormGroupModel = groupComp.initArrayItemModel(formConfig) as DynamicFormGroupModel;

      expect(formArrayItemModel.group.length).toBe((expectedFormArrayItemModel[0] as DynamicFormGroupModel).group.length);
      expect(formArrayItemModel.type).toBe('GROUP');
    }));

    it('should return emit blur event on blur', () => {
      event = {
        $event: new Event('blur'),
        context: null,
        control: null,
        group: null,
        model: null,
        type: 'blur',
      };
      spyOn(groupCompAsAny.blur, 'emit');

      groupComp.onBlur(event);

      expect(groupCompAsAny.blur.emit).toHaveBeenCalled();
    });

    describe('onChange', () => {
      beforeEach(() => {
        submissionServiceStub.getSubmissionSecurityConfiguration.and.returnValue(of(metadataSecurity));
        const formConfig = { rows: groupComp.model.formConfiguration } as SubmissionFormsModel;
        const formArrayModel: DynamicRowArrayModel[] = groupComp.initArrayModel(formConfig) as DynamicRowArrayModel[];
        const group = formArrayModel[0].groups[0];
        const model = (group.group[0] as DynamicRowGroupModel).group[0];
        model.parent = group;

        event = {
          $event: new Event('change'),
          context: null,
          control: null,
          group: null,
          model: model,
          type: 'change',
        };

      });

      it('should remove array item when group model is empty', () => {

        spyOn(groupComp, 'hasEmptyGroupValue').and.returnValue(true);
        spyOn(groupCompAsAny, 'getRowValue');
        spyOn(groupCompAsAny, 'removeItemFromArray');
        spyOn(groupCompAsAny, 'removeItemFromModelValue');
        spyOn((groupCompAsAny).change, 'emit');

        groupComp.onChange(event);

        expect(groupCompAsAny.getRowValue).toHaveBeenCalled();
        expect(groupCompAsAny.removeItemFromArray).toHaveBeenCalled();
        expect(groupCompAsAny.removeItemFromModelValue).toHaveBeenCalled();
        expect(groupCompAsAny.change.emit).toHaveBeenCalled();
      });

      it('should validate form when mandatory group field is empty', () => {

        spyOn(groupComp, 'hasEmptyGroupValue').and.returnValue(false);
        spyOn(groupCompAsAny, 'getRowValue').and.returnValue({ 'dc.contributor.author': null, 'local.contributor.affiliation': 'test' });
        spyOn(groupCompAsAny.formService, 'validateAllFormFields');
        spyOn(groupCompAsAny.change, 'emit');

        groupComp.onChange(event);

        expect(groupCompAsAny.getRowValue).toHaveBeenCalled();
        expect(groupCompAsAny.formService.validateAllFormFields).toHaveBeenCalled();
        expect(groupCompAsAny.change.emit).toHaveBeenCalled();
      });

      it('should update Array Model Value', () => {

        spyOn(groupComp, 'hasEmptyGroupValue').and.returnValue(false);
        spyOn(groupCompAsAny, 'getRowValue').and.returnValue({ 'dc.contributor.author': 'test', 'local.contributor.affiliation': 'test' });
        spyOn(groupCompAsAny, 'updateArrayModelValue');
        spyOn(groupCompAsAny.change, 'emit');

        groupComp.onChange(event);

        expect(groupCompAsAny.getRowValue).toHaveBeenCalled();
        expect(groupCompAsAny.change.emit).toHaveBeenCalled();
      });
    });

    it('should return true when group Value is empty', () => {

      let groupValue: any = { 'dc.contributor.author': '', 'local.contributor.affiliation': PLACEHOLDER_PARENT_METADATA };

      groupComp.hasEmptyGroupValue(groupValue);

      expect(groupComp.hasEmptyGroupValue(groupValue)).toBeTruthy();

      groupValue = { 'dc.contributor.author': '', 'local.contributor.affiliation': '' };

      groupComp.hasEmptyGroupValue(groupValue);

      expect(groupComp.hasEmptyGroupValue(groupValue)).toBeTruthy();

      groupValue = {};

      groupComp.hasEmptyGroupValue(groupValue);

      expect(groupComp.hasEmptyGroupValue(groupValue)).toBeTruthy();
    });

    it('should return false when group Value is not empty', () => {

      let groupValue: any = { 'dc.contributor.author': 'test', 'local.contributor.affiliation': PLACEHOLDER_PARENT_METADATA };

      groupComp.hasEmptyGroupValue(groupValue);

      expect(groupComp.hasEmptyGroupValue(groupValue)).toBeFalsy();

      groupValue = { 'dc.contributor.author': '', 'local.contributor.affiliation': 'test' };

      groupComp.hasEmptyGroupValue(groupValue);

      expect(groupComp.hasEmptyGroupValue(groupValue)).toBeFalsy();
    });

    it('should return emit focus event on focus', () => {
      event = {
        $event: new Event('focus'),
        context: null,
        control: null,
        group: null,
        model: null,
        type: 'focus',
      };
      spyOn(groupCompAsAny.focus, 'emit');

      groupComp.onFocus(event);

      expect(groupCompAsAny.focus.emit).toHaveBeenCalled();
    });

    it('should call removeItemFromModelValue method', () => {
      const model: any = {
        parent: {
          index: 1,
          parent: {
            size: 2,
          },
        },
      };
      event = {
        $event: new Event('remove'),
        context: null,
        control: null,
        group: null,
        model: model,
        type: 'remove',
      };
      modelValue = [{
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
      }, {
        'dc.contributor.author': new FormFieldMetadataValueObject('test author 2'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation 2'),
      }];
      groupComp.model.value = modelValue;
      spyOn(groupCompAsAny, 'removeItemFromModelValue');

      groupComp.remove(event);

      expect(groupCompAsAny.removeItemFromModelValue).toHaveBeenCalled();
    });

    it('should not call removeItemFromModelValue method', () => {
      const model: any = {
        parent: {
          index: 1,
          parent: {
            size: 1,
          },
        },
      };
      event = {
        $event: new Event('remove'),
        context: null,
        control: null,
        group: null,
        model: model,
        type: 'remove',
      };
      modelValue = [{
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
      }, {
        'dc.contributor.author': new FormFieldMetadataValueObject('test author 2'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation 2'),
      }];
      groupComp.model.value = modelValue;
      spyOn(groupCompAsAny, 'removeItemFromModelValue');

      groupComp.remove(event);

      expect(groupCompAsAny.removeItemFromModelValue).not.toHaveBeenCalled();
    });

    it('should return form row value properly', () => {
      const formGroup: any = {
        group:[
          {
            name: 'dc.contributor.author',
            value: new FormFieldMetadataValueObject('test author'),
          },
          {
            name: 'local.contributor.affiliation',
            value: new FormFieldMetadataValueObject('test affiliation'),
          },
        ],
      };
      const expectedValue = {
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
      };

      expect(groupCompAsAny.getRowValue(formGroup)).toEqual(expectedValue);
    });

    it('should normalize Group Form Value', () => {
      const groupValue: any = {
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject(PLACEHOLDER_PARENT_METADATA),
      };
      const normalizedValue = {
        'dc.contributor.author': [new FormFieldMetadataValueObject('test author')],
      };

      expect(groupCompAsAny.normalizeGroupFormValue(groupValue)).toEqual(normalizedValue);
    });

    it('should remove item from model value array', () => {
      modelValue = [{
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
      }, {
        'dc.contributor.author': new FormFieldMetadataValueObject('test author 2'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation 2'),
      }];
      groupComp.model.value = modelValue;

      const expectedModelValue = [{
        'dc.contributor.author': new FormFieldMetadataValueObject('test author 2'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation 2'),
      }];
      spyOn(groupCompAsAny.change, 'emit');
      groupCompAsAny.removeItemFromModelValue(0);

      expect(groupCompAsAny.model.value).toEqual(expectedModelValue);
      expect(groupCompAsAny.change.emit).toHaveBeenCalled();
    });

    it('should remove item from array model', () => {
      const model: any = {
        parent: {
          index: 1,
          parent: {
            parent: {
              size: 2,
            },
          },
        },
      };
      event = {
        $event: new Event('remove'),
        context: null,
        control: null,
        group: null,
        model: model,
        type: 'remove',
      };

      spyOn(groupCompAsAny.formBuilderService, 'getPath');
      spyOn(groupCompAsAny.formBuilderService, 'removeFormArrayGroup');
      spyOn(groupCompAsAny.formService, 'changeForm');
      spyOn(groupCompAsAny.formGroup, 'get');

      groupCompAsAny.removeItemFromArray(event);

      expect(groupCompAsAny.formService.changeForm).toHaveBeenCalled();
      expect(groupCompAsAny.formBuilderService.removeFormArrayGroup).toHaveBeenCalled();
    });

    it('should not remove item from array model when size is less than 2', () => {
      const model: any = {
        parent: {
          index: 1,
          parent: {
            parent: {
              size: 1,
            },
          },
        },
      };
      event = {
        $event: new Event('remove'),
        context: null,
        control: null,
        group: null,
        model: model,
        type: 'remove',
      };

      spyOn(groupCompAsAny.formBuilderService, 'getPath');
      spyOn(groupCompAsAny.formBuilderService, 'removeFormArrayGroup');
      spyOn(groupCompAsAny.formService, 'changeForm');
      spyOn(groupCompAsAny.formGroup, 'get');

      groupCompAsAny.removeItemFromArray(event);

      expect(groupCompAsAny.formService.changeForm).not.toHaveBeenCalled();
      expect(groupCompAsAny.formBuilderService.removeFormArrayGroup).not.toHaveBeenCalled();
    });

    it('should update model properly', () => {
      const groupValue: any = {
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
      };

      const expectedModelValue: any = [{
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
      }];

      spyOn(groupCompAsAny.change, 'emit');

      groupCompAsAny.updateArrayModelValue(groupValue, 0);

      expect(groupCompAsAny.model.value).toEqual(expectedModelValue);
    });

    it('should update model properly when model value is not empty', () => {
      const groupValue: any = {
        'dc.contributor.author': new FormFieldMetadataValueObject('test author 2'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation 2'),
      };

      modelValue = [{
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
      }];

      groupComp.model.value = modelValue;

      const expectedModelValue: any = [
        {
          'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
          'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
        },
        {
          'dc.contributor.author': new FormFieldMetadataValueObject('test author 2'),
          'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation 2'),
        },
      ];

      spyOn(groupCompAsAny.change, 'emit');

      groupCompAsAny.updateArrayModelValue(groupValue, 1);

      expect(groupCompAsAny.model.value).toEqual(expectedModelValue);
    });
  });

  describe('when init model value is not empty', () => {
    beforeEach(() => {

      groupFixture = TestBed.createComponent(DsDynamicRelationInlineGroupComponent);
      submissionServiceStub.getSubmissionSecurityConfiguration.and.returnValue(of(metadataSecurity));
      groupComp = groupFixture.componentInstance; // FormComponent test instance
      groupComp.formId = 'testForm';
      groupComp.group = FORM_GROUP_TEST_GROUP;
      groupComp.model = new DynamicRelationGroupModel(FORM_GROUP_TEST_MODEL_CONFIG);
      modelValue = [{
        'dc.contributor.author': new FormFieldMetadataValueObject('test author'),
        'local.contributor.affiliation': new FormFieldMetadataValueObject('test affiliation'),
      }];
      groupComp.model.value = modelValue;
      groupFixture.detectChanges();

    });

    afterEach(() => {
      groupFixture.destroy();
      groupComp = null;
    });

    it('should init component properly', () => {

      expect(groupComp.formModel.length).toEqual(1);
      expect((groupComp.formModel[0]) instanceof DynamicRowArrayModel).toBeTruthy();
    });

  });
});

// declare a test component
@Component({
  selector: 'ds-test-cmp',
  template: ``,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    FormsModule,
    NgbModule,
    ReactiveFormsModule,
  ],
})
class TestComponent {

  group = FORM_GROUP_TEST_GROUP;

  groupModelConfig = FORM_GROUP_TEST_MODEL_CONFIG;

  model = new DynamicRelationGroupModel(this.groupModelConfig);

  showErrorMessages = false;

}
