/**
 * *** NOTE ON IMPORTING FROM ANGULAR AND NGUNIVERSAL IN THIS FILE ***
 *
 * If your application uses third-party dependencies, you'll need to
 * either use Webpack or the Angular CLI's `bundleDependencies` feature
 * in order to adequately package them for use on the server without a
 * node_modules directory.
 *
 * However, due to the nature of the CLI's `bundleDependencies`, importing
 * Angular in this file will create a different instance of Angular than
 * the version in the compiled application code. This leads to unavoidable
 * conflicts. Therefore, please do not explicitly import from @angular or
 * @nguniversal in this file. You can export any needed resources
 * from your application's main.server.ts file, as seen below with the
 * import for `ngExpressEngine`.
 */
import 'reflect-metadata';
import 'zone.js/node';

import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { join } from 'node:path';

import { APP_BASE_HREF } from '@angular/common';
import { enableProdMode } from '@angular/core';
import { CommonEngine } from '@angular/ssr/node';
import { TOKENITEM } from '@dspace/core/auth/models/auth-token-info.model';
import { hasValue } from '@dspace/shared/utils/empty.util';
import * as compression from 'compression';
import { renderFile } from 'ejs';
import express from 'express';
import expressStaticGzip from 'express-static-gzip';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { createHttpTerminator } from 'http-terminator';
import { isbot } from 'isbot';
import { LRUCache } from 'lru-cache';
/* eslint-disable import/no-namespace */
import * as morgan from 'morgan';
import { createCertificate } from 'pem';

import {
  canCacheSsrRequest,
  createSsrRefreshContext,
  getRedisCacheKey,
  normalizeSsrCacheLanguage,
  RedisSsrCache,
} from './server/redis-cache';
import { RedisCachePolicy } from './server/redis-cache-policy';
import {
  APP_CONFIG,
  AppConfig,
  toClientConfig,
} from './src/config/app-config.interface';
import { buildAppConfig } from './src/config/config.server';
import { extendEnvironmentWithAppConfig } from './src/config/config.util';
import { SsrExcludePatterns } from './src/config/ssr-config.interface';
import { UIServerConfig } from './src/config/ui-server-config.interface';
import { environment } from './src/environments/environment';
import {
  REQUEST,
  RESPONSE,
} from './src/express.tokens';
import bootstrap from './src/main.server';
import { ServerHashedFileMapping } from './src/modules/dynamic-hash/hashed-file-mapping.server';
import { logStartupMessage } from './startup-message';

/*
 * Set path for the browser application's dist folder
 */
const DIST_FOLDER = join(process.cwd(), 'dist/browser');
// Set path fir IIIF viewer.
const IIIF_VIEWER = join(process.cwd(), 'dist/iiif');

const indexHtml = join(DIST_FOLDER, 'index.html');

const cookieParser = require('cookie-parser');

const configJson = join(DIST_FOLDER, 'assets/config.json');
const hashedFileMapping = new ServerHashedFileMapping(DIST_FOLDER, 'index.html');
const appConfig: AppConfig = buildAppConfig(configJson, hashedFileMapping);
appConfig.themes.forEach(themeConfig => hashedFileMapping.addThemeStyle(themeConfig.name, themeConfig.prefetch));
hashedFileMapping.save();

// cache of SSR pages for known bots, only enabled in production mode
let botCache: LRUCache<string, any>;

// cache of SSR pages for anonymous users. Disabled by default, and only available in production mode
let anonymousCache: LRUCache<string, any>;

let redisCache: RedisSsrCache;
let redisCachePolicy: RedisCachePolicy;
let redisCacheInitFailed = false;

// extend environment with app config for server
extendEnvironmentWithAppConfig(environment, appConfig);

// The REST server base URL
const REST_BASE_URL = environment.rest.ssrBaseUrl || environment.rest.baseUrl;

// Compile SSR exclude patterns only once at startup, as they do not change at runtime
// Please note, that regex flags (like "i") are no longer supported.
const SSR_EXCLUDE_PATTERNS: RegExp[] = environment.ssr.excludePathPatterns.map((p: SsrExcludePatterns) => new RegExp(p.pattern));

