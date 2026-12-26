import {
  allKeys,
  buildTree,
  countPlaces,
  filterTree,
  findNode,
  flattenTree,
  GroupPlace,
  isFiltering,
  listRows,
  suggest,
  TreeNode,
} from './groups-tree.utils';

const FAC = 'd3ca56b6-dcf8-40ad-be18-51a57671eef0';
const SUB = '11111111-2222-4333-8444-555555555555';
const THESES = 'dcee0387-623f-4747-b3b6-947bd2d09da4';
const ART = 'b1c757c9-7473-4acf-b144-af5a58e998f4';
const GONE = '99999999-9999-4999-8999-999999999999';

const collator = new Intl.Collator('en');
const g = (id: string, name: string) => ({ id, name });
const places = new Map<string, GroupPlace>([
  [FAC, { uuid: FAC, type: 'community', name: 'Faculty of Medicine' }],
  [SUB, { uuid: SUB, type: 'community', name: 'Department of Łódź', parent: FAC }],
  [THESES, { uuid: THESES, type: 'collection', name: 'Theses', parent: SUB }],
  [ART, { uuid: ART, type: 'collection', name: 'Articles', parent: FAC }],
]);
const groups = [
  g('g1', `COLLECTION_${THESES}_WORKFLOW_ROLE_editor`),
  g('g2', `COLLECTION_${THESES}_SUBMIT`),
  g('g3', `COMMUNITY_${FAC}_ADMIN`),
  g('g4', `COLLECTION_${ART}_SUBMIT`),
  g('g5', 'Librarians'),
  g('g6', 'Administrator'),
  g('g7', `COLLECTION_${GONE}_SUBMIT`),
];
const roleText = (e) => e.role.role;
const label = (n: TreeNode) => n.name || n.kind;

describe('groups-tree.utils', () => {
  const tree = buildTree(groups, places, collator);

  it('should put the repository first, then communities, missing places and other groups', () => {
    expect(tree.map((n) => n.kind)).toEqual(['repository', 'community', 'missing', 'other']);
    expect(tree[0].groups.map((e) => e.group.id)).toEqual(['g6']);
    expect(tree[3].groups.map((e) => e.group.id)).toEqual(['g5']);
    expect(tree[2].uuid).toBe(GONE);
  });

  it('should nest sub-communities and collections, communities first', () => {
    const fac = tree[1];
    expect(fac.name).toBe('Faculty of Medicine');
    expect(fac.groups.map((e) => e.group.id)).toEqual(['g3']);
    expect(fac.children.map((n) => n.name)).toEqual(['Department of Łódź', 'Articles']);
    expect(fac.children[0].children[0].name).toBe('Theses');
    expect(fac.total).toBe(4);
  });

  it('should sort the groups of a place by role', () => {
    const theses = tree[1].children[0].children[0];
    expect(theses.groups.map((e) => e.role.role)).toEqual(['submitter', 'editor']);
  });

  it('should count places and list every key', () => {
    expect(countPlaces(tree)).toBe(5);
    expect(allKeys(tree)).toContain(THESES);
  });

  it('should filter by id or group name', () => {
    const kept = filterTree(tree, { id: 'g4', name: '' }, roleText, label);
    expect(kept.length).toBe(1);
    expect(kept[0].children.map((n) => n.name)).toEqual(['Articles']);
    expect(filterTree(tree, { id: THESES.slice(0, 8), name: '' }, roleText, label)[0].total).toBe(2);
  });

  it('should filter by the names of the places above a group, without diacritics', () => {
    const kept = filterTree(tree, { id: '', name: 'lodz' }, roleText, label);
    expect(kept[0].total).toBe(2);
    const editor = filterTree(tree, { id: '', name: 'theses editor' }, roleText, label);
    expect(editor[0].total).toBe(1);
  });

  it('should tell when a filter is set', () => {
    expect(isFiltering({ id: ' ', name: '' })).toBeFalse();
    expect(isFiltering({ id: '', name: 'x' })).toBeTrue();
  });

  it('should list rows of expanded nodes only, up to the limit', () => {
    const collapsed = flattenTree(tree, () => false, 100);
    expect(collapsed.rows.length).toBe(4);
    const open = flattenTree(tree, () => true, 100);
    expect(open.rows.filter((r) => r.type === 'group').length).toBe(7);
    const limited = flattenTree(tree, () => true, 2);
    expect(limited.rows.filter((r) => r.type === 'group').length).toBe(2);
    expect(limited.more).toBeTrue();
  });

  it('should keep a picked place with the places below it', () => {
    const kept = filterTree(tree, { id: '', name: '', place: SUB }, roleText, label);
    expect(kept.length).toBe(1);
    expect(kept[0].groups.length).toBe(0);
    expect(kept[0].total).toBe(2);
    expect(filterTree(tree, { id: '', name: '', place: FAC }, roleText, label)[0].total).toBe(4);
  });

  it('should keep a picked role only', () => {
    const kept = filterTree(tree, { id: '', name: '', role: 'submitter' }, roleText, label);
    expect(kept.reduce((n, node) => n + node.total, 0)).toBe(3);
    expect(isFiltering({ id: '', name: '', role: 'submitter' })).toBeTrue();
  });

  it('should list the groups with the places above them', () => {
    const { rows } = listRows(tree, 100);
    expect(rows.length).toBe(7);
    const editor = rows.find((r) => r.type === 'group' && r.entry.group.id === 'g1');
    expect(editor.type === 'group' && editor.path.map((n) => n.name)).toEqual(['Faculty of Medicine', 'Department of Łódź', 'Theses']);
  });

  it('should suggest roles and places with the places above them', () => {
    const roleLabel = (r: string) => r;
    const theses = suggest(tree, 'thes', label, roleLabel);
    expect(theses.length).toBe(1);
    expect(theses[0].kind === 'place' && theses[0].path.map((n) => n.name)).toEqual(['Faculty of Medicine', 'Department of Łódź']);
    expect(suggest(tree, 'lodz', label, roleLabel).length).toBe(1);
    expect(suggest(tree, 'edit', label, roleLabel)).toEqual([{ kind: 'role', role: 'editor' }]);
    expect(suggest(tree, '', label, roleLabel)).toEqual([]);
    expect(suggest(tree, 'a', label, roleLabel, 2).length).toBe(2);
  });

  it('should find a node anywhere in the tree', () => {
    expect(findNode(tree, THESES).name).toBe('Theses');
    expect(findNode(tree, 'nope')).toBeUndefined();
  });
});
