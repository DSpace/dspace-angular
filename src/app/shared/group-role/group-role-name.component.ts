import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
} from '@angular/core';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import { Group } from '@dspace/core/eperson/models/group.model';
import { getFirstCompletedRemoteData } from '@dspace/core/shared/operators';
import { TranslateModule } from '@ngx-translate/core';
import {
  Observable,
  of,
} from 'rxjs';
import {
  map,
  startWith,
} from 'rxjs/operators';

import {
  GroupRole,
  isRoleGroup,
  parseGroupRole,
} from './group-role.utils';

/**
 * The name of a group, readable: for a role group such as
 * COLLECTION_<uuid>_WORKFLOW_ROLE_editor it shows the role and the name of the
 * collection or community ("Editor — Theses"); the generated name is shown
 * next to the group's id (ds-group-ids). Other groups show their name.
 */
@Component({
  selector: 'ds-group-role-name',
  templateUrl: './group-role-name.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    TranslateModule,
  ],
})
export class GroupRoleNameComponent implements OnChanges {

  /** The group to name. */
  @Input({ required: true }) group: Group;

  /** the group's name */
  name = '';

  /** the role the group gives; undefined for groups that are not role groups */
  role: GroupRole | undefined;

  /** the collection or community: undefined while it loads, null when it cannot be read */
  where$: Observable<string | null | undefined> = of(undefined);

  constructor(
    private dsoNameService: DSONameService,
    private dsoService: DSpaceObjectDataService,
  ) {
  }

  /** Parse the group name and look up its collection or community by the UUID in it. */
  ngOnChanges(): void {
    this.name = this.dsoNameService.getName(this.group);
    this.role = isRoleGroup(this.group?.name) ? parseGroupRole(this.group.name) : undefined;
    this.where$ = this.role?.uuid
      ? this.dsoService.findById(this.role.uuid).pipe(
        getFirstCompletedRemoteData(),
        map((rd) => rd.hasSucceeded && rd.payload ? this.dsoNameService.getName(rd.payload) : null),
        startWith(undefined),
      )
      : of(undefined);
  }
}
