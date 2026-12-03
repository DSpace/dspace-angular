import {
  ChangeDetectionStrategy,
  Component,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

import { MetadataImportPageComponent as BaseComponent } from '../../../../../app/admin/admin-import-metadata-page/metadata-import-page.component';
import { FileDropzoneNoUploaderComponent } from '../../../../../app/shared/upload/file-dropzone-no-uploader/file-dropzone-no-uploader.component';

@Component({
  selector: 'ds-themed-metadata-import-page',
  // templateUrl: './metadata-import-page.component.html',
  templateUrl: '../../../../../app/admin/admin-import-metadata-page/metadata-import-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    FileDropzoneNoUploaderComponent,
    FormsModule,
    TranslatePipe,
  ],
})
export class MetadataImportPageComponent extends BaseComponent {
}
