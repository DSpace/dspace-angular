
import { AsyncPipe } from '@angular/common';
import {
  Component,
  Input,
} from '@angular/core';

import { DynamicLayoutTab } from '../../core/layout/models/tab.model';
import { Item } from '../../core/shared/item.model';
import { DsoEditMenuComponent } from '../../shared/dso-page/dso-edit-menu/dso-edit-menu.component';
import { ThemedResultsBackButtonComponent } from '../../shared/results-back-button/themed-results-back-button.component';
import { DynamicLayoutMatrixComponent } from '../dynamic-layout-matrix/dynamic-layout-matrix.component';
import { DynamicLayoutBackButtonDirective } from '../models/dynamic-layout-back-button.directive';

/**
 * Component that renders leading tabs (summary/overview panels displayed above the main tabbed content).
 * Delegates box rendering to {@link DynamicLayoutMatrixComponent} and optionally shows the edit menu.
 */
@Component({
  selector: 'ds-dynamic-layout-leading',
  templateUrl: './dynamic-layout-leading.component.html',
  styleUrls: ['./dynamic-layout-leading.component.scss'],
  imports: [
    AsyncPipe,
    DsoEditMenuComponent,
    DynamicLayoutMatrixComponent,
    ThemedResultsBackButtonComponent,
  ],
})
export class DynamicLayoutLeadingComponent extends DynamicLayoutBackButtonDirective {

  /**
   * Tabs to render
   */
  @Input() tab: DynamicLayoutTab;

  /**
   * The related item
   */
  @Input() item: Item;

  /**
   * A boolean representing if to show context menu or not
   */
  @Input() showContextMenu: boolean;
}
