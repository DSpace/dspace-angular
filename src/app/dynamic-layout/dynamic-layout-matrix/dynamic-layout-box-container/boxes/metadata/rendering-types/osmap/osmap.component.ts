import {
  Component,
  Inject,
  OnInit,
} from '@angular/core';
import { LayoutField } from '@dspace/core/layout/models/box.model';
import { Item } from '@dspace/core/shared/item.model';
import { isNotEmpty } from '@dspace/shared/utils/empty.util';
import { TranslateService } from '@ngx-translate/core';

import { GeospatialMapComponent } from '../../../../../../../shared/geospatial-map/geospatial-map.component';
import { FieldRenderingType } from '../field-rendering-type';
import { metadataBoxFieldRendering } from '../metadata-box.decorator';
import { MetadataGroupComponent } from '../metadataGroup/metadata-group.component';

/**
 * This component renders geospatial metadata fields using an OpenStreetMap view.
 *
 * It expects a metadata group configuration whose elements contain coordinate
 * (WKT POINT) and/or bounding box values. All values are handed to the map component,
 * which recognises points and bounding boxes itself, so the order of the elements
 * in the group is irrelevant.
 */
@metadataBoxFieldRendering(FieldRenderingType.OSMAP)
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'span[ds-osmap]',
  templateUrl: './osmap.component.html',
  styleUrls: ['./osmap.component.scss'],
  imports: [
    GeospatialMapComponent,
  ],
})
export class OsmapComponent extends MetadataGroupComponent implements OnInit {

  /**
   * Coordinate values (WKT Point strings) extracted from the metadata group
   */
  coordinates: string[] = [];

  /**
   * Bounding box values extracted from the metadata group (optional second element)
   */
  bboxes: string[] = [];

  constructor(
    @Inject('fieldProvider') public fieldProvider: LayoutField,
    @Inject('itemProvider') public itemProvider: Item,
    @Inject('renderingSubTypeProvider') public renderingSubTypeProvider: string,
    @Inject('tabNameProvider') public tabNameProvider: string,
    protected translateService: TranslateService,
  ) {
    super(fieldProvider, itemProvider, renderingSubTypeProvider, tabNameProvider, translateService);
  }

  ngOnInit(): void {
    super.ngOnInit();
    this.extractGeospatialData();
  }

  /**
   * Extract the values of all the metadata group elements. As in the item page geospatial field,
   * the same values are handed to the map for both points and bounding boxes: the map component
   * parses each value and ignores those that are not valid for the given type, so the order
   * of the elements in the group is irrelevant.
   */
  private extractGeospatialData(): void {
    const values: string[] = (this.field.metadataGroup?.elements || [])
      .map(element => this.item.allMetadataValues(element.metadata))
      .reduce((acc, val) => acc.concat(val), [])
      .filter(Boolean);

    this.coordinates = values;
    this.bboxes = values;
  }

  /**
   * Whether there is any geospatial data to display
   */
  get hasData(): boolean {
    return isNotEmpty(this.coordinates) || isNotEmpty(this.bboxes);
  }
}
