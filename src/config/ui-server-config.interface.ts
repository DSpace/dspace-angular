import { ServerConfig } from './server-config.interface';

/**
 * Server configuration related to the UI.
 */
export class UIServerConfig extends ServerConfig {

  // rateLimiter is used to limit the amount of requests a user is allowed make in an amount of time, in order to prevent overloading the server
  rateLimiter?: {
    windowMs: number;
    limit: number;
    ipv6Subnet: number;
  };

  // Trust X-FORWARDED-* headers from proxies
  useProxies: boolean;

  // Settings for the HTTP access log written by the Node server (see https://github.com/expressjs/morgan)
  accessLog?: {
    // A predefined morgan format name ("dev", "combined", "common", "short", "tiny") or a custom format string
    format: string;
    // Which requests to leave out of the access log
    skip: AccessLogSkip;
  };
}

/**
 * Which requests to leave out of the access log:
 * - none: log every request
 * - static: skip successful requests for static files (anything with a file extension) and for the health check
 * - success: skip every request that completed with a status below 400
 * - all: disable the access log
 */
export type AccessLogSkip = 'none' | 'static' | 'success' | 'all';
