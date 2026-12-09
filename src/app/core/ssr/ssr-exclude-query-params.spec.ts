import { hasQueryParamExcludedFromSsr } from './ssr-exclude-query-params';

describe('hasQueryParamExcludedFromSsr', () => {
  const patterns: RegExp[] = [/^f\./, /^spc\./, /^view$/];

  it('should be false for a request without query parameters', () => {
    expect(hasQueryParamExcludedFromSsr({}, patterns)).toBeFalse();
    expect(hasQueryParamExcludedFromSsr(undefined, patterns)).toBeFalse();
  });

  it('should be true for search filter parameters', () => {
    expect(hasQueryParamExcludedFromSsr({ 'f.author': 'foo,equals' }, patterns)).toBeTrue();
  });

  it('should be true for search pagination and sort parameters', () => {
    expect(hasQueryParamExcludedFromSsr({ 'spc.page': '2' }, patterns)).toBeTrue();
    expect(hasQueryParamExcludedFromSsr({ 'spc.sf': 'dc.title', 'spc.sd': 'ASC' }, patterns)).toBeTrue();
  });

  it('should be true for the search view mode parameter', () => {
    expect(hasQueryParamExcludedFromSsr({ view: 'grid' }, patterns)).toBeTrue();
  });

  it('should be true when only one of several parameters matches', () => {
    expect(hasQueryParamExcludedFromSsr({ tab: 'publications', 'spc.page': '1' }, patterns)).toBeTrue();
  });

  it('should be false for parameters that match no pattern', () => {
    expect(hasQueryParamExcludedFromSsr({ tab: 'publications', preview: '1', viewer: 'x' }, patterns)).toBeFalse();
  });

  it('should match on the parameter name, not on its value', () => {
    expect(hasQueryParamExcludedFromSsr({ tab: 'spc.page' }, patterns)).toBeFalse();
  });

  it('should be false when no patterns are configured', () => {
    expect(hasQueryParamExcludedFromSsr({ 'spc.page': '2' }, [])).toBeFalse();
  });
});
