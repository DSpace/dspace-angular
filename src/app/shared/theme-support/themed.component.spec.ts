import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { ThemeConfig } from '@dspace/config/theme.config';

import { TestComponent } from './test/test.component.spec';
import { getMockThemeService } from './test/theme-service.mock';
import { ThemeService } from './theme.service';
import { ThemedComponent } from './themed.component';

@Component({
  selector: 'ds-test-themed-component',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './themed.component.html',
})
class TestThemedComponent extends ThemedComponent<TestComponent> {
  protected inAndOutputNames: (keyof TestComponent & keyof this)[] = ['testInput'];

  testInput = 'unset';

  protected getComponentName(): string {
    return 'TestComponent';
  }

  protected importThemedComponent(themeName: string): Promise<any> {
    return import(`./test/${themeName}/themed-test.component.spec`);
  }

  protected importUnthemedComponent(): Promise<any> {
    return import('./test/test.component.spec');
  }
}

describe('ThemedComponent', () => {
  let component: TestThemedComponent;
  let fixture: ComponentFixture<TestThemedComponent>;
  let themeService: ThemeService;

  async function setupTestingModuleForTheme(theme: string, themes?: ThemeConfig[]): Promise<void> {
    themeService = getMockThemeService(theme, themes);
    await TestBed.configureTestingModule({
      imports: [TestThemedComponent],
      providers: [
        { provide: ThemeService, useValue: themeService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestThemedComponent);
    component = fixture.componentInstance;
    spyOn(component as any, 'importThemedComponent').and.callThrough();
    component.testInput = 'changed';
    fixture.detectChanges();
    await fixture.whenStable();
  }

  describe('when the current theme matches a themed component', () => {
    beforeEach(async () => {
      await setupTestingModuleForTheme('custom');
    });

    it('should set compRef to the themed component', () => {
      expect((component as any).compRef.instance.type).toEqual('themed');
    });

    it('should sync up this component\'s input with the themed component', () => {
      expect((component as any).compRef.instance.testInput).toEqual('changed');
    });

    it(`should set usedTheme to the name of the matched theme`, () => {
      expect(component.usedTheme).toEqual('custom');
    });
  });

  describe('when the current theme doesn\'t match a themed component', () => {
    describe('and it doesn\'t extend another theme', () => {
      beforeEach(waitForAsync(() => {
        setupTestingModuleForTheme('non-existing-theme');
      }));

      it('should set compRef to the default component', () => {
        expect((component as any).compRef.instance.type).toEqual('default');
      });

      it('should sync up this component\'s input with the default component', () => {
        expect((component as any).compRef.instance.testInput).toEqual('changed');
      });

      it(`should set usedTheme to the name of the base theme`, () => {
        expect(component.usedTheme).toEqual('base');
      });
    });

    describe('and it extends another theme', () => {
      describe('that doesn\'t match it either', () => {
        beforeEach(waitForAsync(() => {
          setupTestingModuleForTheme('current-theme', [
            { name: 'current-theme', extends: 'non-existing-theme' },
          ]);
        }));

        it('should set compRef to the default component', () => {
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('current-theme');
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('non-existing-theme');
          expect((component as any).compRef.instance.type).toEqual('default');
        });

        it('should sync up this component\'s input with the default component', () => {
          expect((component as any).compRef.instance.testInput).toEqual('changed');
        });

        it(`should set usedTheme to the name of the base theme`, () => {
          expect(component.usedTheme).toEqual('base');
        });
      });

      describe('that does match it', () => {
        beforeEach(waitForAsync(() => {
          setupTestingModuleForTheme('current-theme', [
            { name: 'current-theme', extends: 'custom' },
          ]);
        }));

        it('should set compRef to the themed component', () => {
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('current-theme');
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('custom');
          expect((component as any).compRef.instance.type).toEqual('themed');
        });

        it('should sync up this component\'s input with the themed component', () => {
          expect((component as any).compRef.instance.testInput).toEqual('changed');
        });

        it(`should set usedTheme to the name of the matched theme`, () => {
          expect(component.usedTheme).toEqual('custom');
        });
      });

      describe('that extends another theme that doesn\'t match it either', () => {
        beforeEach(waitForAsync(() => {
          setupTestingModuleForTheme('current-theme', [
            { name: 'current-theme', extends: 'parent-theme' },
            { name: 'parent-theme', extends: 'non-existing-theme' },
          ]);
        }));

        it('should set compRef to the default component', () => {
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('current-theme');
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('parent-theme');
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('non-existing-theme');
          expect((component as any).compRef.instance.type).toEqual('default');
        });

        it('should sync up this component\'s input with the default component', () => {
          expect((component as any).compRef.instance.testInput).toEqual('changed');
        });

        it(`should set usedTheme to the name of the base theme`, () => {
          expect(component.usedTheme).toEqual('base');
        });
      });

      describe('that extends another theme that does match it', () => {
        beforeEach(waitForAsync(() => {
          setupTestingModuleForTheme('current-theme', [
            { name: 'current-theme', extends: 'parent-theme' },
            { name: 'parent-theme', extends: 'custom' },
          ]);
        }));

        it('should set compRef to the themed component', () => {
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('current-theme');
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('parent-theme');
          expect((component as any).importThemedComponent).toHaveBeenCalledWith('custom');
          expect((component as any).compRef.instance.type).toEqual('themed');
        });

        it('should sync up this component\'s input with the themed component', () => {
          expect((component as any).compRef.instance.testInput).toEqual('changed');
        });

        it(`should set usedTheme to the name of the matched theme`, () => {
          expect(component.usedTheme).toEqual('custom');
        });
      });
    });
  });
});
