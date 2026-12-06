import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnInit,
} from '@angular/core';
import { Router } from '@angular/router';
import { PAGE_NOT_FOUND_PATH } from '@dspace/core/router/core-routing-paths';
import { GenericConstructor } from '@dspace/core/shared/generic-constructor';
import { hasValue } from '@dspace/shared/utils/empty.util';

import { AbstractComponentLoaderComponent } from '../../../shared/abstract-component-loader/abstract-component-loader.component';
import { DynamicComponentLoaderDirective } from '../../../shared/abstract-component-loader/dynamic-component-loader.directive';
import { getAdvancedComponentByWorkflowTaskOption } from '../../../shared/mydspace-actions/claimed-task/switcher/claimed-task-actions-decorator';
import { ThemeService } from '../../../shared/theme-support/theme.service';
import { AdvancedWorkflowActionType } from '../advanced-workflow-action-type';

/**
 * Component for loading a {@link AdvancedWorkflowActionComponent} depending on the "{@link type}" input
 */
@Component({
  selector: 'ds-advanced-workflow-actions-loader',
  templateUrl: '../../../shared/abstract-component-loader/abstract-component-loader.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DynamicComponentLoaderDirective,
  ],
})
export class AdvancedWorkflowActionsLoaderComponent extends AbstractComponentLoaderComponent<Component> implements OnInit {

  /**
   * The name of the type to render
   * Passed on to the decorator to fetch the relevant component for this option
   */
  @Input() type: AdvancedWorkflowActionType;

  protected inputNames: (keyof this & string)[] = [
    ...this.inputNames,
    'type',
  ];

  constructor(
    protected themeService: ThemeService,
    private router: Router,
  ) {
    super(themeService);
  }

  ngOnInit(): void {
    if (hasValue(this.getComponent())) {
      super.ngOnInit();
    } else {
      void this.router.navigate([PAGE_NOT_FOUND_PATH]);
    }
  }

  public getComponent(): Promise<GenericConstructor<Component>> {
    return getAdvancedComponentByWorkflowTaskOption(this.type, this.themeService.getThemeName());
  }

}
