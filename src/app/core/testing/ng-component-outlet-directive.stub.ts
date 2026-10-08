import {
  Directive,
  Input,
} from '@angular/core';

@Directive({
  // eslint-disable-next-line @angular-eslint/directive-selector
  selector: '[ngComponentOutlet]',
})
export class NgComponentOutletDirectiveStub {
  @Input() ngComponentOutlet: any;
}
