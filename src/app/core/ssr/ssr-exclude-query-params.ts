/**
 * Check whether a request has a query parameter whose name matches one of the configured
 * `ssr.excludeQueryParamPatterns`. Such requests are not rendered on the server: they get the same
 * page as the URL without those parameters, as the components that read them (e.g. the search embedded
 * in item/entity pages) are not rendered on the server by default.
 *
 * @param query    the parsed query string of the request (e.g. `req.query`)
 * @param patterns the compiled `ssr.excludeQueryParamPatterns`
 * @returns true if at least one query parameter name matches at least one pattern
 */
export function hasQueryParamExcludedFromSsr(query: Record<string, unknown>, patterns: RegExp[]): boolean {
  if (patterns.length === 0) {
    return false;
  }
  return Object.keys(query ?? {}).some((name: string) => patterns.some((regex: RegExp) => regex.test(name)));
}