// Create CommonEngine only once at startup instead of per request.
// Its config is derived from environment.*, which is already final at this point and never changes at runtime.
// "allowedHosts" specifies which hosts are allowed to be rendered via SSR.
// By default, this is set to the host of the UI's baseUrl.
const commonEngine = new CommonEngine({
  enablePerformanceProfiler: environment.ssr.enablePerformanceProfiler,
  allowedHosts: [ new URL(environment.ui.baseUrl).hostname ],
});

// The Express app is exported so that it can be used by serverless Functions.
export function app() {

  const router = express.Router();

  /*
   * Create a new express application
   */
  const server = express();

  // Tell Express to trust X-FORWARDED-* headers from proxies
  // See https://expressjs.com/en/guide/behind-proxies.html
  server.set('trust proxy', environment.ui.useProxies);

  /*
   * If production mode is enabled in the environment file:
   * - Enable Angular's production mode
   * - Initialize caching of SSR rendered pages (if enabled in config.yml)
   * - Enable compression for SSR responses. See [compression](https://github.com/expressjs/compression)
   */
  if (environment.production) {
    enableProdMode();
    initCache();
    server.use(compression({
      // only compress responses we've marked as SSR
      // otherwise, this middleware may compress files we've chosen not to compress via compression-webpack-plugin
      filter: (_, res) => res.locals.ssr,
    }));
  }

  /*
   * Enable request logging
   * See [morgan](https://github.com/expressjs/morgan)
   */
  server.use(morgan('dev'));

  /*
   * Add cookie parser middleware
   * See [cookie-parser](https://github.com/expressjs/cookie-parser)
   */
  server.use(cookieParser());

  /*
   * Add JSON parser for request bodies
   * See [body-parser](https://github.com/expressjs/body-parser)
   */
  server.use(express.json());

  server.engine('ejs', renderFile);

  /*
   * Register the view engines for html and ejs
   */
  server.set('view engine', 'html');
  server.set('view engine', 'ejs');

  /**
   * Serve the robots.txt ejs template, filling in the origin variable
   */
  server.get('/robots.txt', (req, res) => {
    res.setHeader('content-type', 'text/plain');
    res.render('assets/robots.txt.ejs', {
      'origin': environment.ui.baseUrl,
    });
  });

  /*
   * Set views folder path to directory where template files are stored
   */
  server.set('views', DIST_FOLDER);

  /**
   * Proxy the sitemaps
   */
  router.use('/sitemap**', createProxyMiddleware({
    target: `${REST_BASE_URL}/sitemaps`,
    pathRewrite: path => path.replace(environment.ui.nameSpace, '/'),
    changeOrigin: true,
  }));

  /**
   * Proxy the linksets
   */
  router.use('/signposting**', createProxyMiddleware({
    target: `${REST_BASE_URL}`,
    pathRewrite: path => path.replace(environment.ui.nameSpace, '/'),
    changeOrigin: true,
  }));

  /**
   * Checks if the rateLimiter property is present
   * When it is present, the rateLimiter will be enabled. When it is undefined, the rateLimiter will be disabled.
   */
  if (hasValue((environment.ui as UIServerConfig).rateLimiter)) {
    const { rateLimit } = require('express-rate-limit');
    const limiter = rateLimit({
      windowMs: (environment.ui as UIServerConfig).rateLimiter.windowMs,
      limit: (environment.ui as UIServerConfig).rateLimiter.limit,
      standardHeaders: true,
      legacyHeaders: false,
      // don't log ERR_ERL_PERMISSIVE_TRUST_PROXY if we are trusting proxies
      validate: { trustProxy: !environment.ui.useProxies },
    });
    server.use(limiter);
  }

  /*
   * Serve static resources (images, i18n messages, …)
   * Handle pre-compressed files with [express-static-gzip](https://github.com/tkoenig89/express-static-gzip)
   */
  router.get('*.*', addCacheControl, expressStaticGzip(DIST_FOLDER, {
    index: false,
    enableBrotli: true,
    orderPreference: ['br', 'gzip'],
  }));

  /*
  * Fallthrough to the IIIF viewer (must be included in the build).
  */
  router.use('/iiif', express.static(IIIF_VIEWER, { index: false }));

  /**
   * Checking server status
   */
  server.get('/app/health', healthCheck);

  /**
   * Default sending all incoming requests to ngApp() function, after first checking for a cached
   * copy of the page (see cacheCheck())
   */
  router.get('*', (req, res, next) => {
    if (redisCacheEnabled() && canCacheRequest(req)) {
      const languages = environment.languages.filter(language => language.active).map(language => language.code);
      normalizeSsrCacheLanguage(req, res, languages, environment.fallbackLanguage);
    }
    void cacheCheck(req, res, next).catch(next);
  }, ngApp);

  server.use(environment.ui.nameSpace, router);

  return server;
}

