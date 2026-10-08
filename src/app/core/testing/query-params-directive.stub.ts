import {
  Directive,
  Input,
} from '@angular/core';

@Directive({
  // eslint-disable-next-line @angular-eslint/directive-selector
  selector: '[queryParams]',
})
export class QueryParamsDirectiveStub {
  @Input() queryParams: any;
}
