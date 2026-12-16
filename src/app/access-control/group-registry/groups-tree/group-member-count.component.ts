import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  OnChanges,
} from '@angular/core';
import { EPersonDataService } from '@dspace/core/eperson/eperson-data.service';
import { GroupDataService } from '@dspace/core/eperson/group-data.service';
import { Group } from '@dspace/core/eperson/models/group.model';
import { getFirstCompletedRemoteData } from '@dspace/core/shared/operators';
import {
  combineLatest,
  Observable,
} from 'rxjs';
import { map } from 'rxjs/operators';

/** People and subgroups in a group, counted as the group list does; read when the row is shown. */
@Component({
  selector: 'ds-group-member-count',
  template: `{{ count$ | async }}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
  ],
})
export class GroupMemberCountComponent implements OnChanges {
  /** The group whose members are counted. */
  @Input({ required: true }) group: Group;

  /** People plus subgroups; empty when the counts could not be read. */
  count$: Observable<number | ''>;

  private readonly ePersonService = inject(EPersonDataService);
  private readonly groupService = inject(GroupDataService);

  /** Read both counts with a page size of one; only totalElements is used. */
  ngOnChanges(): void {
    const one = { currentPage: 1, elementsPerPage: 1 };
    this.count$ = combineLatest([
      this.ePersonService.findListByHref(this.group._links.epersons.href, one).pipe(getFirstCompletedRemoteData()),
      this.groupService.findListByHref(this.group._links.subgroups.href, one).pipe(getFirstCompletedRemoteData()),
    ]).pipe(map(([people, groups]) => people.hasSucceeded && groups.hasSucceeded
      ? people.payload.totalElements + groups.payload.totalElements
      : ''));
  }
}
