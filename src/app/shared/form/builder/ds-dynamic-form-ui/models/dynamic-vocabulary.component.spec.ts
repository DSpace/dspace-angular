import {
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import {
  UntypedFormControl,
  UntypedFormGroup,
} from '@angular/forms';
import { FormFieldMetadataValueObject } from '@dspace/core/shared/form/models/form-field-metadata-value.model';
import { PageInfo } from '@dspace/core/shared/page-info.model';
import { Vocabulary } from '@dspace/core/submission/vocabularies/models/vocabulary.model';
import { VocabularyEntry } from '@dspace/core/submission/vocabularies/models/vocabulary-entry.model';
import { VocabularyOptions } from '@dspace/core/submission/vocabularies/models/vocabulary-options.model';
import { VocabularyService } from '@dspace/core/submission/vocabularies/vocabulary.service';
import {
  mockDynamicFormLayoutService,
  mockDynamicFormValidationService,
} from '@dspace/core/testing/dynamic-form-mock-services';
import { SubmissionServiceStub } from '@dspace/core/testing/submission-service.stub';
import { VocabularyServiceStub } from '@dspace/core/testing/vocabulary-service.stub';
import { createSuccessfulRemoteDataObject$ } from '@dspace/core/utilities/remote-data.utils';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import {
  DynamicFormControlCustomEvent,
  DynamicFormLayoutService,
  DynamicFormValidationService,
} from '@ng-dynamic-forms/core';
import { of } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

import { SubmissionService } from '../../../../../submission/submission.service';
import { FormBuilderService } from '../../form-builder.service';
import { DsDynamicInputModel } from './ds-dynamic-input.model';
import { DsDynamicVocabularyComponent } from './dynamic-vocabulary.component';

/**
 * Concrete implementation of the abstract DsDynamicVocabularyComponent used for testing purposes
 */
@Component({
  selector: 'ds-test-dynamic-vocabulary',
  template: '',
})
class TestDynamicVocabularyComponent extends DsDynamicVocabularyComponent {
  @Input() group: UntypedFormGroup;
  @Input() model: any;

  @Output() blur: EventEmitter<any> = new EventEmitter<any>();
  @Output() change: EventEmitter<any> = new EventEmitter<any>();
  @Output() focus: EventEmitter<any> = new EventEmitter<any>();
  @Output() customEvent: EventEmitter<DynamicFormControlCustomEvent> = new EventEmitter();

  public pageInfo: PageInfo;
  public currentValue: any;

  constructor(protected vocabularyService: VocabularyService,
              protected layoutService: DynamicFormLayoutService,
              protected validationService: DynamicFormValidationService,
              protected formBuilderService: FormBuilderService,
              protected modalService: NgbModal,
              protected submissionService: SubmissionService,
  ) {
    super(vocabularyService, layoutService, validationService, formBuilderService, modalService, submissionService);
  }

  setCurrentValue(value: any, init = false) {
    this.currentValue = value;
  }

  /**
   * Expose the protected method for testing
   */
  public callUpdatePageInfo(elementsPerPage: number, currentPage: number, totalElements?: number, totalPages?: number) {
    this.updatePageInfo(elementsPerPage, currentPage, totalElements, totalPages);
  }

  /**
   * Expose the protected properties for testing
   */
  public setOtherInfo(otherInfoValue: string, otherName: string, otherInfoValuesUnformatted: string[]) {
    this.otherInfoValue = otherInfoValue;
    this.otherName = otherName;
    this.otherInfoValuesUnformatted = otherInfoValuesUnformatted;
  }
}

describe('DsDynamicVocabularyComponent', () => {
  let comp: TestDynamicVocabularyComponent;
  let fixture: ComponentFixture<TestDynamicVocabularyComponent>;
  let vocabularyService: VocabularyServiceStub;
  let formBuilderService: jasmine.SpyObj<FormBuilderService>;
  let submissionService: SubmissionServiceStub;

  const validAuthority = uuidv4();

  const vocabularyOptions = {
    closed: false,
    name: 'vocabulary',
  } as VocabularyOptions;

  const vocabulary = Object.assign(new Vocabulary(), {
    id: 'vocabulary',
    name: 'vocabulary',
    scrollable: true,
    hierarchical: false,
    preloadLevel: 0,
    multiValueOnGenerator: true,
    type: 'vocabulary',
  });

  const vocabularyEntry = Object.assign(new VocabularyEntry(), {
    authority: validAuthority,
    display: 'Original display',
    value: 'Original value',
    otherInformation: { note: 'some info' },
  });

  function createModel(value?: any): DsDynamicInputModel {
    return new DsDynamicInputModel({
      vocabularyOptions,
      disabled: false,
      id: 'vocabularyField',
      label: 'Vocabulary field',
      name: 'vocabularyField',
      placeholder: 'Vocabulary field',
      readOnly: false,
      required: false,
      repeatable: false,
      submissionId: '1234',
      value,
    } as any);
  }

  beforeEach(async () => {
    vocabularyService = new VocabularyServiceStub();
    submissionService = new SubmissionServiceStub();
    formBuilderService = jasmine.createSpyObj('FormBuilderService', ['updateModelValue']);

    await TestBed.configureTestingModule({
      imports: [TestDynamicVocabularyComponent],
      providers: [
        { provide: VocabularyService, useValue: vocabularyService },
        { provide: DynamicFormLayoutService, useValue: mockDynamicFormLayoutService },
        { provide: DynamicFormValidationService, useValue: mockDynamicFormValidationService },
        { provide: FormBuilderService, useValue: formBuilderService },
        { provide: NgbModal, useValue: {} },
        { provide: SubmissionService, useValue: submissionService },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TestDynamicVocabularyComponent);
    comp = fixture.componentInstance;
    comp.group = new UntypedFormGroup({
      vocabularyField: new UntypedFormControl(),
    });
    comp.model = createModel();
  });

  it('should create', () => {
    expect(comp).toBeTruthy();
  });

  describe('getInitValueFromModel', () => {
    it('should retrieve the entry by ID when the model value has a valid authority', (done) => {
      spyOn(vocabularyService, 'getVocabularyEntryByID').and.returnValue(of(vocabularyEntry));
      spyOn(vocabularyService, 'getVocabularyEntryByValue').and.callThrough();
      comp.model.value = new FormFieldMetadataValueObject('Edited value', null, null, validAuthority, 'Edited value', 2, 600);

      comp.getInitValueFromModel().subscribe((result: FormFieldMetadataValueObject) => {
        expect(vocabularyService.getVocabularyEntryByID).toHaveBeenCalledWith(validAuthority, vocabularyOptions);
        expect(vocabularyService.getVocabularyEntryByValue).not.toHaveBeenCalled();
        expect(result.value).toBe('Original value');
        expect(result.display).toBe('Original display');
        expect(result.authority).toBe(validAuthority);
        expect(result.place).toBe(2);
        expect(result.otherInformation).toEqual({ note: 'some info' });
        done();
      });
    });

    it('should retrieve the entry by value when the model value has no authority', (done) => {
      spyOn(vocabularyService, 'getVocabularyEntryByID').and.callThrough();
      spyOn(vocabularyService, 'getVocabularyEntryByValue').and.returnValue(of(vocabularyEntry));
      comp.model.value = new FormFieldMetadataValueObject('Original value');

      comp.getInitValueFromModel().subscribe((result: FormFieldMetadataValueObject) => {
        expect(vocabularyService.getVocabularyEntryByValue).toHaveBeenCalledWith('Original value', vocabularyOptions);
        expect(vocabularyService.getVocabularyEntryByID).not.toHaveBeenCalled();
        expect(result.display).toBe('Original display');
        done();
      });
    });

    it('should preserve the original confidence when requested', (done) => {
      spyOn(vocabularyService, 'getVocabularyEntryByID').and.returnValue(of(vocabularyEntry));
      comp.model.value = new FormFieldMetadataValueObject('value', null, null, validAuthority, 'value', 0, 300);

      comp.getInitValueFromModel(true).subscribe((result: FormFieldMetadataValueObject) => {
        expect(result.confidence).toBe(300);
        done();
      });
    });

    it('should return the model value when no entry is found', (done) => {
      spyOn(vocabularyService, 'getVocabularyEntryByID').and.returnValue(of(null));
      const modelValue = new FormFieldMetadataValueObject('value', null, null, validAuthority, 'value');
      comp.model.value = modelValue;

      comp.getInitValueFromModel().subscribe((result: FormFieldMetadataValueObject) => {
        expect(result).toBe(modelValue);
        done();
      });
    });

    it('should not query the vocabulary when the authority has to be generated', (done) => {
      spyOn(vocabularyService, 'getVocabularyEntryByID').and.callThrough();
      spyOn(vocabularyService, 'getVocabularyEntryByValue').and.callThrough();
      const authority = FormFieldMetadataValueObject.AUTHORITY_GENERATE + 'test';
      comp.model.value = new FormFieldMetadataValueObject('value', null, null, authority, 'value');

      comp.getInitValueFromModel().subscribe((result: FormFieldMetadataValueObject) => {
        expect(vocabularyService.getVocabularyEntryByID).not.toHaveBeenCalled();
        expect(vocabularyService.getVocabularyEntryByValue).not.toHaveBeenCalled();
        expect(result).toEqual(jasmine.any(FormFieldMetadataValueObject));
        done();
      });
    });

    it('should convert a VocabularyEntry model value into a FormFieldMetadataValueObject', (done) => {
      spyOn(vocabularyService, 'getVocabularyEntryByID').and.callThrough();
      comp.model.value = vocabularyEntry;

      comp.getInitValueFromModel().subscribe((result: FormFieldMetadataValueObject) => {
        expect(vocabularyService.getVocabularyEntryByID).not.toHaveBeenCalled();
        expect(result).toEqual(jasmine.any(FormFieldMetadataValueObject));
        expect(result.value).toBe('Original value');
        expect(result.display).toBe('Original display');
        expect(result.authority).toBe(validAuthority);
        expect(result.otherInformation).toEqual({ note: 'some info' });
        done();
      });
    });

    it('should wrap a plain model value into a FormFieldMetadataValueObject', (done) => {
      comp.model.value = 'plain value';

      comp.getInitValueFromModel().subscribe((result: FormFieldMetadataValueObject) => {
        expect(result).toEqual(jasmine.any(FormFieldMetadataValueObject));
        expect(result.value).toBe('plain value');
        done();
      });
    });
  });

  describe('hasAuthorityValue', () => {
    it('should return true when the model value has a valid authority', () => {
      comp.model.value = new FormFieldMetadataValueObject('value', null, null, validAuthority);
      expect(comp.hasAuthorityValue()).toBeTrue();
    });

    it('should return false when the model value has no authority', () => {
      comp.model.value = new FormFieldMetadataValueObject('value');
      expect(comp.hasAuthorityValue()).toBeFalse();
    });

    it('should return false when the model value is a plain string', () => {
      comp.model.value = 'value';
      expect(comp.hasAuthorityValue()).toBeFalse();
    });

    it('should return false when the model value is empty', () => {
      comp.model.value = null;
      expect(comp.hasAuthorityValue()).toBeFalse();
    });
  });

  describe('initVocabulary', () => {
    it('should retrieve the vocabulary and set multiValueOnGenerator', (done) => {
      spyOn(vocabularyService, 'findVocabularyById').and.returnValue(createSuccessfulRemoteDataObject$(vocabulary));

      comp.initVocabulary();

      comp.vocabulary$.subscribe((result: Vocabulary) => {
        expect(vocabularyService.findVocabularyById).toHaveBeenCalledWith('vocabulary');
        expect(result).toEqual(vocabulary);
        expect(comp.multiValueOnGenerator).toBeTrue();
        done();
      });
    });

    it('should not set the current value nor query vocabulary entries', () => {
      spyOn(vocabularyService, 'findVocabularyById').and.returnValue(createSuccessfulRemoteDataObject$(vocabulary));
      spyOn(vocabularyService, 'getVocabularyEntryByID').and.callThrough();
      spyOn(comp, 'setCurrentValue').and.callThrough();
      comp.model.value = new FormFieldMetadataValueObject('Edited value', null, null, validAuthority, 'Edited value');

      comp.initVocabulary();

      expect(comp.setCurrentValue).not.toHaveBeenCalled();
      expect(vocabularyService.getVocabularyEntryByID).not.toHaveBeenCalled();
    });
  });

  describe('event emitters', () => {
    it('should emit blur event', () => {
      spyOn(comp.blur, 'emit');
      const event = new Event('blur');
      comp.onBlur(event);
      expect(comp.blur.emit).toHaveBeenCalledWith(event);
    });

    it('should emit focus event', () => {
      spyOn(comp.focus, 'emit');
      const event = new Event('focus');
      comp.onFocus(event);
      expect(comp.focus.emit).toHaveBeenCalledWith(event);
    });
  });

  describe('dispatchUpdate', () => {
    it('should update the model value and emit change event', () => {
      spyOn(comp.change, 'emit');
      spyOn(comp, 'updateOtherInformation');
      const value = new FormFieldMetadataValueObject('new value');

      comp.dispatchUpdate(value);

      expect(comp.model.value).toBe(value);
      expect(comp.change.emit).toHaveBeenCalledWith(value);
      expect(comp.updateOtherInformation).toHaveBeenCalledWith(value);
    });
  });

  describe('updateAuthority', () => {
    it('should set the authority on the current value, emit change and dispatch a save', fakeAsync(() => {
      spyOn(comp.change, 'emit');
      comp.model.value = new FormFieldMetadataValueObject('value');

      comp.updateAuthority(validAuthority);

      const updated = comp.model.value as FormFieldMetadataValueObject;
      expect(updated.value).toBe('value');
      expect(updated.authority).toBe(validAuthority);
      expect(comp.change.emit).toHaveBeenCalledWith(updated);

      tick(100);
      expect(submissionService.dispatchSave).toHaveBeenCalledWith('1234');
    }));

    it('should keep the security level of a VocabularyEntry value', fakeAsync(() => {
      comp.model.value = Object.assign(new VocabularyEntry(), { value: 'value', securityLevel: 1 });

      comp.updateAuthority(validAuthority);

      expect((comp.model.value as FormFieldMetadataValueObject).securityLevel).toBe(1);
      tick(100);
    }));

    it('should use a plain string model value', fakeAsync(() => {
      comp.model.value = 'plain';

      comp.updateAuthority(validAuthority);

      expect((comp.model.value as FormFieldMetadataValueObject).value).toBe('plain');
      tick(100);
    }));
  });

  describe('updatePageInfo', () => {
    it('should build a new PageInfo object', () => {
      comp.callUpdatePageInfo(10, 2, 30, 3);

      expect(comp.pageInfo).toEqual(jasmine.any(PageInfo));
      expect(comp.pageInfo.elementsPerPage).toBe(10);
      expect(comp.pageInfo.currentPage).toBe(2);
      expect(comp.pageInfo.totalElements).toBe(30);
      expect(comp.pageInfo.totalPages).toBe(3);
    });
  });

  describe('updateOtherInformation', () => {
    it('should do nothing when value has no otherInformation', () => {
      spyOn(comp, 'onCustomEvent');
      comp.updateOtherInformation(new FormFieldMetadataValueObject('value'));
      expect(formBuilderService.updateModelValue).not.toHaveBeenCalled();
      expect(comp.onCustomEvent).not.toHaveBeenCalled();
    });

    it('should do nothing when value is a plain string', () => {
      comp.updateOtherInformation('value');
      expect(formBuilderService.updateModelValue).not.toHaveBeenCalled();
    });

    it('should update related fields for data- keys and emit an authorityEnrichment event', () => {
      const updatedModel: any = { id: 'dc_contributor_affiliation' };
      formBuilderService.updateModelValue.and.returnValue(updatedModel);
      spyOn(comp, 'onCustomEvent');
      const value = Object.assign(new VocabularyEntry(), {
        value: 'value',
        otherInformation: {
          'data-dc_contributor_affiliation': 'Affiliation::' + validAuthority,
          'note': 'not a data key',
        },
      });

      comp.updateOtherInformation(value);

      expect(formBuilderService.updateModelValue).toHaveBeenCalledTimes(1);
      const [fieldId, newValue] = formBuilderService.updateModelValue.calls.mostRecent().args;
      expect(fieldId).toBe('dc_contributor_affiliation');
      expect((newValue as FormFieldMetadataValueObject).value).toBe('Affiliation');
      expect((newValue as FormFieldMetadataValueObject).authority).toBe(validAuthority);
      expect(comp.onCustomEvent).toHaveBeenCalledWith({ updatedModels: [updatedModel] }, 'authorityEnrichment');
    });

    it('should not emit an event when no model has been updated', () => {
      formBuilderService.updateModelValue.and.returnValue(null);
      spyOn(comp, 'onCustomEvent');
      const value = Object.assign(new VocabularyEntry(), {
        value: 'value',
        otherInformation: { 'data-dc_contributor_affiliation': 'Affiliation' },
      });

      comp.updateOtherInformation(value);

      expect(formBuilderService.updateModelValue).toHaveBeenCalled();
      expect(comp.onCustomEvent).not.toHaveBeenCalled();
    });
  });

  describe('getOtherInformationValue', () => {
    it('should return null for empty values', () => {
      expect(comp.getOtherInformationValue('', 'data-key')).toBeNull();
      expect(comp.getOtherInformationValue(null, 'data-key')).toBeNull();
    });

    it('should return null for the alternative-names key', () => {
      expect(comp.getOtherInformationValue('name', 'alternative-names')).toBeNull();
    });

    it('should return a single value without authority', () => {
      const result = comp.getOtherInformationValue('Affiliation', 'data-key');
      expect(result.length).toBe(1);
      expect(result[0].value).toBe('Affiliation');
      expect(result[0].authority).toBeNull();
    });

    it('should return a single value with authority', () => {
      const result = comp.getOtherInformationValue('Affiliation::' + validAuthority, 'data-key');
      expect(result.length).toBe(1);
      expect(result[0].value).toBe('Affiliation');
      expect(result[0].authority).toBe(validAuthority);
    });

    it('should return an empty list for multiple values when no other info value is selected', () => {
      const result = comp.getOtherInformationValue('First::auth1|||Second::auth2', 'data-key');
      expect(result).toEqual([]);
    });

    it('should return all values when multiValueOnGenerator is enabled', () => {
      comp.multiValueOnGenerator = true;
      comp.setOtherInfo('First', null, []);

      const result = comp.getOtherInformationValue('First::auth1|||Second::auth2', 'data-key');

      expect(result.length).toBe(2);
      expect(result[0].value).toBe('First');
      expect(result[0].authority).toBe('auth1');
      expect(result[1].value).toBe('Second');
      expect(result[1].authority).toBe('auth2');
    });

    it('should return only the selected value when multiValueOnGenerator is disabled', () => {
      comp.multiValueOnGenerator = false;
      comp.setOtherInfo('Second', null, ['First::auth1', 'Second::auth2']);
      const value = 'First::auth1|||Second::auth2';

      const result = comp.getOtherInformationValue(value, 'data-key');

      expect(result.length).toBe(1);
      expect(result[0].value).toBe('Second');
      expect(result[0].authority).toBe('auth2');
      expect(result[0].otherInformation).toEqual({ 'data-key': value });
    });

    it('should use the alternative name when otherName is set', () => {
      comp.multiValueOnGenerator = false;
      comp.setOtherInfo('Second', 'Alternative', ['First::auth1', 'Second::auth2']);

      const result = comp.getOtherInformationValue('First::auth1|||Second::auth2', 'data-key');

      expect(result.length).toBe(1);
      expect(result[0].value).toBe('First');
      expect(result[0].authority).toBe('auth2');
    });
  });
});
