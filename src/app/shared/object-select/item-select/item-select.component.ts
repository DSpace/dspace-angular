import {
  AsyncPipe,
  NgClass,
} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PaginatedList } from '@dspace/core/data/paginated-list.model';
import { getItemPageRoute } from '@dspace/core/router/utils/dso-route.utils';
import { Item } from '@dspace/core/shared/item.model';
import { getAllSucceededRemoteDataPayload } from '@dspace/core/shared/operators';
import {
  hasValueOperator,
  isNotEmpty,
} from '@dspace/shared/utils/empty.util';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { BtnDisabledDirective } from '../../btn-disabled.directive';
import { ErrorComponent } from '../../error/error.component';
import { ThemedLoadingComponent } from '../../loading/themed-loading.component';
import { MetadataDirective } from '../../metadata.directive';
import { PaginationComponent } from '../../pagination/pagination.component';
import { VarDirective } from '../../utils/var.directive';
import { DSpaceObjectSelect } from '../object-select.model';
import { ObjectSelectComponent } from '../object-select/object-select.component';

@Component({
  selector: 'ds-item-select',
  templateUrl: './item-select.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    BtnDisabledDirective,
    ErrorComponent,
    FormsModule,
    MetadataDirective,
    NgClass,
    PaginationComponent,
    RouterLink,
    ThemedLoadingComponent,
    TranslatePipe,
    VarDirective,
  ],
})

/**
 * A component used to select items from a specific list and returning the UUIDs of the selected items
 */
export class ItemSelectComponent extends ObjectSelectComponent<Item> implements OnInit {

  /**
   * Whether or not to hide the collection column
   */
  @Input()
  hideCollection = false;

  /**
   * Collection of all the data that is used to display the {@link Item} in the HTML.
   * By collecting this data here it doesn't need to be recalculated on every change detection.
   */
  selectItems$: Observable<DSpaceObjectSelect<Item>[]>;

  ngOnInit(): void {
    super.ngOnInit();
    if (!isNotEmpty(this.confirmButton)) {
      this.confirmButton = 'item.select.confirm';
    }
    this.selectItems$ = this.dsoRD$.pipe(
      hasValueOperator(),
      getAllSucceededRemoteDataPayload(),
      map((items: PaginatedList<Item>) => items.page.map((item: Item) => Object.assign(new DSpaceObjectSelect<Item>(), {
        dso: item,
        canSelect$: this.canSelect(item),
        selected$: this.getSelected(item.id),
        route: getItemPageRoute(item),
      } as DSpaceObjectSelect<Item>))),
    );
  }

}
