/**
 * The groups of the logged-in user on the profile page, as a table: where the
 * role applies (collection or community, linked), the role and what it allows,
 * with a filter once the table is long. Special groups of the current login
 * are listed too.
 *
 * The groups come from the user's own "groups" link (all pages; the REST API
 * lists the groups the user is a direct member of). The collection or
 * community of a role group is found by the UUID in the group's name: the
 * group's "object" link names the object that manages the group, which by
 * configuration can be the parent community.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  Input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '@dspace/core/auth/auth.service';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import { PaginatedList } from '@dspace/core/data/paginated-list.model';
import { RemoteData } from '@dspace/core/data/remote-data';
import { GroupDataService } from '@dspace/core/eperson/group-data.service';
import { EPerson } from '@dspace/core/eperson/models/eperson.model';
import { Group } from '@dspace/core/eperson/models/group.model';
import { getFirstCompletedRemoteData } from '@dspace/core/shared/operators';
import {
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import {
  combineLatest,
  forkJoin,
  Observable,
  of,
} from 'rxjs';
import {
  map,
  switchMap,
} from 'rxjs/operators';

import { BtnDisabledDirective } from '../../shared/btn-disabled.directive';
import { ErrorComponent } from '../../shared/error/error.component';
import {
  compareRows,
  EMPTY_GROUP_ROLE_FILTER,
  FILTER_FROM_ROWS,
  GroupRoleFilter,
  GroupRoleKey,
  GroupRoleRow,
  GroupRoleScope,
  GroupRoleTexts,
  matches,
  parseGroupRole,
  presentRoles,
  presentScopes,
  wherePath,
} from '../../shared/group-role/group-role.utils';
import { ThemedLoadingComponent } from '../../shared/loading/themed-loading.component';

const PAGE_SIZE = 100;
const PREFIX = 'profile.groups.';

let nextId = 0;

interface Loaded {
  groups: Group[];
  special: Group[];
  failed: boolean;
}

@Component({
  selector: 'ds-profile-page-groups',
  templateUrl: './profile-page-groups.component.html',
  styleUrls: ['./profile-page-groups.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BtnDisabledDirective,
    ErrorComponent,
    RouterLink,
    ThemedLoadingComponent,
    TranslateModule,
  ],
})
export class ProfilePageGroupsComponent implements OnInit {
  /** The logged-in user. */
  @Input() user?: EPerson;

  /** Prefix for the ids of the filter fields, unique per instance. */
  readonly id = `profile-page-groups-${nextId++}`;
  /** True until the groups and their collections or communities are read. */
  readonly loading = signal(true);
  /** True when the user's groups could not be read. */
  readonly failed = signal(false);
  /** One row per group, sorted by place and role. */
  readonly rows = signal<GroupRoleRow[]>([]);
  /** The text, place and role the table is filtered by. */
  readonly filter = signal<GroupRoleFilter>(EMPTY_GROUP_ROLE_FILTER);
  /** changes with the language, so translated texts are searched in the current one */
  private readonly lang = signal('');

  /** The kinds of place present in the rows, for the place menu. */
  readonly scopes = computed(() => presentScopes(this.rows()));
  /** The roles present in the rows, for the role menu. */
  readonly roles = computed(() => presentRoles(this.rows()));
  /** The filter is shown only for tables long enough to need it. */
  readonly showFilter = computed(() => this.rows().length >= FILTER_FROM_ROWS);
  /** The rows that match the filter. */
  readonly visible = computed(() => {
    this.lang();
    const f = this.filter();
    return this.rows().filter((r) => matches(r, this.texts(r), f));
  });
  /** True when any part of the filter is set. */
  readonly filtered = computed(() => {
    const f = this.filter();
    return !!(f.text.trim() || f.scope || f.role);
  });

  private readonly groupService = inject(GroupDataService);
  private readonly dsoService = inject(DSpaceObjectDataService);
  private readonly authService = inject(AuthService);
  private readonly dsoNameService = inject(DSONameService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.lang.set(this.translate.getCurrentLang() ?? '');
    this.translate.onLangChange.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((e) => this.lang.set(e.lang));

    combineLatest([this.allGroups(), this.specialGroups()]).pipe(
      map(([groups, special]): Loaded => ({
        groups: groups ?? [],
        special,
        failed: groups === undefined,
      })),
      switchMap((loaded) => this.withPlaces(loaded)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(({ rows, failed }) => {
      const collator = new Intl.Collator(this.lang() || undefined, { sensitivity: 'base', numeric: true });
      this.rows.set([...rows].sort((a, b) => compareRows(a, b, collator)));
      this.failed.set(failed);
      this.loading.set(false);
    });
  }

  /** Filter by words of the place, role or description. */
  setText(text: string): void {
    this.filter.update((f) => ({ ...f, text }));
  }

  /** Filter by the kind of place (repository, community, collection, other). */
  setScope(scope: string): void {
    this.filter.update((f) => ({ ...f, scope: scope as GroupRoleScope | '' }));
  }

  /** Filter by role. */
  setRole(role: string): void {
    this.filter.update((f) => ({ ...f, role: role as GroupRoleKey | '' }));
  }

  /** Clear the whole filter. */
  reset(): void {
    this.filter.set(EMPTY_GROUP_ROLE_FILTER);
  }

  /** The route of the row's community or collection, if it has one. */
  path(row: GroupRoleRow): string | undefined {
    return wherePath(row);
  }

  /** The translated where / role / description of a row. */
  texts(row: GroupRoleRow): GroupRoleTexts {
    return {
      where: this.whereText(row),
      role: this.roleName(row),
      description: this.translate.instant(`group-role.role.${row.role}.description`),
    };
  }

  /** The translated name of the place the row's group applies to. */
  whereText(row: GroupRoleRow): string {
    if (row.scope === 'repository') {
      return this.t('where.repository');
    }
    if (row.scope === 'group') {
      return '';
    }
    return row.where ?? this.t('where.missing');
  }

  /** The translated role, or the group's own name for groups that are not role groups. */
  roleName(row: GroupRoleRow): string {
    if (row.role === 'group' || row.role === 'special') {
      return row.groupName;
    }
    return this.translate.instant(`group-role.role.${row.role}.name`, { role: row.workflowRole ?? '' });
  }

  /** The label of a kind of place in the place menu. */
  scopeLabel(scope: GroupRoleScope): string {
    return this.translate.instant(`group-role.scope.${scope}`);
  }

  /** The label of a role in the role menu. */
  roleLabel(role: GroupRoleKey): string {
    return this.translate.instant(`group-role.role.${role}.name`, { role: '…' });
  }

  private t(key: string, params?: Record<string, string>): string {
    return this.translate.instant(PREFIX + key, params);
  }

  /** Every group of the user, all pages; undefined when the list could not be read. */
  private allGroups(): Observable<Group[] | undefined> {
    const href = this.user?._links?.groups?.href;
    if (!href) {
      return of(undefined);
    }
    const page = (n: number) => this.groupService.findListByHref(
      href, { elementsPerPage: PAGE_SIZE, currentPage: n }, true, true,
    ).pipe(getFirstCompletedRemoteData());
    return page(1).pipe(
      switchMap((first: RemoteData<PaginatedList<Group>>) => {
        if (!first.hasSucceeded) {
          return of(undefined);
        }
        const pages = first.payload.totalPages ?? 1;
        if (pages <= 1) {
          return of(first.payload.page);
        }
        const rest = Array.from({ length: pages - 1 }, (_, i) => page(i + 2));
        return forkJoin(rest).pipe(map((more) => more.some((rd) => !rd.hasSucceeded)
          ? undefined
          : first.payload.page.concat(...more.map((rd) => rd.payload.page))));
      }),
    );
  }

  /** The special groups of this login (IP address, authentication method); none when unknown. */
  private specialGroups(): Observable<Group[]> {
    return this.authService.getSpecialGroupsFromAuthStatus().pipe(
      getFirstCompletedRemoteData(),
      map((rd) => (rd.hasSucceeded ? rd.payload?.page ?? [] : [])),
    );
  }

  /** The rows, with the names of their collections and communities. */
  private withPlaces(loaded: Loaded): Observable<{ rows: GroupRoleRow[]; failed: boolean }> {
    const rows: GroupRoleRow[] = [
      ...loaded.groups.map((g) => this.row(g, false)),
      ...loaded.special.map((g) => this.row(g, true)),
    ];
    const uuids = [...new Set(rows.map((r) => r.uuid).filter((u): u is string => !!u))];
    if (!uuids.length) {
      return of({ rows, failed: loaded.failed });
    }
    return forkJoin(uuids.map((uuid) => this.dsoService.findById(uuid).pipe(
      getFirstCompletedRemoteData(),
      map((rd) => [uuid, rd.hasSucceeded && rd.payload ? this.dsoNameService.getName(rd.payload) : undefined] as const),
    ))).pipe(map((names) => {
      const byUuid = new Map(names);
      return {
        rows: rows.map((r) => {
          if (!r.uuid) {
            return r;
          }
          const where = byUuid.get(r.uuid);
          return where ? { ...r, where } : { ...r, whereMissing: true };
        }),
        failed: loaded.failed,
      };
    }));
  }

  private row(group: Group, special: boolean): GroupRoleRow {
    const groupName = this.dsoNameService.getName(group);
    return { ...parseGroupRole(groupName, special), groupName };
  }
}
