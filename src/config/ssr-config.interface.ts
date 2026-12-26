import { Config } from './config.interface';

export interface SsrExcludePatterns {
  pattern: string | RegExp;
}

/**
 * Where the `excludePathPatterns` are enforced:
 * - 'server': server.ts serves the plain CSR index.html before Angular is bootstrapped. Cheapest, but always responds
 *   with a 200, even for paths that don't exist.
 * - 'router': the clientOnlyGuard blocks the matched route during SSR. Angular is still bootstrapped, but the router
 *   is involved, so unknown paths still fall through to the 404 page and return a proper status code.
 */
export type SsrExcludeStrategy = 'server' | 'router';

export interface SSRConfig extends Config {
  /**
   * A boolean flag indicating whether the SSR configuration is enabled
   * Defaults to true.
   */
  enabled: boolean;

  /**
   * Enable request performance profiling data collection and printing the results in the server console.
   * Defaults to false.
   */
  enablePerformanceProfiler: boolean;

  /**
   * When set to true, reduce render blocking requests by inlining critical CSS.
   * Determining which styles are critical can be an expensive operation;
   * this option can be disabled to boost server performance at the expense of loading smoothness.
   * For improved SSR performance, DSpace defaults this to false (disabled).
   */
  inlineCriticalCss: boolean;

  /**
   * Enable state transfer from the server-side application to the client-side application.
   * Defaults to true.
   *
   * Note: When using an external application cache layer, it's recommended not to transfer the state to avoid caching it.
   * Disabling it ensures that dynamic state information is not inadvertently cached, which can improve security and
   * ensure that users always use the most up-to-date state.
   */
  transferState: boolean;

  /**
   * When a different REST base URL is used for the server-side application, the generated state contains references to
   * REST resources with the internal URL configured. By default, these internal URLs are replaced with public URLs.
   * Disable this setting to avoid URL replacement during SSR. In this the state is not transferred to avoid security issues.
   */
  replaceRestUrl: boolean;

  /**
   * Patterns to be used as regexes to match url's path and check if SSR is disabled for it.
   */
  excludePathPatterns:  SsrExcludePatterns[];

  /**
   * Where the `excludePathPatterns` are enforced, see {@link SsrExcludeStrategy}.
   * Defaults to 'server'.
   *
   * NOTE: with 'router', every excluded request still bootstraps Angular on the server (more CPU and a much larger
   * response than the plain CSR shell), so it is more expensive than 'server'. Excluded paths are not stored in the
   * SSR bot/anonymous caches.
   */
  excludePathStrategy?: SsrExcludeStrategy;

  /**
   * Whether to enable rendering of search component on SSR
   */
  enableSearchComponent: boolean;

  /**
   * Whether to enable rendering of browse component on SSR
   */
  enableBrowseComponent: boolean;
}
