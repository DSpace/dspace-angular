/* eslint-disable max-classes-per-file */
import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { BrowseByDataType } from '@dspace/core/browse/browse-by-data-type';
import { BrowseDefinition } from '@dspace/core/shared/browse-definition.model';
import { GenericConstructor } from '@dspace/core/shared/generic-constructor';
import { ActivatedRouteStub } from '@dspace/core/testing/active-router.stub';

import { BrowseBySwitcherComponent } from '../../../../browse-by/browse-by-switcher/browse-by-switcher.component';
import { DynamicComponentLoaderDirective } from '../../../abstract-component-loader/dynamic-component-loader.directive';
import { getMockThemeService } from '../../../theme-support/test/theme-service.mock';
import { ThemeService } from '../../../theme-support/theme.service';
import { ComcolBrowseByComponent } from './comcol-browse-by.component';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: '',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<span id="ComcolBrowseByComponent"></span>',
})
class BrowseByTestComponent {
}

@Component({
  selector: 'ds-browse-by-switcher',
  templateUrl: '../../../abstract-component-loader/abstract-component-loader.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DynamicComponentLoaderDirective,
  ],
})
class TestBrowseBySwitcherComponent extends BrowseBySwitcherComponent {
  getComponent(): Promise<GenericConstructor<Component>> {
    return Promise.resolve(BrowseByTestComponent);
  }
}
class TestBrowseByPageBrowseDefinition extends BrowseDefinition {
  getRenderType(): BrowseByDataType {
    return 'ComcolBrowseByComponent' as BrowseByDataType;
  }
}

describe('ComcolBrowseByComponent', () => {
  let component: ComcolBrowseByComponent;
  let fixture: ComponentFixture<ComcolBrowseByComponent>;

  let activatedRoute: ActivatedRouteStub;
  let themeService: ThemeService;

  beforeEach(async () => {
    activatedRoute = new ActivatedRouteStub();
    themeService = getMockThemeService();

    await TestBed.configureTestingModule({
      imports: [TestBrowseBySwitcherComponent, ComcolBrowseByComponent, DynamicComponentLoaderDirective],
      providers: [
        BrowseByTestComponent,
        { provide: ActivatedRoute, useValue: activatedRoute },
        { provide: ThemeService, useValue: themeService },
      ],
    })
      .overrideComponent(ComcolBrowseByComponent, {
        remove: {
          imports: [BrowseBySwitcherComponent],
        },
        add: {
          imports: [TestBrowseBySwitcherComponent],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ComcolBrowseByComponent);
    component = fixture.componentInstance;
  });

  it('should create the correct browse section based on the route browseDefinition', async () => {
    activatedRoute.testData = {
      browseDefinition: new TestBrowseByPageBrowseDefinition(),
    };

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component).toBeTruthy();
    expect(fixture.debugElement.query(By.css('#ComcolBrowseByComponent'))).not.toBeNull();
  });
});
