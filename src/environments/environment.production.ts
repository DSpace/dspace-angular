import { BuildConfig } from '@dspace/config/build-config.interface';

export const environment: Partial<BuildConfig> = {
  production: true,

  // Angular SSR (Server Side Rendering) settings
  ssr: {
    // WARNING: Disabling SSR will block major search engine crawlers (like Google Scholar) from indexing your site.
    // Therefore, we highly recommend keeping SSR enabled at all times. However, for better performance, you may choose
    // to minimize the paths that undergo SSR via the "excludePathPatterns" setting below.
    enabled: true,
    enablePerformanceProfiler: false,
    inlineCriticalCss: false,
    transferState: true,
    replaceRestUrl: true,
    // WARNING: changing these settings may impact your Search Engine Optimization (SEO). Any paths listed in "excludedPathPatterns"
    // may NOT be indexable by search engine crawlers (like Google Scholar). For search engine crawlers to fully index your site,
    // this "excludePathPatterns" should NEVER exclude SSR from the homepage, community/collection pages or item/entity pages.
    excludePathPatterns: [
      { pattern: '^/(communities|collections)/[a-fA-F0-9-]{36}/(browse|search)' },
      { pattern: '^/browse/' },
      { pattern: '^/search' },
      { pattern: '^/community-list$' },
      { pattern: '^/statistics/?' },
      { pattern: '^/admin/' },
      { pattern: '^/processes/?' },
      { pattern: '^/notifications/' },
      { pattern: '^/access-control/' },
      { pattern: '^/health$' },
    ],
    // Names of query parameters for which SSR is skipped, whatever the path. By default these are the parameters of
    // the search that is embedded in other pages (like item/entity pages). That search is not rendered on the server
    // (see "enableSearchComponent"), so every combination of these parameters would be rendered (and cached) as a
    // separate copy of the same page.
    excludeQueryParamPatterns: [
      { pattern: '^f\\.' },
      { pattern: '^spc\\.' },
      { pattern: '^view$' },
    ],
    enableSearchComponent: false,
    enableBrowseComponent: false,
  },
};
