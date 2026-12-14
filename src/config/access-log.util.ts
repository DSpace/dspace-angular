import { AccessLogSkip } from './ui-server-config.interface';

/**
 * Whether a finished request should be left out of the access log written by the Node server.
 * Requests that failed (status 400 or higher) are never left out.
 *
 * @param skip  the configured "ui.accessLog.skip" value
 * @param req   the request (only its URL is used)
 * @param res   the response (only its status code is used)
 */
export const isExcludedFromAccessLog = (
  skip: AccessLogSkip,
  req: { originalUrl?: string, url?: string },
  res: { statusCode: number },
): boolean => {
  if (res.statusCode >= 400) {
    // failed requests are always logged
    return false;
  }
  switch (skip) {
    case 'success':
      return true;
    case 'static': {
      const path: string = (req.originalUrl || req.url || '').split('?')[0];
      // a file extension in the last path segment (assets, bundles, robots.txt, ...) or the health check
      return /\.[^/.]+$/.test(path) || path.endsWith('/app/health');
    }
    default:
      return false;
  }
};
