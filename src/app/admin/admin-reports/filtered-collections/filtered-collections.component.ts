import { KeyValuePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
} from '@angular/forms';
import {
  APP_CONFIG,
  AppConfig,
} from '@dspace/config/app-config.interface';
import { RestRequestMethod } from '@dspace/config/rest-request-method';
import { DspaceRestService } from '@dspace/core/dspace-rest/dspace-rest.service';
import { RawRestResponse } from '@dspace/core/dspace-rest/raw-rest-response.model';
import {
  NgbAccordion,
  NgbAccordionModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';

import { FiltersComponent } from '../filters-section/filters-section.component';
import { FilteredCollections } from './filtered-collections.model';

/**
 * Component representing the Filtered Collections content report
 */
@Component({
  selector: 'ds-report-filtered-collections',
  templateUrl: './filtered-collections.component.html',
  styleUrls: ['./filtered-collections.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    FiltersComponent,
    KeyValuePipe,
    NgbAccordionModule,
    TranslatePipe,
  ],
})
export class FilteredCollectionsComponent implements OnInit {

  queryForm: FormGroup;
  results: FilteredCollections = new FilteredCollections();
  @ViewChild('acc') accordionComponent: NgbAccordion;

  constructor(
    @Inject(APP_CONFIG) protected appConfig: AppConfig,
    private formBuilder: FormBuilder,
    private restService: DspaceRestService) {}

  ngOnInit() {
    this.queryForm = this.formBuilder.group({
      filters: FiltersComponent.formGroup(this.formBuilder),
    });
  }

  filtersFormGroup(): FormGroup {
    return this.queryForm.get('filters') as FormGroup;
  }

  getGroup(filterId: string): string {
    return FiltersComponent.getGroup(filterId).id;
  }

  submit() {
    this
      .getFilteredCollections()
      .subscribe(
        response => {
          this.results.deserialize(response.payload);
          this.accordionComponent.collapse('filters');
          this.accordionComponent.expand('collections');
        },
      );
  }

  getFilteredCollections(): Observable<RawRestResponse> {
    let params = this.toQueryString();
    if (params.length > 0) {
      params = `?${params}`;
    }
    const scheme = this.appConfig.rest.ssl ? 'https' : 'http';
    const urlRestApp = `${scheme}://${this.appConfig.rest.host}:${this.appConfig.rest.port}${this.appConfig.rest.nameSpace}`;
    return this.restService.request(RestRequestMethod.GET, `${urlRestApp}/api/contentreport/filteredcollections${params}`);
  }

  private toQueryString(): string {
    const params = FiltersComponent.toQueryString(this.queryForm.value.filters);
    return params;
  }

}
