import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  Router,
  RouterModule,
} from '@angular/router';
import { PAGE_NOT_FOUND_PATH } from '@dspace/core/router/core-routing-paths';
import { RouterStub } from '@dspace/core/testing/router.stub';
import { provideTranslateService } from '@ngx-translate/core';

import { DynamicComponentLoaderDirective } from '../../../shared/abstract-component-loader/dynamic-component-loader.directive';
import { getMockThemeService } from '../../../shared/theme-support/test/theme-service.mock';
import { ThemeService } from '../../../shared/theme-support/theme.service';
import { AdvancedWorkflowActionType } from '../advanced-workflow-action-type';
import { AdvancedWorkflowActionsLoaderComponent } from './advanced-workflow-actions-loader.component';

const ADVANCED_WORKFLOW_ACTION_TEST = 'testaction' as AdvancedWorkflowActionType;

describe('AdvancedWorkflowActionsLoaderComponent', () => {
  let component: AdvancedWorkflowActionsLoaderComponent;
  let fixture: ComponentFixture<AdvancedWorkflowActionsLoaderComponent>;

  let router: RouterStub;
  let themeService: ThemeService;

  beforeEach(async () => {
    router = new RouterStub();
    themeService = getMockThemeService();

    void TestBed.configureTestingModule({
      imports: [
        RouterModule.forRoot([]),
        DynamicComponentLoaderDirective,
        AdvancedWorkflowActionsLoaderComponent,
        AdvancedWorkflowActionTestComponent,
      ],
      providers: [
        { provide: Router, useValue: router },
        { provide: ThemeService, useValue: themeService },
        provideTranslateService(),
      ],
    }).overrideComponent(AdvancedWorkflowActionsLoaderComponent, {
      set: {
        changeDetection: ChangeDetectionStrategy.Default,
      },
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AdvancedWorkflowActionsLoaderComponent);
    component = fixture.componentInstance;
    component.type = ADVANCED_WORKFLOW_ACTION_TEST;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.debugElement.nativeElement.remove();
  });

  describe('When the component is rendered', () => {
    it('should display the AdvancedWorkflowActionTestComponent when the type has been defined in a rendersAdvancedWorkflowTaskOption', async () => {
      spyOn(component, 'getComponent').and.returnValue(Promise.resolve(AdvancedWorkflowActionTestComponent));
      router.navigate.calls.reset();

      component.ngOnInit();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.getComponent).toHaveBeenCalled();
      expect(fixture.debugElement.query(By.css('#AdvancedWorkflowActionsLoaderComponent'))).not.toBeNull();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should redirect to page not found when the type has not been defined in a rendersAdvancedWorkflowTaskOption', () => {
      spyOn(component, 'getComponent').and.returnValue(undefined);
      component.type = 'nonexistingaction' as any;

      component.ngOnInit();
      fixture.detectChanges();

      expect(component.getComponent).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith([PAGE_NOT_FOUND_PATH]);
    });
  });
});

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: '',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<span id="AdvancedWorkflowActionsLoaderComponent"></span>',
})
// @rendersAdvancedWorkflowTaskOption(ADVANCED_WORKFLOW_ACTION_TEST)
class AdvancedWorkflowActionTestComponent {
}
