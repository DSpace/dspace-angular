import {
  compareRows,
  EMPTY_GROUP_ROLE_FILTER,
  fold,
  GroupRoleRow,
  GroupRoleTexts,
  isRoleGroup,
  matches,
  parseGroupRole,
  presentRoles,
  presentScopes,
  wherePath,
} from './group-role.utils';

const COL = '282164f5-d325-4740-8dd1-fa4d6d3e7200';
const COM = '9a3e1c0b-55aa-4f1e-9b7c-0123456789ab';

const row = (name: string, where?: string): GroupRoleRow => ({ ...parseGroupRole(name), groupName: name, where });
const texts = (r: GroupRoleRow, role: string, description = ''): GroupRoleTexts => ({ where: r.where ?? '', role, description });

describe('group-role.utils', () => {

  describe('isRoleGroup', () => {
    it('should tell role groups from other groups', () => {
      expect(isRoleGroup('COLLECTION_282164f5-d325-4740-8dd1-fa4d6d3e7200_ADMIN')).toBeTrue();
      expect(isRoleGroup('COMMUNITY_282164f5-d325-4740-8dd1-fa4d6d3e7200_ADMIN')).toBeTrue();
      expect(isRoleGroup('Administrator')).toBeTrue();
      expect(isRoleGroup('Anonymous')).toBeTrue();
      expect(isRoleGroup('Librarians')).toBeFalse();
      expect(isRoleGroup('COLLECTION_282164f5-d325-4740-8dd1-fa4d6d3e7200_SOMETHING')).toBeFalse();
      expect(isRoleGroup(undefined)).toBeFalse();
    });
  });

  describe('parseGroupRole', () => {
    it('should recognise collection and community administrators', () => {
      expect(parseGroupRole(`COLLECTION_${COL}_ADMIN`)).toEqual({ scope: 'collection', uuid: COL, role: 'collection-admin' });
      expect(parseGroupRole(`COMMUNITY_${COM}_ADMIN`)).toEqual({ scope: 'community', uuid: COM, role: 'community-admin' });
    });

    it('should recognise submitters and default read groups', () => {
      expect(parseGroupRole(`COLLECTION_${COL}_SUBMIT`).role).toBe('submitter');
      expect(parseGroupRole(`COLLECTION_${COL}_ITEM_DEFAULT_READ`).role).toBe('item-read');
      expect(parseGroupRole(`COLLECTION_${COL}_BITSTREAM_DEFAULT_READ`).role).toBe('bitstream-read');
      expect(parseGroupRole(`COLLECTION_${COL}_DEFAULT_ITEM_READ`).role).toBe('item-read');
    });

    it('should recognise the workflow roles and the steps of the old workflow', () => {
      expect(parseGroupRole(`COLLECTION_${COL}_WORKFLOW_ROLE_reviewer`).role).toBe('reviewer');
      expect(parseGroupRole(`COLLECTION_${COL}_WORKFLOW_ROLE_editor`).role).toBe('editor');
      expect(parseGroupRole(`COLLECTION_${COL}_WORKFLOW_ROLE_finaleditor`).role).toBe('finaleditor');
      expect(parseGroupRole(`COLLECTION_${COL}_WORKFLOW_ROLE_scorereviewers`).role).toBe('scorereviewers');
      expect(parseGroupRole(`COLLECTION_${COL}_WORKFLOW_STEP_1`).role).toBe('reviewer');
      expect(parseGroupRole(`COLLECTION_${COL}_WORKFLOW_STEP_2`).role).toBe('editor');
      expect(parseGroupRole(`COLLECTION_${COL}_WORKFLOW_STEP_3`).role).toBe('finaleditor');
    });

    it('should keep the id of a workflow role it does not know', () => {
      expect(parseGroupRole(`COLLECTION_${COL}_WORKFLOW_ROLE_dean`))
        .toEqual({ scope: 'collection', uuid: COL, role: 'workflow', workflowRole: 'dean' });
    });

    it('should match the UUID in any case and keep it in lower case', () => {
      expect(parseGroupRole(`collection_${COL.toUpperCase()}_submit`).uuid).toBe(COL);
    });

    it('should recognise permanent and repository-wide groups', () => {
      expect(parseGroupRole('Administrator')).toEqual({ scope: 'repository', role: 'site-admin' });
      expect(parseGroupRole('Anonymous')).toEqual({ scope: 'repository', role: 'anonymous' });
      expect(parseGroupRole('ReviewManagers')).toEqual({ scope: 'repository', role: 'reviewmanagers' });
    });

    it('should treat any other name as a plain group', () => {
      for (const name of ['Librarians', '', undefined, null, `COLLECTION_${COL}_SOMETHING`, `COMMUNITY_${COM}_SUBMIT`, 'COLLECTION_12_ADMIN']) {
        expect(parseGroupRole(name)).toEqual({ scope: 'group', role: 'group' });
      }
    });

    it('should mark special groups whatever their name', () => {
      expect(parseGroupRole('Administrator', true)).toEqual({ scope: 'group', role: 'special' });
    });
  });

  describe('matches', () => {
    const r = row(`COLLECTION_${COL}_SUBMIT`, 'Theses – Łódź');
    const t = texts(r, 'Submitter', 'Can add new items');

    it('should let every row pass an empty filter', () => {
      expect(matches(r, t, EMPTY_GROUP_ROLE_FILTER)).toBeTrue();
    });

    it('should need every word of the text, in any column, ignoring case and diacritics', () => {
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, text: 'lodz thes' })).toBeTrue();
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, text: 'SUBMITTER' })).toBeTrue();
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, text: 'new items' })).toBeTrue();
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, text: 'lodz reviewer' })).toBeFalse();
    });

    it('should find the group name too', () => {
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, text: COL.slice(0, 8) })).toBeTrue();
    });

    it('should filter by scope and role', () => {
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, scope: 'collection' })).toBeTrue();
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, scope: 'community' })).toBeFalse();
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, role: 'submitter' })).toBeTrue();
      expect(matches(r, t, { ...EMPTY_GROUP_ROLE_FILTER, role: 'reviewer' })).toBeFalse();
    });

    it('should fold Polish and other diacritics', () => {
      expect(fold('ŁÓDŹ Żółć')).toBe('lodz zolc');
    });
  });

  describe('order and filter options', () => {
    const collator = new Intl.Collator('pl', { sensitivity: 'base', numeric: true });
    const rows = [
      row('Librarians'),
      row(`COLLECTION_${COL}_WORKFLOW_ROLE_reviewer`, 'Articles'),
      row(`COLLECTION_${COL}_SUBMIT`, 'Articles'),
      row(`COLLECTION_${COM}_SUBMIT`, 'Łąki'),
      row(`COLLECTION_${COM.replace('9', '8')}_SUBMIT`, 'Lasy'),
      row(`COMMUNITY_${COM}_ADMIN`, 'Faculty'),
      row('Administrator'),
    ];

    it('should sort the repository first, then communities, collections by name and plain groups', () => {
      const sorted = [...rows].sort((a, b) => compareRows(a, b, collator));
      expect(sorted.map((r) => `${r.where ?? r.groupName}/${r.role}`)).toEqual([
        'Administrator/site-admin',
        'Faculty/community-admin',
        'Articles/submitter',
        'Articles/reviewer',
        'Lasy/submitter',
        'Łąki/submitter',
        'Librarians/group',
      ]);
    });

    it('should offer only the scopes and roles the rows have', () => {
      expect(presentScopes(rows)).toEqual(['repository', 'community', 'collection', 'group']);
      expect(presentScopes([rows[2]])).toEqual(['collection']);
      expect(presentRoles(rows)).toEqual(['site-admin', 'community-admin', 'submitter', 'reviewer', 'group']);
    });
  });

  describe('wherePath', () => {
    it('should link collections and communities, but not missing objects or plain groups', () => {
      expect(wherePath(row(`COLLECTION_${COL}_SUBMIT`, 'X'))).toBe(`/collections/${COL}`);
      expect(wherePath(row(`COMMUNITY_${COM}_ADMIN`, 'X'))).toBe(`/communities/${COM}`);
      expect(wherePath({ ...row(`COLLECTION_${COL}_SUBMIT`), whereMissing: true })).toBeUndefined();
      expect(wherePath(row('Librarians'))).toBeUndefined();
      expect(wherePath(row('Administrator'))).toBeUndefined();
    });
  });
});