/*
 * The callback function to serve server side angular
 */
function ngApp(req, res, next) {
  if (environment.ssr.enabled && req.method === 'GET' && !isUserAuthenticated(req) && (req.path === '/' || !isExcludedFromSsr(req.path))) {
    // Render the page to user via SSR (server side rendering)
    serverSideRender(req, res, next);
  } else {
    // If preboot is disabled, just serve the client
    console.log('Universal off, serving for direct client-side rendering (CSR)');
    clientSideRender(req, res);
  }
}

/**
 * Render page content on server side using Angular SSR. By default this page content is
 * returned to the user.
 * @param req current request
 * @param res current response
 * @param next the next function
 * @param sendToUser if true (default), send the rendered content to the user.
 * If false, then only save this rendered content to the cache (to refresh cache).
 */
function serverSideRender(req, res, next, sendToUser: boolean = true) {
  const { protocol, originalUrl, baseUrl, headers } = req;
  // Render the page via SSR (server side rendering)
  return commonEngine
    .render({
      bootstrap,
      documentFilePath: indexHtml,
      inlineCriticalCss: environment.ssr.inlineCriticalCss,
      url: `${protocol}://${headers.host}${originalUrl}`,
      publicPath: DIST_FOLDER,
      providers: [
        { provide: APP_BASE_HREF, useValue: baseUrl },
        {
          provide: REQUEST,
          useValue: req,
        },
        {
          provide: RESPONSE,
          useValue: res,
        },
        {
          provide: APP_CONFIG,
          useValue: toClientConfig(environment as AppConfig),
        },
      ],
    })
    .then(async (html) => {
      // If headers were already sent, then do nothing else, it is probably a
      // redirect response
      if (res.headersSent) {
        return;
      }

      if (hasValue(html)) {
        // Replace REST URL with UI URL
        if (environment.ssr.replaceRestUrl && REST_BASE_URL !== environment.rest.baseUrl) {
          html = html.replace(new RegExp(REST_BASE_URL, 'g'), environment.rest.baseUrl);
        }

        const writeToCache = prepareCacheWrite(req, html, res);
        if (sendToUser) {
          res.locals.ssr = true;  // mark response as SSR (enables text compression)
          // send rendered page to user
          res.send(html);
          if (writeToCache) {
            void writeToCache().catch(() => console.warn('SSR cache write failed.'));
          }
        } else {
          await writeToCache?.();
        }
      }
    })
    .catch((err) => {
      if (res.headersSent) {
        console.warn('SSR failed after the response was sent; skipping CSR fallback.');
        return;
      }
      if (hasValue(err) && err.code === 'ERR_HTTP_HEADERS_SENT') {
        // When this error occurs we can't fall back to CSR because the response has already been
        // sent. These errors occur for various reasons in universal, not all of which are in our
        // control to solve.
        console.warn('Warning [ERR_HTTP_HEADERS_SENT]: Tried to set headers after they were sent to the client');
      } else {
        console.warn('Error in server-side rendering (SSR)');
        if (hasValue(err)) {
          console.warn('Error details : ', err);
        }
        if (sendToUser) {
          console.warn('Falling back to serving direct client-side rendering (CSR).');
          clientSideRender(req, res);
        }
      }
      if (sendToUser) {
        next(err);
      }
    });
}

// Read file once at startup
const indexHtmlContent = readFileSync(indexHtml, 'utf8');

function clientSideRender(req, res) {
  const namespace = environment.ui.nameSpace || '/';
  let html = indexHtmlContent;
  // Replace base href dynamically
  html = html.replace(
    /<base href="[^"]*">/,
    `<base href="${namespace.endsWith('/') ? namespace : namespace + '/'}">`,
  );

  // Replace REST URL with UI URL
  if (environment.ssr.replaceRestUrl && REST_BASE_URL !== environment.rest.baseUrl) {
    html = html.replace(new RegExp(REST_BASE_URL, 'g'), environment.rest.baseUrl);
  }

  res.set('Cache-Control', 'no-cache, no-store').send(html);
}


