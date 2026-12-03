import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';

// noinspection AngularMissingOrInvalidDeclarationInModule
@Component({
  selector: 'ds-test-component',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '',
})
export class TestComponent {
  type = 'default';
  testInput = 'unset';
}
