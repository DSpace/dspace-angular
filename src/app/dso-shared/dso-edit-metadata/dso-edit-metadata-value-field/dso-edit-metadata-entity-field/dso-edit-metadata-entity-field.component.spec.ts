import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { EntityTypeDataService } from '@dspace/core/data/entity-type-data.service';
import { EntityTypeDataServiceStub } from '@dspace/core/testing/entity-type-data.service.stub';
import { provideTranslateService } from '@ngx-translate/core';

import { DsoEditMetadataEntityFieldComponent } from './dso-edit-metadata-entity-field.component';

describe('DsoEditMetadataEntityFieldComponent', () => {
  let component: DsoEditMetadataEntityFieldComponent;
  let fixture: ComponentFixture<DsoEditMetadataEntityFieldComponent>;

  let entityTypeService: EntityTypeDataServiceStub;

  beforeEach(async () => {
    entityTypeService = new EntityTypeDataServiceStub();

    await TestBed.configureTestingModule({
      imports: [
        DsoEditMetadataEntityFieldComponent,
      ],
      providers: [
        { provide: EntityTypeDataService, useValue: entityTypeService },
        provideTranslateService(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DsoEditMetadataEntityFieldComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