/*
 * Adds a Cache-Control HTTP header to the response.
 * The cache control value can be configured in the config.*.yml file
 * Defaults to max-age=604,800 seconds (1 week)
 */
function addCacheControl(req, res, next) {
  // instruct browser to revalidate
  if (environment.cache.noCacheFiles.includes(req.originalUrl)) {
    res.header('Cache-Control', 'no-cache, no-store');
  } else {
    res.header('Cache-Control', environment.cache.control || 'max-age=604800');
  }
  next();
}

/*
 * Initialize server-side caching of pages rendered via SSR.
 */
function initCache() {
  if (redisCacheEnabled()) {
    if (!redisCache && !redisCacheInitFailed) {
      try {
        redisCachePolicy = new RedisCachePolicy(environment.cache.serverSide.redis);
        redisCache = new RedisSsrCache(environment.cache.serverSide.redis, environment.cache.serverSide.debug);
        void redisCache.connect();
      } catch {
        redisCacheInitFailed = true;
        console.warn('Unable to initialize Redis SSR cache; check connection settings and route rules. Requests will be rendered without caching.');
      }
    }
    return;
  }
  if (botCacheEnabled()) {
    // Initialize a new "least-recently-used" item cache (where least recently used pages are removed first)
    // See https://www.npmjs.com/package/lru-cache
    // When enabled, each page defaults to expiring after 1 day (defined in default-app-config.ts)
    botCache = new LRUCache( {
      max: environment.cache.serverSide.botCache.max,
      ttl: environment.cache.serverSide.botCache.timeToLive,
      allowStale: environment.cache.serverSide.botCache.allowStale,
    });
  }

  if (anonymousCacheEnabled()) {
    // NOTE: While caches may share SSR pages, this cache must be kept separately because the timeToLive
    // may expire pages more frequently.
    // When enabled, each page defaults to expiring after 10 seconds (defined in default-app-config.ts)
    // to minimize anonymous users seeing out-of-date content
    anonymousCache = new LRUCache( {
      max: environment.cache.serverSide.anonymousCache.max,
      ttl: environment.cache.serverSide.anonymousCache.timeToLive,
      allowStale: environment.cache.serverSide.anonymousCache.allowStale,
    });
  }
}

/**
 * Return whether bot-specific server side caching is enabled in configuration.
 */
function botCacheEnabled(): boolean {
  // Caching is only enabled if SSR is enabled AND
  // "max" pages to cache is greater than zero
  return environment.ssr.enabled && environment.cache.serverSide.botCache.max && (environment.cache.serverSide.botCache.max > 0);
}

/**
 * Return whether anonymous user server side caching is enabled in configuration.
 */
function anonymousCacheEnabled(): boolean {
  // Caching is only enabled if SSR is enabled AND
  // "max" pages to cache is greater than zero
  return environment.ssr.enabled && environment.cache.serverSide.anonymousCache.max && (environment.cache.serverSide.anonymousCache.max > 0);
}

/** Redis replaces both LRU caches and is only used for production SSR. */
function redisCacheEnabled(): boolean {
  return environment.production && environment.ssr.enabled && !!environment.cache.serverSide.redis?.enabled;
}

/** Never serve shared pages to authenticated users, or on routes which bypass SSR. */
function canCacheRequest(req): boolean {
  return canCacheSsrRequest(req, !!environment.production, environment.ssr.enabled, TOKENITEM, isExcludedFromSsr);
}

/**
 * Check if the currently requested page is in our server-side cache.
 * Caching is ONLY done for SSR requests. Pages are cached base on their path (e.g. /home or /search?query=test)
 */
