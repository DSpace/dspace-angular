/**
 * The groups of the repository arranged by where they apply: the whole
 * repository, the community tree with its collections, and the other groups.
 * Pure functions; GroupsTreeComponent loads the groups and the places.
 */
import {
  fold,
  GROUP_ROLE_KEYS,
  GroupRole,
  GroupRoleKey,
  parseGroupRole,
} from '../../../shared/group-role/group-role.utils';

/** A community or collection that groups belong to. */
export interface GroupPlace {
  uuid: string;
  type: 'community' | 'collection';
  name: string;
  /** uuid of the parent community; none for a top community */
  parent?: string;
}

/** The parts of a group the tree uses. */
export interface TreeGroupSource {
  id: string;
  name: string;
}

export interface TreeGroup<G extends TreeGroupSource = TreeGroupSource> {
  group: G;
  role: GroupRole;
}

export type TreeNodeKind = 'repository' | 'community' | 'collection' | 'missing' | 'other';

export interface TreeNode<G extends TreeGroupSource = TreeGroupSource> {
  /** stable key: the uuid of a place, or the kind for the fixed nodes */
  key: string;
  kind: TreeNodeKind;
  uuid?: string;
  /** a place's name; empty for the fixed nodes (their label is translated) */
  name: string;
  groups: TreeGroup<G>[];
  children: TreeNode<G>[];
  /** groups in this node and below */
  total: number;
}

/** One line of the table. */
export type TreeRow<G extends TreeGroupSource = TreeGroupSource> =
  | { type: 'node'; node: TreeNode<G>; depth: number; expanded: boolean }
  | { type: 'group'; entry: TreeGroup<G>; depth: number; path: TreeNode<G>[] };

export interface TreeFilter {
  /** matched against the group's id and its own name */
  id: string;
  /** matched against the role, the group's name and the names of its places */
  name: string;
  /** a community or collection picked from the suggestions: its groups and those below it */
  place?: string;
  /** a role picked from the suggestions */
  role?: GroupRoleKey;
}

export const EMPTY_TREE_FILTER: TreeFilter = { id: '', name: '' };

/** What the name filter suggests as you type: a place, or a role. */
export type TreeSuggestion =
  | { kind: 'place'; node: TreeNode<any>; path: TreeNode<any>[] }
  | { kind: 'role'; role: GroupRoleKey };

/** The texts of a group the name filter searches, besides its places. */
export type RoleText = (entry: TreeGroup) => string;

function sortGroups<G extends TreeGroupSource>(groups: TreeGroup<G>[], collator: Intl.Collator): void {
  groups.sort((a, b) => GROUP_ROLE_KEYS.indexOf(a.role.role) - GROUP_ROLE_KEYS.indexOf(b.role.role)
    || collator.compare(a.group.name, b.group.name));
}

function sortNodes<G extends TreeGroupSource>(nodes: TreeNode<G>[], collator: Intl.Collator): void {
  const order: TreeNodeKind[] = ['repository', 'community', 'collection', 'missing', 'other'];
  nodes.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || collator.compare(a.name, b.name));
  nodes.forEach((n) => {
    sortGroups(n.groups, collator);
    sortNodes(n.children, collator);
  });
}

function countTotals(node: TreeNode<any>): number {
  node.total = node.groups.length + node.children.reduce((sum, c) => sum + countTotals(c), 0);
  return node.total;
}

/**
 * The tree of the groups. A place that could not be read (deleted, no
 * access) gets a node of its own at the top, kind 'missing'; a place whose
 * parent is not known is shown at the top too.
 */
export function buildTree<G extends TreeGroupSource>(
  groups: G[],
  places: Map<string, GroupPlace>,
  collator: Intl.Collator,
): TreeNode<G>[] {
  const roots: TreeNode<G>[] = [];
  const nodes = new Map<string, TreeNode<G>>();
  const fixed = (kind: 'repository' | 'other'): TreeNode<G> => {
    let node = nodes.get(kind);
    if (!node) {
      node = { key: kind, kind, name: '', groups: [], children: [], total: 0 };
      nodes.set(kind, node);
      roots.push(node);
    }
    return node;
  };
  const placeNode = (uuid: string): TreeNode<G> => {
    let node = nodes.get(uuid);
    if (node) {
      return node;
    }
    const place = places.get(uuid);
    node = place
      ? { key: uuid, kind: place.type, uuid, name: place.name, groups: [], children: [], total: 0 }
      : { key: uuid, kind: 'missing', uuid, name: '', groups: [], children: [], total: 0 };
    nodes.set(uuid, node);
    if (place?.parent && place.parent !== uuid) {
      placeNode(place.parent).children.push(node);
    } else {
      roots.push(node);
    }
    return node;
  };
  for (const group of groups) {
    const role = parseGroupRole(group.name);
    const entry: TreeGroup<G> = { group, role };
    if (role.uuid) {
      placeNode(role.uuid).groups.push(entry);
    } else if (role.scope === 'repository') {
      fixed('repository').groups.push(entry);
    } else {
      fixed('other').groups.push(entry);
    }
  }
  sortNodes(roots, collator);
  roots.forEach(countTotals);
  return roots;
}

function words(text: string): string[] {
  return fold(text).split(/\s+/).filter(Boolean);
}

