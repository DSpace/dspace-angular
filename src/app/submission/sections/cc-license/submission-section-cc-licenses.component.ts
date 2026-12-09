import {
  AsyncPipe,
  NgTemplateOutlet,
} from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  Inject,
  OnChanges,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfigurationDataService } from '@dspace/core/data/configuration-data.service';
import { FindListOptions } from '@dspace/core/data/find-list-options.model';
import { JsonPatchOperationPathCombiner } from '@dspace/core/json-patch/builder/json-patch-operation-path-combiner';
import { JsonPatchOperationsBuilder } from '@dspace/core/json-patch/builder/json-patch-operations-builder';
import {
  getFirstCompletedRemoteData,
  getFirstSucceededRemoteDataPayload,
  getRemoteDataPayload,
} from '@dspace/core/shared/operators';
import {
  Field,
  Option,
  SubmissionCcLicence,
} from '@dspace/core/submission/models/submission-cc-license.model';
import { WorkspaceitemSectionCcLicenseObject } from '@dspace/core/submission/models/workspaceitem-section-cc-license.model';
import { SectionsType } from '@dspace/core/submission/sections-type';
import { SubmissionCcLicenseDataService } from '@dspace/core/submission/submission-cc-license-data.service';
import { SubmissionCcLicenseUrlDataService } from '@dspace/core/submission/submission-cc-license-url-data.service';
import {
  hasNoValue,
  hasValue,
  isNotEmpty,
} from '@dspace/shared/utils/empty.util';
import {
  NgbDropdownModule,
  NgbModal,
  NgbModalRef,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { InfiniteScrollModule } from 'ngx-infinite-scroll';
import {
  BehaviorSubject,
  Observable,
  of,
  Subscription,
} from 'rxjs';
import {
  distinctUntilChanged,
  filter,
  map,
  take,
  tap,
} from 'rxjs/operators';

import { DsSelectComponent } from '../../../shared/ds-select/ds-select.component';
import { ThemedLoadingComponent } from '../../../shared/loading/themed-loading.component';
import { VarDirective } from '../../../shared/utils/var.directive';
import { SectionModelComponent } from '../models/section.model';
import { SectionDataObject } from '../models/section-data.model';
import { SectionsService } from '../sections.service';
import { renderSectionFor } from '../sections-decorator';

/**
 * This component represents the submission section to select the Creative Commons license.
 */
@Component({
  selector: 'ds-submission-section-cc-licenses',
  templateUrl: './submission-section-cc-licenses.component.html',
  styleUrls: ['./submission-section-cc-licenses.component.scss'],
  imports: [
    AsyncPipe,
    DsSelectComponent,
    FormsModule,
    InfiniteScrollModule,
    NgbDropdownModule,
    NgTemplateOutlet,
    ThemedLoadingComponent,
    TranslateModule,
    VarDirective,
  ],
})
@renderSectionFor(SectionsType.CcLicense)
export class SubmissionSectionCcLicensesComponent extends SectionModelComponent implements OnChanges, OnInit {

  /**
   * The form id
   * @type {string}
   */
  public formId: string;

  /**
   * A boolean representing if this section is loading
   * @type {boolean}
   */
  public isLoading = true;

  /**
   * The [JsonPatchOperationPathCombiner] object
   * @type {JsonPatchOperationPathCombiner}
   */
  protected pathCombiner: JsonPatchOperationPathCombiner;

  /**
   * The list of Subscriptions this component subscribes to.
   */
  private subscriptions: Subscription[] = [];

  /**
   * Cache of the available Creative Commons licenses.
   */
  submissionCcLicenses: SubmissionCcLicence[] = [];

  /**
   * ID of the license picker: a license with a single field listing all licenses that can be selected directly.
   */
  readonly pickerLicenseId = 'picker';

  /**
   * Whether the user asked for help choosing a license, i.e. to answer questions instead of using the license picker.
   */
  helpMeChoose = false;

  /**
   * Reference to NgbModal
   */
  protected modalRef: NgbModalRef;

  /**
   * Default jurisdiction configured
   */
  defaultJurisdiction: string;

  /**
   * The currently selected cc licence
   */
  selectedCcLicense: SubmissionCcLicence = new SubmissionCcLicence();

  /**
   * Options for paginated data loading
   */
  ccLicenceOptions: FindListOptions = {
    elementsPerPage: 20,
    currentPage: 1,
  };
  /**
   * Check to stop paginated search
   *
   * @private
   */
  private _isLastPage: boolean;

  /**
   * The Creative Commons link saved in the workspace item.
   */
  get storedCcLicenseLink(): string {
    return this.data.uri;
  }

  /**
   * The accepted state for the selected Creative Commons license.
   */
  get accepted(): boolean {
    if (this.data.accepted === undefined) {
      return !!this.data.uri;
    }
    return this.data.accepted;
  }

  ccLicenseLink$: Observable<string>;

  /**
   * Is the section required
   */
  public required$ = new BehaviorSubject<boolean>(false);

  constructor(
    protected modalService: NgbModal,
    protected sectionService: SectionsService,
    protected submissionCcLicensesDataService: SubmissionCcLicenseDataService,
    protected submissionCcLicenseUrlDataService: SubmissionCcLicenseUrlDataService,
    protected operationsBuilder: JsonPatchOperationsBuilder,
    protected configService: ConfigurationDataService,
    protected ref: ChangeDetectorRef,
    @Inject('collectionIdProvider') public injectedCollectionId: string,
    @Inject('sectionDataProvider') public injectedSectionData: SectionDataObject,
    @Inject('submissionIdProvider') public injectedSubmissionId: string,
  ) {
    super(
      injectedCollectionId,
      injectedSectionData,
      injectedSubmissionId,
    );
  }

  ngOnInit(): void {
    super.ngOnInit();
    if (hasNoValue(this.ccLicenseLink$)) {
      this.ccLicenseLink$ = this.getCcLicenseLink$();
    }
    this.required$.next(this.sectionData.mandatory);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (hasValue(changes.sectionData) || hasValue(changes.submissionCcLicenses)) {
      this.ccLicenseLink$ = this.getCcLicenseLink$();
    }
  }

  /**
   * The data of this section.
   */
  get data(): WorkspaceitemSectionCcLicenseObject {
    return this.sectionData.data as WorkspaceitemSectionCcLicenseObject;
  }

  /**
   * Select a given Creative Commons license.
   * @param ccLicense the Creative Commons license to select.
   */
  selectCcLicense(ccLicense: SubmissionCcLicence) {
    if (this.selectedCcLicense.id === ccLicense.id) {
      return;
    }
    this.selectedCcLicense = ccLicense;
    // A single update, as separate updates would each be compared against stale section data
    this.updateSectionData({
      ccLicense: {
        id: ccLicense.id,
        fields: {},
      },
      uri: undefined,
      accepted: false,
    });
    this.updateSectionStatus();
    this.ccLicenseLink$ = this.getCcLicenseLink$();
  }

  /**
   * The license picker, when provided by the REST API.
   */
  get pickerLicense(): SubmissionCcLicence {
    return this.submissionCcLicenses.find((ccLicense) => ccLicense.id === this.pickerLicenseId);
  }

  /**
   * The licenses to choose from when the user asked for help choosing (all licenses except the picker).
   */
  get helpMeChooseLicenses(): SubmissionCcLicence[] {
    return this.submissionCcLicenses.filter((ccLicense) => ccLicense.id !== this.pickerLicenseId);
  }

  /**
   * Whether to show the license picker: when it is available and the user didn't ask for help choosing.
   */
  get showPicker(): boolean {
    return hasValue(this.pickerLicense) && !this.helpMeChoose;
  }

  /**
   * Switch between the license picker and the questions that help choosing a license.
   * Asking for help starts with the questions of the default license type (see {@link selectDefaultLicense}).
   * Going back to the picker keeps the current selection, so a valid license isn't lost.
   * @param helpMeChoose  whether to show the questions that help choosing a license.
   */
  setHelpMeChoose(helpMeChoose: boolean) {
    this.helpMeChoose = helpMeChoose;
    if (helpMeChoose && (!hasValue(this.data.ccLicense) || this.data.ccLicense.id === this.pickerLicenseId)) {
      this.selectDefaultLicense();
    }
  }

  /**
   * Select the default license type, so the user can start answering its questions right away instead of first
   * having to choose between license types. The REST API returns the newest Creative Commons version first, so the
   * first license other than the picker is used. The user can still choose another license type afterwards.
   */
  selectDefaultLicense() {
    const defaultLicense = this.helpMeChooseLicenses[0];
    if (hasValue(defaultLicense)) {
      this.selectCcLicense(defaultLicense);
    }
  }

  /**
   * Get the selected Creative Commons license.
   */
  getSelectedCcLicense(): SubmissionCcLicence {
    if (!this.submissionCcLicenses || !this.data.ccLicense) {
      return null;
    }
    return this.submissionCcLicenses.filter((ccLicense) => ccLicense.id === this.data.ccLicense.id)[0];
  }

  /**
   * Select an option for a given license field.
   * @param ccLicense   the related Creative Commons license.
   * @param field       the field for which to select an option.
   * @param option      the option to select.
   */
  selectOption(ccLicense: SubmissionCcLicence, field: Field, option: Option) {
    if (this.isSelectedOption(ccLicense, field, option)) {
      return;
    }
    // Options of another license (e.g. the picker after answering questions) don't apply to this license
    const fields = this.data.ccLicense?.id === ccLicense.id ? this.data.ccLicense.fields : {};
    this.selectedCcLicense = ccLicense;
    this.updateSectionData({
      ccLicense: {
        id: ccLicense.id,
        fields: Object.assign({}, fields, {
          [field.id]: option,
        }),
      },
      accepted: false,
    });
    this.ccLicenseLink$ = this.getCcLicenseLink$();
  }

  /**
   * Get the selected option for a given license field.
   * @param ccLicense   the related Creative Commons license.
   * @param field       the field for which to get the selected option value.
   */
  getSelectedOption(ccLicense: SubmissionCcLicence, field: Field): Option {
    if (field.id === 'jurisdiction' && this.defaultJurisdiction !== undefined && this.defaultJurisdiction !== 'none') {
      return field.enums.find(option => option.id === this.defaultJurisdiction);
    }
    if (this.data.ccLicense?.id !== ccLicense.id) {
      return undefined;
    }
    return this.data.ccLicense.fields[field.id];
  }

  /**
   * Whether a given option is selected for a given Creative Commons license field.
   * @param ccLicense   the related Creative Commons license.
   * @param field       the field for which to check whether the option is selected.
   * @param option      the option for which to check whether it is selected.
   */
  isSelectedOption(ccLicense: SubmissionCcLicence, field: Field, option: Option): boolean {
    return this.getSelectedOption(ccLicense, field) && this.getSelectedOption(ccLicense, field).id === option.id;
  }

  /**
   * Get the link to the Creative Commons license corresponding with the selected options.
   */
  getCcLicenseLink$(): Observable<string> {
    if (!this.getSelectedCcLicense() || this.getSelectedCcLicense().fields.some(
      (field) => !this.getSelectedOption(this.getSelectedCcLicense(), field))) {
      // Fall back to the stored link when the selection could not be (fully) restored from it
      return this.storedCcLicenseLink ? of(this.storedCcLicenseLink) : undefined;
    }
    const selectedCcLicense = this.getSelectedCcLicense();
    return this.submissionCcLicenseUrlDataService.getCcLicenseLink(
      selectedCcLicense,
      new Map(selectedCcLicense.fields.map(
        (field) => [field, this.getSelectedOption(selectedCcLicense, field)],
      )),
    );
  }

  /**
   * Open a given info modal.
   * @param content   the modal content.
   */
  openInfoModal(content) {
    this.modalRef = this.modalService.open(content);
  }

  /**
   * Close the info modal.
   */
  closeInfoModal() {
    this.modalRef.close();
  }

  /**
   * Get section status
   *
   * @return Observable<boolean>
   *     the section status
   */
  getSectionStatus(): Observable<boolean> {
    return this.required$.pipe(
      map((required) => !required || this.accepted),
      distinctUntilChanged(),
    );
  }

  /**
   * Unsubscribe from all subscriptions
   */
  onSectionDestroy(): void {
    this.subscriptions.forEach((subscription) => subscription.unsubscribe());
  }

  /**
   * Initialize the section.
   */
  onSectionInit(): void {
    this.pathCombiner = new JsonPatchOperationPathCombiner('sections', this.sectionData.id);
    this.subscriptions.push(
      this.sectionService.getSectionState(this.submissionId, this.sectionData.id, SectionsType.CcLicense).pipe(
        filter((sectionState) => {
          return isNotEmpty(sectionState) && (isNotEmpty(sectionState.data) || isNotEmpty(sectionState.errorsToShow));
        }),
        distinctUntilChanged(),
        map((sectionState) => sectionState.data as WorkspaceitemSectionCcLicenseObject),
      ).subscribe((data) => {
        // The REST API never returns the accepted state, so only changes made in this section (which always
        // set it) should queue a patch. Otherwise a save response would queue a remove of an already removed uri.
        if (hasValue(data.accepted) && this.data.accepted !== data.accepted) {
          const path = this.pathCombiner.getPath('uri');
          if (data.accepted) {
            this.getCcLicenseLink$().pipe(
              take(1),
            ).subscribe((link) => {
              this.operationsBuilder.add(path, link.toString(), false, true);
            });
          } else if (this.data.uri) {
            this.operationsBuilder.remove(path);
          }
        }
        const previousCcLicense = this.data?.ccLicense;
        this.sectionData.data = {
          ...data,
          // The REST API only returns the stored uri, so keep the (restored) selection when it is missing
          ccLicense: data.ccLicense ?? previousCcLicense,
        };
        // The selection is updated asynchronously, so recompute the link once it has landed in the store
        if (JSON.stringify(previousCcLicense) !== JSON.stringify(this.data.ccLicense)) {
          this.ccLicenseLink$ = this.getCcLicenseLink$();
          this.ref.detectChanges();
        }
      }),
      this.configService.findByPropertyName('cc.license.jurisdiction').pipe(
        getFirstCompletedRemoteData(),
        getRemoteDataPayload(),
      ).subscribe((remoteData) => {
        if (remoteData === undefined || remoteData.values.length === 0) {
          // No value configured, use blank value (International jurisdiction)
          this.defaultJurisdiction = '';
        } else {
          this.defaultJurisdiction = remoteData.values[0];
        }
      }),
    );
    this.loadCcLicences();
  }

  /**
   * Set the accepted state for the Creative Commons license.
   * @param accepted  the accepted state for the cc license.
   */
  setAccepted(accepted: boolean) {
    this.updateSectionData({
      accepted,
    });
    this.updateSectionStatus();
  }

  /**
   * Update the section data for this section.
   */
  updateSectionData(data: WorkspaceitemSectionCcLicenseObject) {
    this.sectionService.updateSectionData(this.submissionId, this.sectionData.id, Object.assign({}, this.data, data));
  }

  onScroll(event) {
    if (event.target.scrollTop + event.target.clientHeight >= event.target.scrollHeight) {
      if (!this.isLoading && !this._isLastPage) {
        this.ccLicenceOptions.currentPage++;
        this.loadCcLicences();
      }
    }
  }

  loadCcLicences() {
    this.isLoading = true;

    this.subscriptions.push(
      this.submissionCcLicensesDataService.findAll(this.ccLicenceOptions).pipe(
        getFirstSucceededRemoteDataPayload(),
        tap((response) => this._isLastPage = response.pageInfo.currentPage === response.pageInfo.totalPages),
        map((list) => list.page),
      ).subscribe(
        (licenses) => {
          this.submissionCcLicenses = [...this.submissionCcLicenses, ...licenses];
          this.isLoading = false;
          // A license selected by answering questions can only be shown with those questions
          if (hasValue(this.data?.ccLicense) && this.data.ccLicense.id !== this.pickerLicenseId) {
            this.helpMeChoose = true;
          }
          // Without a picker, start with the questions of the default license type, unless a license was stored
          if (!this.showPicker && !hasValue(this.data?.ccLicense) && !this.storedCcLicenseLink) {
            this.selectDefaultLicense();
          }
          this.restoreSelectionFromStoredUri();
          this.ref.detectChanges();
        },
      ),
    );
  }

  /**
   * Rebuild the license selection (license + field answers) from the stored license uri.
   * The REST API only returns the uri of a saved license, so without this the previously chosen
   * license and options can't be shown or changed after the submission has been saved and reopened.
   * Does not touch the uri or accepted state, as the stored license remains valid.
   */
  private restoreSelectionFromStoredUri(): void {
    if (hasValue(this.data?.ccLicense) || !this.storedCcLicenseLink) {
      return;
    }
    const parsed = this.parseCcLicenseUri(this.storedCcLicenseLink);
    if (!parsed) {
      return;
    }
    const pickerField = this.pickerLicense?.fields?.[0];
    const pickerOption = pickerField?.enums?.find((option) => option.id === parsed.pickerOptionId);
    if (pickerOption) {
      this.selectedCcLicense = this.pickerLicense;
      this.updateSectionData({
        ccLicense: {
          id: this.pickerLicenseId,
          fields: { [pickerField.id]: pickerOption },
        },
      });
      return;
    }

    const license = this.helpMeChooseLicenses.find((ccLicense) => parsed.matches(ccLicense.name ?? ''));
    if (!license) {
      // The license might be on a page that hasn't been loaded yet
      return;
    }

    const fields: { [fieldId: string]: Option } = {};
    (license.fields ?? []).forEach((field) => {
      let optionId: string;
      switch (field.id) {
        case 'commercial':
          optionId = parsed.unit.includes('nc') ? 'n' : 'y';
          break;
        case 'derivatives':
          optionId = parsed.unit.includes('nd') ? 'n' : parsed.unit.includes('sa') ? 'sa' : 'y';
          break;
        case 'jurisdiction':
          optionId = parsed.jurisdiction ?? '';
          break;
        case 'sampling':
          // e.g. 'nc-sampling+' -> 'ncsamplingplus'
          optionId = parsed.unit.replace('-', '').replace('+', 'plus');
          break;
      }
      const option = field.enums?.find((o) => o.id === optionId);
      if (option) {
        fields[field.id] = option;
      }
    });

    // The license can only be shown with its questions
    this.helpMeChoose = true;
    this.selectedCcLicense = license;
    this.updateSectionData({
      ccLicense: {
        id: license.id,
        fields,
      },
    });
  }

  /**
   * Parse a creativecommons.org license uri into its unit (e.g. 'by-nc-nd', 'sampling+', 'zero'), version and
   * optional jurisdiction, together with a matcher for the name of the corresponding license.
   * Returns null for uris that don't match a known Creative Commons pattern.
   * @param uri the stored license uri
   */
  private parseCcLicenseUri(uri: string): {
    unit: string, jurisdiction?: string, pickerOptionId: string, matches: (name: string) => boolean
  } {
    const standard = /creativecommons\.org\/licenses\/([a-z+-]+)\/(\d+\.\d+)(?:\/([a-z_-]+))?/i.exec(uri);
    if (standard) {
      const unit = standard[1].toLowerCase();
      const version = standard[2];
      const jurisdiction = standard[3]?.toLowerCase();
      return {
        unit,
        jurisdiction,
        pickerOptionId: this.getPickerOptionId(unit, version, jurisdiction),
        matches: (name) => name.includes(`(${version})`),
      };
    }
    const publicDomain = /creativecommons\.org\/publicdomain\/(zero|mark|certification)\/(\d+\.\d+)(?:\/([a-z_-]+))?/i.exec(uri);
    if (publicDomain) {
      const unit = publicDomain[1].toLowerCase();
      const namePart = { zero: 'cc0', mark: 'mark', certification: 'certification' }[unit];
      return {
        unit,
        pickerOptionId: this.getPickerOptionId(unit, publicDomain[2], publicDomain[3]?.toLowerCase()),
        matches: (name) => name.toLowerCase().includes(namePart),
      };
    }
    return null;
  }

  /**
   * The ID of a license picker option, as provided by the REST API: unit-version[-jurisdiction], e.g. 'by-nc-4.0'.
   */
  private getPickerOptionId(unit: string, version: string, jurisdiction?: string): string {
    return `${unit}-${version}${jurisdiction ? `-${jurisdiction}` : ''}`;
  }
}
