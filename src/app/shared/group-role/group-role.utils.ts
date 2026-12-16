/**
 * The roles that the groups of a user give, as shown on the profile page.
 *
 * DSpace names the groups of collection and community roles itself:
 *   COLLECTION_<uuid>_ADMIN, COLLECTION_<uuid>_SUBMIT,
 *   COLLECTION_<uuid>_WORKFLOW_ROLE_<role id from workflow.xml>,
 *   COLLECTION_<uuid>_WORKFLOW_STEP_<1-3> (the old workflow, mapped to the same roles),
 *   COLLECTION_<uuid>_ITEM_DEFAULT_READ, COLLECTION_<uuid>_BITSTREAM_DEFAULT_READ,
 *   COMMUNITY_<uuid>_ADMIN,
 * plus the permanent groups Administrator and Anonymous, and repository-wide
 * workflow role groups named after the role (ReviewManagers).
 * These functions turn such a name into the place the role applies to and
 * the role itself, so the page can show the collection's name and what the
 * role allows instead of the UUID.
 */
import {
  getCollectionPageRoute,
  getCommunityPageRoute,
} from '@dspace/core/router/utils/dso-route.utils';

/** Where a role applies. */
export type GroupRoleScope = 'collection' | 'community' | 'repository' | 'group';

/** Roles with their own label and description (i18n group-role.role.<key>). */
export const GROUP_ROLE_KEYS = [
  'site-admin',
  'community-admin',
  'collection-admin',
  'submitter',
  'reviewer',
  'editor',
  'finaleditor',
  'scorereviewers',
  'reviewmanagers',
  'workflow',
  'item-read',
  'bitstream-read',
  'anonymous',
  'special',
  'group',
] as const;
export type GroupRoleKey = typeof GROUP_ROLE_KEYS[number];

export interface GroupRole {
  scope: GroupRoleScope;
  role: GroupRoleKey;
  /** collection or community the role belongs to */
  uuid?: string;
  /** workflow role id from workflow.xml when it has no label of its own */
  workflowRole?: string;
}

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const ROLE_GROUP = new RegExp(`^(COLLECTION|COMMUNITY)_(${UUID})_(.+)$`, 'i');
/** the steps of the old workflow became these roles (CollectionRoleService.LEGACY_WORKFLOW_STEP*_NAME) */
const LEGACY_STEPS: Record<string, GroupRoleKey> = { 1: 'reviewer', 2: 'editor', 3: 'finaleditor' };
const WORKFLOW_ROLES: Record<string, GroupRoleKey> = {
  reviewer: 'reviewer',
  editor: 'editor',
  finaleditor: 'finaleditor',
  scorereviewers: 'scorereviewers',
  reviewmanagers: 'reviewmanagers',
};

/** What a group's name says about the role it gives. */
export function parseGroupRole(name: string | undefined | null, special = false): GroupRole {
  const text = (name ?? '').trim();
  if (special) {
    return { scope: 'group', role: 'special' };
  }
  const m = ROLE_GROUP.exec(text);
  if (m) {
    const scope: GroupRoleScope = m[1].toUpperCase() === 'COMMUNITY' ? 'community' : 'collection';
    const uuid = m[2].toLowerCase();
    const suffix = m[3];
    const upper = suffix.toUpperCase();
    if (upper === 'ADMIN') {
      return { scope, uuid, role: scope === 'community' ? 'community-admin' : 'collection-admin' };
    }
    if (scope === 'collection') {
      if (upper === 'SUBMIT') {
        return { scope, uuid, role: 'submitter' };
      }
      if (upper === 'ITEM_DEFAULT_READ' || upper === 'DEFAULT_ITEM_READ') {
        return { scope, uuid, role: 'item-read' };
      }
      if (upper === 'BITSTREAM_DEFAULT_READ' || upper === 'DEFAULT_BITSTREAM_READ') {
        return { scope, uuid, role: 'bitstream-read' };
      }
      const step = /^WORKFLOW_STEP_(\d+)$/i.exec(suffix);
      if (step && LEGACY_STEPS[step[1]]) {
        return { scope, uuid, role: LEGACY_STEPS[step[1]] };
      }
      const role = /^WORKFLOW_ROLE_(.+)$/i.exec(suffix);
      if (role) {
        const known = WORKFLOW_ROLES[role[1].toLowerCase()];
        return known ? { scope, uuid, role: known } : { scope, uuid, role: 'workflow', workflowRole: role[1] };
      }
    }
    // a name of this shape DSpace does not create: show it as a plain group
    return { scope: 'group', role: 'group' };
  }
  if (text === 'Administrator') {
    return { scope: 'repository', role: 'site-admin' };
  }
  if (text === 'Anonymous') {
    return { scope: 'repository', role: 'anonymous' };
  }
  if (text.toLowerCase() === 'reviewmanagers') {
    return { scope: 'repository', role: 'reviewmanagers' };
  }
  return { scope: 'group', role: 'group' };
}