async function cacheCheck(req, res, next) {
  if (redisCacheInitFailed || !canCacheRequest(req)) {
    next();
    return;
  }
  // Cached copy of page (if found)
  let cachedCopy;

  // If the bot cache is enabled and this request looks like a bot, check the bot cache for a cached page.
  if (redisCacheEnabled()) {
    const key = getCacheKey(req);
    const durations = redisCachePolicy?.getDurationsForUrl(req.url);
    // A disabled rule also bypasses entries stored before the configuration changed.
    const cached = durations?.timeToLive > 0 ? await redisCache?.get(key) : undefined;
    cachedCopy = cached?.value;
    if (environment.cache.serverSide.debug) {
      console.debug(`REDIS CACHE ${cached ? 'HIT' : 'MISS'} FOR ${req.url}`);
    }
    if (!cached && durations?.timeToLive > 0 && redisCache) {
      // Without Redis, waitForFill returns immediately and the page is rendered without waiting.
      const fill = await redisCache.waitForFill(key, () => res.destroyed || req.socket?.destroyed);
      cachedCopy = fill.cached?.value;
      if (fill.token) {
        holdFillLock(res, key, fill.token);
      }
      if (environment.cache.serverSide.debug && fill.cached) {
        console.debug(`REDIS CACHE FILLED BY ANOTHER RENDER FOR ${req.url}`);
      }
    }
    const refreshTime = durations?.refreshWhenTimeBelow;
    if (cached && refreshTime > 0 && cached.remainingTime < refreshTime) {
      // Snapshot the request before Express restores its mounted URL after next('router').
      void redisCache.refresh(key, refreshCachedPage(req, res));
    }
  } else if (botCacheEnabled() && isbot(req.get('user-agent'))) {
    cachedCopy = checkCacheForRequest('bot', botCache, req, res, next);
  } else if (anonymousCacheEnabled()) {
    cachedCopy = checkCacheForRequest('anonymous', anonymousCache, req, res, next);
  }

  // If cached copy exists, return it to the user.
  if (cachedCopy && cachedCopy.page) {
    if (cachedCopy.headers) {
      Object.keys(cachedCopy.headers).forEach((header) => {
        if (cachedCopy.headers[header]) {
          if (environment.cache.serverSide.debug) {
            console.log(`Restore cached ${header} header`);
          }
          if (header.toLowerCase() === 'vary') {
            res.vary(cachedCopy.headers[header]);
          } else {
            res.setHeader(header, cachedCopy.headers[header]);
          }
        }
      });
    }
    if (cachedCopy.statusCode) {
      res.status(cachedCopy.statusCode);
    }
    res.locals.ssr = true;  // mark response as SSR-generated (enables text compression)
    res.send(cachedCopy.page);

    // Tell Express to skip all other handlers for this path
    // This ensures we don't try to re-render the page since we've already returned the cached copy
    next('router');
  } else {
    // If nothing found in cache, just continue with next handler
    // (This should send the request on to the handler that rerenders the page via SSR
    next();
  }
}

interface FillLock { key: string; token: string }

/** Keep the fill lock until the page is cached, or release it if the response ends without a cache write. */
function holdFillLock(res, key: string, token: string): void {
  res.locals.redisFillLock = { key, token } as FillLock;
  res.once('close', () => releaseFillLock(takeFillLock(res)));
}

function takeFillLock(res): FillLock | undefined {
  const lock = res.locals?.redisFillLock as FillLock | undefined;
  delete res.locals?.redisFillLock;
  return lock;
}

function releaseFillLock(lock: FillLock | undefined): Promise<void> {
  return lock && redisCache ? redisCache.releaseFillLock(lock.key, lock.token) : Promise.resolve();
}

/** Render using a separate response, since the cached response is already sent to the user. */
function refreshCachedPage(req, res): () => Promise<void> {
  const { request, response } = createSsrRefreshContext(req, res);
  return () => serverSideRender(request, response, () => undefined, false);
}

/**
 * Checks if the current request (i.e. page) is found in the given cache. If it is found,
 * the cached copy is returned. When found, this method also triggers a re-render via
 * SSR if the cached copy is now expired (i.e. timeToLive has passed for this cached copy).
 * @param cacheName name of cache (just useful for debug logging)
 * @param cache LRU cache to check
 * @param req current request to look for in the cache
 * @param res current response
 * @param next the next function
 * @returns cached copy (if found) or undefined (if not found)
 */
