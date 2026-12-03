import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
  OnInit,
} from '@angular/core';
import { GenericConstructor } from '@dspace/core/shared/generic-constructor';
import { AppliedFilter } from '@dspace/core/shared/search/models/applied-filter.model';

import { AbstractComponentLoaderComponent } from '../../../abstract-component-loader/abstract-component-loader.component';
import { DynamicComponentLoaderDirective } from '../../../abstract-component-loader/dynamic-component-loader.directive';
import { getSearchLabelByOperator } from './search-label-loader.decorator';

@Component({
  selector: 'ds-search-label-loader',
  templateUrl: '../../../abstract-component-loader/abstract-component-loader.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DynamicComponentLoaderDirective,
  ],
})
export class SearchLabelLoaderComponent extends AbstractComponentLoaderComponent<Component> implements OnInit, OnChanges {

  @Input() inPlaceSearch: boolean;

  @Input() appliedFilter: AppliedFilter;

  protected inputNamesDependentForComponent: (keyof this & string)[] = [
    'appliedFilter',
  ];

  protected inputNames: (keyof this & string)[] = [
    'inPlaceSearch',
    'appliedFilter',
  ];

  public getComponent(): Promise<GenericConstructor<Component>> {
    return getSearchLabelByOperator(this.appliedFilter.operator, this.themeService.getThemeName());
  }

}
