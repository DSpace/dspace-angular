import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { Group } from '@dspace/core/eperson/models/group.model';

import { CopyTextComponent } from '../copy-text/copy-text.component';
import { isRoleGroup } from './group-role.utils';

/**
 * The id of a group and, for a role group shown by its role
 * (ds-group-role-name), its generated name below it: both can be copied.
 */
@Component({
  selector: 'ds-group-ids',
  template: `
    <ds-copy-text [text]="group.id"></ds-copy-text>
    @if (isRoleGroup(group.name)) {
      <ds-copy-text class="d-block small" data-test="group-name" [text]="group.name"></ds-copy-text>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CopyTextComponent,
  ],
})
export class GroupIdsComponent {
  /** The group whose id (and generated name, for a role group) is shown. */
  @Input({ required: true }) group: Group;

  /** For the template: role groups also show their generated name. */
  readonly isRoleGroup = isRoleGroup;
}