function checkCacheForRequest(cacheName: string, cache: LRUCache<string, any>, req, res, next): any {
  // Get the cache key for this request
  const key = getCacheKey(req);

  // Check if this page is in our cache
  const cachedCopy = cache.get(key);
  if (cachedCopy) {
    if (environment.cache.serverSide.debug) { console.log(`CACHE HIT FOR ${key} in ${cacheName} cache`); }

    // Check if cached copy is expired (If expired, the key will now be gone from cache)
    // NOTE: This will only occur when "allowStale=true", as it means the "get(key)" above returned a stale value.
    if (!cache.has(key)) {
      if (environment.cache.serverSide.debug) { console.log(`CACHE EXPIRED FOR ${key} in ${cacheName} cache. Re-rendering...`); }
      // Update cached copy by rerendering server-side
      // NOTE: In this scenario the currently cached copy will be returned to the current user.
      // This re-render is performed behind the scenes to update cached copy for next user.
      serverSideRender(req, res, next, false);
    }
  } else {
    if (environment.cache.serverSide.debug) { console.log(`CACHE MISS FOR ${key} in ${cacheName} cache.`); }
  }

  // return page from cache
  return cachedCopy;
}

/**
 * Create a cache key from the current request.
 * The cache key is the URL path (NOTE: this key will also include any querystring params).
 * E.g. "/home" or "/search?query=test"
 * @param req current request
 * @returns cache key to use for this page
 */
function getCacheKey(req): string {
  if (redisCacheEnabled()) {
    // The page handler normalizes this header before cache lookup and SSR.
    const language = req.get('accept-language') || environment.fallbackLanguage;
    return getRedisCacheKey(environment.ui.baseUrl, language, req.originalUrl);
  }
  // NOTE: this will return the URL path *without* any baseUrl
  return req.url;
}

/**
 * Capture a cache write before sending the response; the returned callback does not retain the request or response.
 * If multiple caches are enabled, the page will be saved to any caches where it does not yet exist (or is expired).
 * (This minimizes the number of times we need to run SSR on the same page.)
 * @param req current page request
 * @param page page data to save to cache
 */
function prepareCacheWrite(req, page: string, response): (() => Promise<void>) | undefined {
  // Waiting requests poll for the page, so release the fill lock only after the page is stored.
  const fillLock = takeFillLock(response);
  const write = prepareCacheEntry(req, page, response);
  if (!fillLock) { return write; }
  if (!write) {
    void releaseFillLock(fillLock);
    return;
  }
  return async () => {
    try {
      await write();
    } finally {
      await releaseFillLock(fillLock);
    }
  };
}

function prepareCacheEntry(req, page: string, response): (() => Promise<void>) | undefined {
  if (redisCacheInitFailed) { return; }
  // Only cache if no one is currently authenticated. This means ONLY public pages can be cached.
  // NOTE: It's not safe to save page data to the cache when a user is authenticated. In that situation,
  // the page may include sensitive or user-specific materials. As the cache is shared across all users, it can only contain public info.
  if (canCacheRequest(req)) {
    const key = getCacheKey(req);
    // Avoid caching "/reload/[random]" paths (these are hard refreshes after logout)
    if (key.startsWith('/reload')) { return; }
    // Only cache a fully rendered 200 response.
    if (response.statusCode !== 200) { return; }

    // Retrieve response headers to save, if any
    const headers = retrieveHeaders(response);
    if (redisCacheEnabled()) {
      const statusCode = response.statusCode;
      const timeToLive = redisCachePolicy?.getDurationsForUrl(req.url).timeToLive;
      if (!redisCache || !(timeToLive > 0)) { return; }
      return () => redisCache.set(key, { page, headers, statusCode }, timeToLive);
    }
    return async () => {
      // If bot cache is enabled, save it to that cache if it doesn't exist or is expired
      // (NOTE: has() will return false if page is expired in cache)
      if (botCacheEnabled() && !botCache.has(key)) {
        botCache.set(key, { page, headers });
        if (environment.cache.serverSide.debug) { console.log(`CACHE SAVE FOR ${key} in bot cache.`); }
      }

      // If anonymous cache is enabled, save it to that cache if it doesn't exist or is expired
      if (anonymousCacheEnabled() && !anonymousCache.has(key)) {
        anonymousCache.set(key, { page, headers });
        if (environment.cache.serverSide.debug) { console.log(`CACHE SAVE FOR ${key} in anonymous cache.`); }
      }
    };
  }
}

