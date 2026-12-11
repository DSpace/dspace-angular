import {
  Component,
  Inject,
  OnInit,
} from '@angular/core';
import { LayoutField } from '@dspace/core/layout/models/box.model';
import { Item } from '@dspace/core/shared/item.model';
import { TranslateService } from '@ngx-translate/core';

import { FieldRenderingType } from '../field-rendering-type';
import { metadataBoxFieldRendering } from '../metadata-box.decorator';
import { RenderingTypeStructuredDirective } from '../rendering-type-structured.directive';

/**
 * This component renders the tag metadata fields as plain, non-interactive button-like labels
 */
@metadataBoxFieldRendering(FieldRenderingType.TAG)
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'span[ds-tag]',
  templateUrl: './tag.component.html',
  styleUrls: ['./tag.component.scss'],
})
export class TagComponent extends RenderingTypeStructuredDirective implements OnInit {

  /**
   * The values to be rendered as tags
   */
  public values: string[] = [];

  constructor(
    @Inject('fieldProvider') public fieldProvider: LayoutField,
    @Inject('itemProvider') public itemProvider: Item,
    @Inject('renderingSubTypeProvider') public renderingSubTypeProvider: string,
    @Inject('tabNameProvider') public tabNameProvider: string,
    protected translateService: TranslateService,
  ) {
    super(fieldProvider, itemProvider, renderingSubTypeProvider, tabNameProvider, translateService);
  }

  /**
   * Initializes the values only for the rendered index if indexToBeRendered is set,
   * otherwise for all values.
   */
  ngOnInit() {
    if (this.indexToBeRendered > 0) {
      this.values = [this.metadataValues[this.indexToBeRendered]];
    } else {
      this.values = this.metadataValues;
    }
  }
}
