/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */

/**
 * Matches query parameters that only change the order or presentation of a list,
 * or filter it: {paginationId}.sf (sort field), {paginationId}.sd (sort direction),
 * {paginationId}.rpp (page size), view (view mode) and f.{filterName} (discovery filters).
 *
 * Not matched (on purpose): {paginationId}.page, value, startsWith, query, scope.
 */
const LIST_VARIANT_PARAM_REGEX = /^(?:.+\.(?:sf|sd|rpp)|view|f\..+)$/;

/**
 * Checks whether the given URL is a variant of a list (search, browse, community/collection
 * or entity page) that should not be indexed by search engines, i.e. whether its query string
 * contains at least one parameter for sorting, page size, view mode or discovery filters.
 *
 * @param url the requested URL (path and query string), e.g. req.originalUrl
 * @returns true if the URL is a list variant, false otherwise
 */
export function isListVariant(url: string): boolean {
  const queryStart = url.indexOf('?');
  if (queryStart < 0) {
    return false;
  }
  const params = new URLSearchParams(url.substring(queryStart + 1));
  for (const key of params.keys()) {
    if (LIST_VARIANT_PARAM_REGEX.test(key)) {
      return true;
    }
  }
  return false;
}
