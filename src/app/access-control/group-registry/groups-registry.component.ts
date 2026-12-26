import {
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { RouteService } from '@dspace/core/services/route.service';
import { TranslateModule } from '@ngx-translate/core';

import { GroupsTreeComponent } from './groups-tree/groups-tree.component';

/**
 * The groups of the repository, for the admin to create and edit them: as a
 * tree by community and collection (the default) or as a flat list
 * (?view=list), both with filters by id or name and by role or place
 * (ds-groups-tree). Groups are deleted from their edit page.
 */
@Component({
  selector: 'ds-groups-registry',
  templateUrl: './groups-registry.component.html',
  imports: [
    GroupsTreeComponent,
    RouterLink,
    TranslateModule,
  ],
})
export class GroupsRegistryComponent implements OnInit {

  messagePrefix = 'admin.access-control.groups.';

  /** The view from the ?view= query parameter: the tree by default, or the list. */
  view: 'tree' | 'list' = 'tree';

  private readonly routeService = inject(RouteService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.routeService.getQueryParameterValue('view').pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((view) => {
        this.view = view === 'list' ? 'list' : 'tree';
      });
  }
}