/**
 * Whether a group's name is one DSpace gives a role group (collection or
 * community roles, Administrator, Anonymous, ReviewManagers), so a readable
 * role can be shown in place of the name.
 */
export function isRoleGroup(name: string | undefined | null): boolean {
  return parseGroupRole(name).role !== 'group';
}

/** One row of the table. */
export interface GroupRoleRow extends GroupRole {
  /** the group's own name, shown for plain groups and as a hint */
  groupName: string;
  /** name of the collection or community; undefined: still loading or not found */
  where?: string;
  /** the collection or community could not be read (deleted, no access) */
  whereMissing?: boolean;
}

/** Translated texts of a row, as the filter's text search sees them. */
export interface GroupRoleTexts {
  where: string;
  role: string;
  description: string;
}

/** The filter of the table; empty values do not filter. */
export interface GroupRoleFilter {
  text: string;
  scope: GroupRoleScope | '';
  role: GroupRoleKey | '';
}

export const EMPTY_GROUP_ROLE_FILTER: GroupRoleFilter = { text: '', scope: '', role: '' };

/** Lower case without diacritics, so "lodz" finds "Łódź". */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** Whether a row passes the filter; every word of the text must appear somewhere in it. */
export function matches(row: GroupRoleRow, texts: GroupRoleTexts, filter: GroupRoleFilter): boolean {
  if (filter.scope && row.scope !== filter.scope) {
    return false;
  }
  if (filter.role && row.role !== filter.role) {
    return false;
  }
  const words = fold(filter.text).split(/\s+/).filter(Boolean);
  if (!words.length) {
    return true;
  }
  const hay = fold([texts.where, texts.role, texts.description, row.groupName].join(' '));
  return words.every((w) => hay.includes(w));
}

const SCOPE_ORDER: GroupRoleScope[] = ['repository', 'community', 'collection', 'group'];

/** Repository-wide first, then communities, collections and plain groups; by name, then role. */
export function compareRows(a: GroupRoleRow, b: GroupRoleRow, collator: Intl.Collator): number {
  return SCOPE_ORDER.indexOf(a.scope) - SCOPE_ORDER.indexOf(b.scope)
    || collator.compare(a.where ?? a.groupName, b.where ?? b.groupName)
    || GROUP_ROLE_KEYS.indexOf(a.role) - GROUP_ROLE_KEYS.indexOf(b.role)
    || collator.compare(a.groupName, b.groupName);
}

/** The options of a filter menu: only values some row has, in a fixed order. */
export function presentScopes(rows: GroupRoleRow[]): GroupRoleScope[] {
  return SCOPE_ORDER.filter((s) => rows.some((r) => r.scope === s));
}

export function presentRoles(rows: GroupRoleRow[]): GroupRoleKey[] {
  return GROUP_ROLE_KEYS.filter((k) => rows.some((r) => r.role === k));
}

/** Route of the page of a row's collection or community, if it has one. */
export function wherePath(row: GroupRoleRow): string | undefined {
  if (!row.uuid || row.whereMissing) {
    return undefined;
  }
  return row.scope === 'community' ? getCommunityPageRoute(row.uuid) : getCollectionPageRoute(row.uuid);
}

/** The table shows its filter only from this many rows on. */
export const FILTER_FROM_ROWS = 6;
