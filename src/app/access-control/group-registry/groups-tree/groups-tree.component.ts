import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import { CommunityDataService } from '@dspace/core/data/community-data.service';
import { DSpaceObjectDataService } from '@dspace/core/data/dspace-object-data.service';
import { PaginatedList } from '@dspace/core/data/paginated-list.model';
import { RemoteData } from '@dspace/core/data/remote-data';
import { GroupDataService } from '@dspace/core/eperson/group-data.service';
import { Group } from '@dspace/core/eperson/models/group.model';
import {
  getCollectionPageRoute,
  getCommunityPageRoute,
} from '@dspace/core/router/utils/dso-route.utils';
import { DSpaceObject } from '@dspace/core/shared/dspace-object.model';
import { getFirstCompletedRemoteData } from '@dspace/core/shared/operators';
import { ResourceType } from '@dspace/core/shared/resource-type';
import {
  NgbTypeahead,
  NgbTypeaheadSelectItemEvent,
} from '@ng-bootstrap/ng-bootstrap';
import {
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import {
  forkJoin,
  Observable,
  of,
} from 'rxjs';
import {
  debounceTime,
  distinctUntilChanged,
  map,
  switchMap,
} from 'rxjs/operators';

import { BtnDisabledDirective } from '../../../shared/btn-disabled.directive';
import { GroupIdsComponent } from '../../../shared/group-role/group-ids.component';
import { GroupRoleKey } from '../../../shared/group-role/group-role.utils';
import { ThemedLoadingComponent } from '../../../shared/loading/themed-loading.component';
import { getGroupEditPageRouterLink } from '../../access-control-routing-paths';
import { GroupRegistryService } from '../group-registry.service';
import { GroupMemberCountComponent } from './group-member-count.component';
import {
  allKeys,
  buildTree,
  countPlaces,
  EMPTY_TREE_FILTER,
  filterTree,
  flattenTree,
  GroupPlace,
  isFiltering,
  listRows,
  suggest,
  TreeFilter,
  TreeGroup,
  TreeNode,
  TreeSuggestion,
} from './groups-tree.utils';

/** groups read per request */
const PAGE_SIZE = 100;
/** group rows shown at first, and added by "show more" */
/** Group rows shown at first and added by "show more"; each row reads its member count. */
export const ROWS_STEP = 200;

/**
 * The groups of the repository by where they apply: the whole repository,
 * the communities with their sub-communities and collections, other groups.
 * Every place can be expanded; two filters, by id or group name and by role
 * or place, narrow the tree and expand what they keep. The name filter
 * suggests places and roles as you type; picking one filters by it exactly.
 * In list mode the same groups and filters make a flat table with the place
 * of each group in a column of its own.
 */
@Component({
  selector: 'ds-groups-tree',
  templateUrl: './groups-tree.component.html',
  styleUrls: ['./groups-tree.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BtnDisabledDirective,
    GroupIdsComponent,
    GroupMemberCountComponent,
    NgbTypeahead,
    RouterLink,
    ThemedLoadingComponent,
    TranslateModule,
  ],
})
export class GroupsTreeComponent implements OnInit {

  /** a tree of places, or a flat list of the groups */
  readonly mode = input<'tree' | 'list'>('tree');

  /** the place picked in the name filter, with the places above it */
  readonly pickedPlace = signal<TreeSuggestion & { kind: 'place' } | null>(null);

  /** True until the groups and their places are read. */
  readonly loading = signal(true);
  /** True when the groups could not be read. */
  readonly failed = signal(false);
  /** All groups the user may manage. */
  readonly groups = signal<Group[]>([]);
  /** The communities and collections of the groups and the communities above them, by UUID. */
  readonly places = signal(new Map<string, GroupPlace>());
  /** The id filter, the name filter and the place or role picked from the suggestions. */
  readonly filter = signal<TreeFilter>(EMPTY_TREE_FILTER);
  /** Keys of the open tree nodes. */
  readonly expanded = signal(new Set<string>());
  /** How many group rows are shown; grows with "show more". */
  readonly limit = signal(ROWS_STEP);
  private readonly lang = signal('');

  /** The groups by place: repository, communities and collections, other groups. */
  readonly tree = computed(() => {
    this.lang();
    return buildTree(this.groups(), this.places(), new Intl.Collator(this.lang() || undefined));
  });

  /** True when any filter is set; the tree is then shown open. */
  readonly filtering = computed(() => isFiltering(this.filter()));

  /** The tree with only the groups that match the filter. */
  readonly visible = computed(() => this.filtering()
    ? filterTree(this.tree(), this.filter(), (e) => this.roleName(e), (n) => this.nodeLabel(n))
    : this.tree());

  /** The rows of the table for the current view, at most limit() group rows. */
  readonly table = computed(() => {
    if (this.mode() === 'list') {
      return listRows(this.visible(), this.limit());
    }
    const expanded = this.expanded();
    const all = this.filtering();
    return flattenTree(this.visible(), (n) => all || expanded.has(n.key), this.limit());
  });

  /** The number of all groups. */
  readonly total = computed(() => this.groups().length);
  /** The number of groups that match the filter. */
  readonly shown = computed(() => this.visible().reduce((sum, n) => sum + n.total, 0));
  /** The number of communities and collections in the tree. */
  readonly placeCount = computed(() => countPlaces(this.tree()));

  readonly getGroupEditPageRouterLink = getGroupEditPageRouterLink;

  private readonly groupService = inject(GroupDataService);
  private readonly dsoService = inject(DSpaceObjectDataService);
  private readonly communityService = inject(CommunityDataService);
  private readonly dsoNameService = inject(DSONameService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  readonly groupRegistryService = inject(GroupRegistryService);

  ngOnInit(): void {
    this.lang.set(this.translate.getCurrentLang() ?? '');
    this.translate.onLangChange.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((e) => this.lang.set(e.lang));
    this.loadGroups().pipe(
      switchMap((groups) => groups === null
        ? of({ groups, places: [] as GroupPlace[] })
        : this.loadPlaces(groups).pipe(map((places) => ({ groups, places })))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(({ groups, places }) => {
      if (groups === null) {
        this.failed.set(true);
      } else {
        this.places.set(new Map(places.map((p) => [p.uuid, p])));
        this.groups.set(groups);
      }
      this.loading.set(false);
    });
  }

  /** Filter by UUID or part of the generated group name. */
  setId(text: string): void {
    this.filter.update((f) => ({ ...f, id: text }));
    this.limit.set(ROWS_STEP);
  }

  /** Filter by words of the role or of a place above the group. */
  setName(text: string): void {
    this.filter.update((f) => ({ ...f, name: text }));
    this.limit.set(ROWS_STEP);
  }

  /** Clear all filters. */
  reset(): void {
    this.filter.set(EMPTY_TREE_FILTER);
    this.pickedPlace.set(null);
    this.limit.set(ROWS_STEP);
  }

  /** Suggestions for the name filter (NgbTypeahead). */
  readonly suggestions = (text$: Observable<string>): Observable<TreeSuggestion[]> => text$.pipe(
    debounceTime(150),
    distinctUntilChanged(),
    map((text) => suggest(this.tree(), text, (n) => this.nodeLabel(n), (r) => this.roleLabel(r))),
  );

  /** A suggestion picked: filter by it exactly instead of by the text typed. */
  pick(event: NgbTypeaheadSelectItemEvent<TreeSuggestion>): void {
    event.preventDefault();
    const item = event.item;
    if (item.kind === 'place') {
      this.pickedPlace.set(item);
      this.filter.update((f) => ({ ...f, name: '', place: item.node.uuid }));
    } else {
      this.filter.update((f) => ({ ...f, name: '', role: item.role }));
    }
    this.limit.set(ROWS_STEP);
  }

  /** the input keeps the text typed, not the suggestion picked */
  readonly noText = (): string => '';

  /** Remove the place picked from the suggestions. */
  clearPlace(): void {
    this.pickedPlace.set(null);
    this.filter.update((f) => ({ ...f, place: undefined }));
  }

  /** Remove the role picked from the suggestions. */
  clearRole(): void {
    this.filter.update((f) => ({ ...f, role: undefined }));
  }

  /** The translated name of a role, for the suggestions. */
  roleLabel(role: GroupRoleKey): string {
    return this.translate.instant(`group-role.role.${role}.name`, { role: '…' });
  }

  /** "Faculty › Department" */
  pathLabel(path: TreeNode<any>[]): string {
    return path.map((n) => this.nodeLabel(n)).join(' › ');
  }

  /** Open or close a tree node. */
  toggle(node: TreeNode<Group>): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (next.has(node.key)) {
        next.delete(node.key);
      } else {
        next.add(node.key);
      }
      return next;
    });
  }

  /** Open every tree node. */
  expandAll(): void {
    this.expanded.set(new Set(allKeys(this.tree())));
  }

  /** Close every tree node. */
  collapseAll(): void {
    this.expanded.set(new Set());
    this.limit.set(ROWS_STEP);
  }

  /** Show the next ROWS_STEP group rows. */
  showMore(): void {
    this.limit.update((n) => n + ROWS_STEP);
  }

  /** The name of a group row: its role, or its own name for groups that are not role groups. */
  roleName(entry: TreeGroup): string {
    if (entry.role.role === 'group') {
      return entry.group.name;
    }
    return this.translate.instant(`group-role.role.${entry.role.role}.name`, { role: entry.role.workflowRole ?? '' });
  }

  /** The translated label of a tree node. */
  nodeLabel(node: TreeNode<any>): string {
    switch (node.kind) {
      case 'repository':
        return this.translate.instant('groups-tree.node.repository');
      case 'other':
        return this.translate.instant('groups-tree.node.other');
      case 'missing':
        return this.translate.instant('group-role.where.missing');
      default:
        return node.name;
    }
  }

  /** The route of a community or collection node; undefined for the others. */
  nodePath(node: TreeNode<any>): string | undefined {
    if (node.kind === 'community') {
      return getCommunityPageRoute(node.uuid);
    }
    if (node.kind === 'collection') {
      return getCollectionPageRoute(node.uuid);
    }
    return undefined;
  }

  /** All the groups: the search with no query returns every group the user may manage. */
  private loadGroups(): Observable<Group[] | null> {
    const page = (currentPage: number) => this.groupService.searchGroups('', {
      currentPage,
      elementsPerPage: PAGE_SIZE,
    }).pipe(getFirstCompletedRemoteData());
    return page(1).pipe(
      switchMap((first: RemoteData<PaginatedList<Group>>) => {
        if (!first.hasSucceeded) {
          return of(null);
        }
        const pages = first.payload.totalPages ?? 1;
        if (pages <= 1) {
          return of(first.payload.page);
        }
        const rest = Array.from({ length: pages - 1 }, (_, i) => page(i + 2));
        return forkJoin(rest).pipe(map((more) => more.some((rd) => !rd.hasSucceeded)
          ? null
          : [first, ...more].flatMap((rd) => rd.payload.page)));
      }),
    );
  }

  /**
   * The communities and collections of the role groups, with the communities
   * above them. One that cannot be read is left out; its groups are shown
   * under "not available".
   */
  private loadPlaces(groups: Group[]): Observable<GroupPlace[]> {
    const uuids = [...new Set(buildTree(groups, new Map(), new Intl.Collator())
      .flatMap((n) => n.uuid ? [n.uuid] : []))];
    if (!uuids.length) {
      return of([]);
    }
    const seen = new Set<string>();
    return forkJoin(uuids.map((uuid) => this.dsoService.findById(uuid).pipe(
      getFirstCompletedRemoteData(),
      switchMap((rd) => rd.hasSucceeded && rd.payload ? this.withParents(rd.payload, seen) : of([])),
    ))).pipe(map((lists) => lists.flat()));
  }

  private withParents(dso: DSpaceObject, seen: Set<string>): Observable<GroupPlace[]> {
    seen.add(dso.uuid);
    const type = typeof dso.type === 'string' ? dso.type : (dso.type as ResourceType)?.value;
    const place = (parent?: string): GroupPlace => ({
      uuid: dso.uuid,
      type: type === 'community' ? 'community' : 'collection',
      name: this.dsoNameService.getName(dso),
      parent,
    });
    const href = (dso._links as unknown as Record<string, { href: string } | undefined>)?.parentCommunity?.href;
    if (!href) {
      return of([place()]);
    }
    return this.communityService.findByHref(href).pipe(
      getFirstCompletedRemoteData(),
      switchMap((rd) => {
        const parent = rd.hasSucceeded ? rd.payload : null;
        if (!parent) {
          return of([place()]);
        }
        if (seen.has(parent.uuid)) {
          return of([place(parent.uuid)]);
        }
        return this.withParents(parent, seen).pipe(map((up) => [place(parent.uuid), ...up]));
      }),
    );
  }
}
