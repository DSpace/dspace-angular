import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  Optional,
} from '@angular/core';
import {
  ControlContainer,
  NgForm,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

import { controlContainerFactory } from '../../../process-form-factory';
import { ValueInputComponent } from '../value-input.component';

/**
 * Represents the value of a boolean parameter
 */
@Component({
  selector: 'ds-boolean-value-input',
  templateUrl: './boolean-value-input.component.html',
  styleUrls: ['./boolean-value-input.component.scss'],
  imports: [
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: controlContainerFactory,
      deps: [[new Optional(), NgForm]],
    },
  ],
})
export class BooleanValueInputComponent extends ValueInputComponent<boolean> implements OnInit {
  ngOnInit() {
    this.updateValue.emit(true);
  }
}
