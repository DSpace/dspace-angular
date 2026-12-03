import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { SubmissionDefinitionsModel } from '@dspace/core/config/models/config-submission-definitions.model';
import { Item } from '@dspace/core/shared/item.model';
import { MetadataSecurityConfiguration } from '@dspace/core/submission/models/metadata-security-configuration';
import { SubmissionError } from '@dspace/core/submission/models/submission-error.model';
import { WorkspaceitemSectionsObject } from '@dspace/core/submission/models/workspaceitem-sections.model';

import { ThemedComponent } from '../../shared/theme-support/themed.component';
import { SubmissionFormComponent } from './submission-form.component';

@Component({
  selector: 'ds-submission-form',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: '../../shared/theme-support/themed.component.html',
})
export class ThemedSubmissionFormComponent extends ThemedComponent<SubmissionFormComponent> {
  @Input() collectionId: string;

  @Input() item: Item;

  @Input() collectionModifiable: boolean | null;

  @Input() sections: WorkspaceitemSectionsObject;

  @Input() submissionErrors: SubmissionError;

  @Input() selfUrl: string;

  @Input() submissionDefinition: SubmissionDefinitionsModel;

  @Input() submissionId: string;

  @Input() entityType: string;

  @Input() metadataSecurityConfiguration: MetadataSecurityConfiguration;

  protected inAndOutputNames: (keyof SubmissionFormComponent & keyof this)[] = ['collectionId', 'item', 'collectionModifiable', 'sections', 'submissionErrors', 'selfUrl', 'submissionDefinition', 'submissionId', 'entityType', 'metadataSecurityConfiguration'];

  protected getComponentName(): string {
    return 'SubmissionFormComponent';
  }

  protected importThemedComponent(themeName: string): Promise<any> {
    return import(`../../../themes/${themeName}/app/submission/form/submission-form.component`);
  }

  protected importUnthemedComponent(): Promise<any> {
    return import(`./submission-form.component`);
  }
}
