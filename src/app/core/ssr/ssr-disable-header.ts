/**
 * Check whether a request asks for server-side rendering to be skipped, by means of the request header
 * configured in `ssr.disableHeader`. A reverse proxy or CDN in front of the UI can add this header to decide per
 * request which clients get a server-side rendered page.
 *
 * Only the value "false" disables SSR. The header can never enable SSR for a request that would not get it otherwise,
 * so a client that sends the header itself only gets the (cheaper) client-side rendered page.
 *
 * @param headerName  the configured header name (`ssr.disableHeader`); empty or undefined disables this check
 * @param headerValue the value of that header in the request, if any
 * @returns true if SSR has to be skipped for this request
 */
export function isSsrDisabledByHeader(headerName: string, headerValue: string | string[]): boolean {
  if (!headerName || headerValue === undefined || headerValue === null) {
    return false;
  }
  const values: string[] = Array.isArray(headerValue) ? headerValue : [headerValue];
  return values.some((value: string) => `${value}`.trim().toLowerCase() === 'false');
}
