import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { SEARCH_CONFIG_SERVICE } from '../../../../../../../../../app/my-dspace-page/my-dspace-configuration.service';
import { DsDynamicLookupRelationSearchTabComponent as BaseComponent } from '../../../../../../../../../app/shared/form/builder/ds-dynamic-form-ui/relation-lookup-modal/search-tab/dynamic-lookup-relation-search-tab.component';
import { SearchConfigurationService } from '../../../../../../../../../app/shared/search/search-configuration.service';
import { ThemedSearchComponent } from '../../../../../../../../../app/shared/search/themed-search.component';
import { VarDirective } from '../../../../../../../../../app/shared/utils/var.directive';

@Component({
  selector: 'ds-themed-dynamic-lookup-relation-search-tab',
  // styleUrls: ['./dynamic-lookup-relation-search-tab.component.scss'],
  styleUrls: ['../../../../../../../../../app/shared/form/builder/ds-dynamic-form-ui/relation-lookup-modal/search-tab/dynamic-lookup-relation-search-tab.component.scss'],
  // templateUrl: './dynamic-lookup-relation-search-tab.component.html',
  templateUrl: '../../../../../../../../../app/shared/form/builder/ds-dynamic-form-ui/relation-lookup-modal/search-tab/dynamic-lookup-relation-search-tab.component.html',
  providers: [
    {
      provide: SEARCH_CONFIG_SERVICE,
      useClass: SearchConfigurationService,
    },
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    NgbDropdownModule,
    ThemedSearchComponent,
    TranslatePipe,
    VarDirective,
  ],
})
export class DsDynamicLookupRelationSearchTabComponent extends BaseComponent {
}