/** Whether any filter is set. */
export function isFiltering(filter: TreeFilter): boolean {
  return words(filter.id).length > 0 || words(filter.name).length > 0 || !!filter.place || !!filter.role;
}

/**
 * The tree with only the groups that pass the filter, and the places above
 * them. The name filter also searches the names of a group's places, so
 * "theses" keeps every group of the Theses collection.
 */
export function filterTree<G extends TreeGroupSource>(
  nodes: TreeNode<G>[],
  filter: TreeFilter,
  roleText: RoleText,
  nodeLabel: (node: TreeNode<G>) => string,
): TreeNode<G>[] {
  const idWords = words(filter.id);
  const nameWords = words(filter.name);
  const walk = (list: TreeNode<G>[], path: string, inPlace: boolean): TreeNode<G>[] => list
    .map((node) => {
      const here = `${path} ${fold(nodeLabel(node))}`;
      const placed = inPlace || !filter.place || node.uuid === filter.place;
      const groups = !placed ? [] : node.groups.filter((entry) => {
        if (filter.role && entry.role.role !== filter.role) {
          return false;
        }
        const id = fold(`${entry.group.id} ${entry.group.name}`);
        const name = `${here} ${fold(roleText(entry))} ${fold(entry.group.name)}`;
        return idWords.every((w) => id.includes(w)) && nameWords.every((w) => name.includes(w));
      });
      const children = walk(node.children, here, placed);
      const kept: TreeNode<G> = { ...node, groups, children, total: 0 };
      countTotals(kept);
      return kept;
    })
    .filter((node) => node.total > 0);
  return walk(nodes, '', false);
}

/**
 * The rows of the table: a node, then (when it is expanded) its groups and
 * its child nodes. At most `limit` group rows; `more` tells whether some
 * were left out.
 */
export function flattenTree<G extends TreeGroupSource>(
  nodes: TreeNode<G>[],
  isExpanded: (node: TreeNode<G>) => boolean,
  limit: number,
): { rows: TreeRow<G>[]; more: boolean } {
  const rows: TreeRow<G>[] = [];
  let shown = 0;
  let more = false;
  const walk = (list: TreeNode<G>[], depth: number, above: TreeNode<G>[]) => {
    for (const node of list) {
      const expanded = isExpanded(node);
      const path = [...above, node];
      rows.push({ type: 'node', node, depth, expanded });
      if (!expanded) {
        continue;
      }
      for (const entry of node.groups) {
        if (shown >= limit) {
          more = true;
          return;
        }
        rows.push({ type: 'group', entry, depth: depth + 1, path });
        shown++;
      }
      walk(node.children, depth + 1, path);
      if (more) {
        return;
      }
    }
  };
  walk(nodes, 0, []);
  return { rows, more };
}

/** The group rows only, in the order of the tree, for the list view. */
export function listRows<G extends TreeGroupSource>(
  nodes: TreeNode<G>[],
  limit: number,
): { rows: TreeRow<G>[]; more: boolean } {
  const { rows, more } = flattenTree(nodes, () => true, limit);
  return {
    rows: rows.filter((r) => r.type === 'group').map((r) => ({ ...r, depth: 0 })),
    more,
  };
}

/**
 * Suggestions for the name filter: the places whose name, or a role whose
 * name, contains every word typed; places with the communities above them,
 * so places of the same name can be told apart. At most `max`.
 */
export function suggest(
  nodes: TreeNode<any>[],
  text: string,
  nodeLabel: (node: TreeNode<any>) => string,
  roleLabel: (role: GroupRoleKey) => string,
  max = 10,
): TreeSuggestion[] {
  const typed = words(text);
  if (!typed.length) {
    return [];
  }
  const hit = (label: string) => {
    const hay = fold(label);
    return typed.every((w) => hay.includes(w));
  };
  const roles = new Set<GroupRoleKey>();
  const places: TreeSuggestion[] = [];
  const walk = (list: TreeNode<any>[], above: TreeNode<any>[]) => {
    for (const node of list) {
      node.groups.forEach((e: TreeGroup) => roles.add(e.role.role));
      if (node.uuid && node.kind !== 'missing' && hit(nodeLabel(node))) {
        places.push({ kind: 'place', node, path: above });
      }
      walk(node.children, node.uuid ? [...above, node] : above);
    }
  };
  walk(nodes, []);
  const roleHits: TreeSuggestion[] = GROUP_ROLE_KEYS
    .filter((r) => roles.has(r) && r !== 'group' && hit(roleLabel(r)))
    .map((role) => ({ kind: 'role', role }));
  return [...roleHits, ...places].slice(0, max);
}

/** The node of a place, anywhere in the tree. */
export function findNode<G extends TreeGroupSource>(nodes: TreeNode<G>[], uuid: string): TreeNode<G> | undefined {
  for (const node of nodes) {
    if (node.uuid === uuid) {
      return node;
    }
    const found = findNode(node.children, uuid);
    if (found) {
      return found;
    }
  }
  return undefined;
}

/** Keys of every node, to expand them all. */
export function allKeys(nodes: TreeNode<any>[]): string[] {
  return nodes.flatMap((n) => [n.key, ...allKeys(n.children)]);
}

/** Number of places (communities and collections) in the tree. */
export function countPlaces(nodes: TreeNode<any>[]): number {
  return nodes.reduce((sum, n) => sum + (n.uuid ? 1 : 0) + countPlaces(n.children), 0);
}
