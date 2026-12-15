import { Config } from './config.interface';

export interface SsrExcludePatterns {
  pattern: string | RegExp;
}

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
   * Whether to enable rendering of search component on SSR
   */
  enableSearchComponent: boolean;

  /**
   * Whether to enable rendering of browse component on SSR
   */
  enableBrowseComponent: boolean;

  /**
   * When set to true, server-side rendered pages served to bots/crawlers (as detected by isbot) are stripped of
   * all Angular <script> tags (except JSON-LD structured data). This way crawlers that execute JavaScript do not
   * bootstrap the application client-side, which avoids additional REST requests to the backend.
   * Defaults to false.
   *
   * Note: content that is only rendered client-side (e.g. the search and browse components, when
   * enableSearchComponent / enableBrowseComponent are disabled) is then no longer visible to crawlers.
   */
  stripScriptsForBots: boolean;
}