function retrieveHeaders(response) {
  const headers = Object.create({});
  if (Array.isArray(environment.cache.serverSide.headers) && environment.cache.serverSide.headers.length > 0) {
    environment.cache.serverSide.headers.forEach((header) => {
      if (response.hasHeader(header)) {
        if (environment.cache.serverSide.debug) {
          console.log(`Save ${header} header to cache`);
        }
        headers[header] = response.getHeader(header);
      }
    });
  }

  return headers;
}
/**
 * Whether a user is authenticated or not
 */
function isUserAuthenticated(req): boolean {
  // Check whether our DSpace authentication Cookie exists or not
  return !!req.cookies?.[TOKENITEM] || !!req.get('authorization');
}

/*
 * Callback function for when the server has started
 */
function serverStarted() {
  console.log(`[${new Date().toTimeString()}] Listening at ${environment.ui.baseUrl}`);
}

/*
 * Create an HTTPS server with the configured port and host
 * @param keys SSL credentials
 */
function createHttpsServer(keys) {
  const listener = createServer({
    key: keys.serviceKey,
    cert: keys.certificate,
  }, app()).listen(environment.ui.port, environment.ui.host, () => {
    serverStarted();
  });

  // Graceful shutdown when signalled
  const terminator = createHttpTerminator({ server: listener });
  process.on('SIGINT', () => {
    void (async ()=> {
      console.debug('Closing HTTPS server on signal');
      await terminator.terminate().catch(e => { console.error(e); });
      await redisCache?.close();
      console.debug('HTTPS server closed');
    })();
  });
}

/**
 * Create an HTTP server with the configured port and host.
 */
function run() {
  const port = environment.ui.port;
  const host = environment.ui.host;

  // Start up the Node server
  const server = app();
  const listener = server.listen(port, host, () => {
    serverStarted();
  });

  // Graceful shutdown when signalled
  const terminator = createHttpTerminator({ server: listener });
  process.on('SIGINT', () => {
    void (async () => {
      console.debug('Closing HTTP server on signal');
      await terminator.terminate().catch(e => { console.error(e); });
      await redisCache?.close();
      console.debug('HTTP server closed.');return undefined;
    })();
  });
}

function start() {
  logStartupMessage(environment);

  /*
  * If SSL is enabled
  * - Read credentials from configuration files
  * - Call script to start an HTTPS server with these credentials
  * When SSL is disabled
  * - Start an HTTP server on the configured port and host
  */
  if (environment.ui.ssl) {
    let serviceKey;
    try {
      serviceKey = readFileSync('./config/ssl/key.pem');
    } catch (e) {
      console.warn('Service key not found at ./config/ssl/key.pem');
    }

    let certificate;
    try {
      certificate = readFileSync('./config/ssl/cert.pem');
    } catch (e) {
      console.warn('Certificate not found at ./config/ssl/key.pem');
    }

    if (serviceKey && certificate) {
      createHttpsServer({
        serviceKey: serviceKey,
        certificate: certificate,
      });
    } else {
      console.warn('Disabling certificate validation and proceeding with a self-signed certificate. If this is a production server, it is recommended that you configure a valid certificate instead.');

      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // lgtm[js/disabling-certificate-validation]

      createCertificate({
        days: 1,
        selfSigned: true,
      }, (error, keys) => {
        createHttpsServer(keys);
      });
    }
  } else {
    run();
  }
}

/**
 * Check if SSR should be skipped for path
 *
 * @param path
 */
function isExcludedFromSsr(path: string): boolean {
  return SSR_EXCLUDE_PATTERNS.some((regex) => regex.test(path));
}

/*
 * The callback function to serve health check requests
 */
function healthCheck(req, res) {
  const baseUrl = `${REST_BASE_URL}${environment.actuators.endpointPath}`;
  fetch(baseUrl)
    .then((response) => {
      return response.json().then((data) => {
        res.status(response.status).send(data);
      });
    })
    .catch((error) => {
      res.status(error?.response?.status || 503).send({
        error: error.message,
      });
    });
}
// Webpack will replace 'require' with '__webpack_require__'
// '__non_webpack_require__' is a proxy to Node 'require'
// The below code is to ensure that the server is run only when not requiring the bundle.
declare const __non_webpack_require__: NodeRequire;
const mainModule = __non_webpack_require__.main;
const moduleFilename = (mainModule && mainModule.filename) || '';
if (moduleFilename === __filename || moduleFilename.includes('iisnode')) {
  start();
}

export * from './src/main.server';
