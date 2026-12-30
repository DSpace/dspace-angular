import {
  existsSync,
  readFileSync,
} from 'node:fs';
import {
  dirname,
  resolve,
} from 'node:path';

import { AppConfig } from '@dspace/config/app-config.interface';
import { getDefaultThemeConfig } from '@dspace/config/config.util';
import { TranslateLoader } from '@ngx-translate/core';
import JSON5 from 'json5';
import {
  Observable,
  of,
} from 'rxjs';

import { environment } from '../environments/environment';
import { resolveActiveThemeChain } from './theme-i18n.util';
import {
  getThemeTranslationFileUrl,
  getTranslationFileName,
} from './translation-file-name';

/**
 * A TranslateLoader for ngx-translate to parse json5 files server-side.
 *
 * Also overlays per-theme translation overrides from `<themeAssetsRoot>/<theme>/i18n/<lang>.json5`
 * for the active theme and its ancestors (in root → active order), merging them on top of the
 * base translations so the active theme's keys win. Only the active theme's inheritance chain is
 * loaded — sibling themes are excluded to prevent cross-theme key pollution.
 *
 * The parsed translation messages are intentionally NOT stored in the TransferState, as that would embed the
 * complete i18n message catalog in every server-side rendered page. Instead, preload links for the
 * (cacheable) base file and the theme override files are added to the document head, so the browser can start
 * downloading them right away while the client app is bootstrapping.
 */
export class TranslateServerLoader implements TranslateLoader {

  constructor(
    protected document: Document,
    protected prefix: string = 'dist/assets/i18n/',
    protected suffix: string = '.json',
    protected browserPrefix: string = 'assets/i18n/',
  ) {
  }

  /**
   * Return the i18n messages for a given language and add preload links for the files they're read from
   * to the document
   *
   * @param lang the language code
   */
  public getTranslation(lang: string): Observable<any> {
    const translationHash: string = (process.env.languageHashes as any)[lang + '.json5'];
    // Retrieve the base file for the given language and parse it
    const baseMessages = JSON.parse(readFileSync(`${this.prefix}${lang}.${translationHash}${this.suffix}`, 'utf8'));
    this.addPreloadLink(`${this.browserPrefix}${getTranslationFileName(lang, this.suffix)}`);

    // Overlay theme override files (if any). Theme keys override base keys.
    const merged = Object.assign({}, baseMessages, this.readThemeOverrides(lang));

    // Return the merged messages to translate things server side
    return of(merged);
  }

  /**
   * Read and merge i18n override files for the active theme's inheritance chain.
   * Only the active theme (and its ancestors) are loaded; sibling themes are excluded.
   * Returns an empty object if no overrides are present.
   * Adds a preload link for every override file, as the browser requests the same files.
   *
   * @param lang the language code
   * @protected
   */
  protected readThemeOverrides(lang: string): Record<string, string> {
    const configured = environment.themes ?? [];
    if (configured.length === 0) {
      return {};
    }

    // Resolve only the active theme's chain (root ancestor → active theme).
    const activeName = getDefaultThemeConfig(environment as unknown as AppConfig).name;
    const orderedThemes = resolveActiveThemeChain(configured, activeName);

    // `this.prefix` looks like `dist/server/assets/i18n/`. Theme assets live next to `i18n/`
    // at `dist/server/assets/<theme>/i18n/<lang>.json5`.
    const assetsRoot = dirname(this.prefix.replace(/\/$/, ''));

    const overrides: Record<string, string> = {};
    for (const theme of orderedThemes) {
      const filePath = resolve(`${assetsRoot}/${theme}/i18n/${lang}.json5`);
      if (existsSync(filePath)) {
        this.addPreloadLink(getThemeTranslationFileUrl(theme, lang));
        try {
          const themeMessages = JSON5.parse(readFileSync(filePath, 'utf8')) as Record<string, string>;
          Object.assign(overrides, themeMessages);
        } catch (e) {
          // Skip malformed theme i18n files so they don't break SSR
          // eslint-disable-next-line no-console
          console.warn(`[TranslateServerLoader] Failed to parse theme i18n file ${filePath}:`, e);
        }
      }
    }
    return overrides;
  }

  /**
   * Add a preload link for the translation file, so the download starts as soon as the browser parses the document head
   *
   * The link is inserted directly after the base element (if any), so the relative href is resolved
   * against the base href.
   *
   * @param href the (relative) URL of the translation file
   * @protected
   */
  protected addPreloadLink(href: string) {
    const head = this.document?.head;
    if (!head) {
      console.warn(`No document head available, the preload link for ${href} is not added`);
      return;
    }
    if (head.querySelector(`link[rel="preload"][href="${href}"]`)) {
      // ignore silently if the link is already present
      return;
    }
    const link = this.document.createElement('link');
    // download translation file with high priority while the page is parsed, and keep it for the later request
    link.setAttribute('rel', 'preload');
    // translation file is requested via HttpClient (XHR): "fetch" ensures preloaded response is reused for that request
    link.setAttribute('as', 'fetch');
    // must match the credentials mode of the HttpClient request (XsrfInterceptor sets "withCredentials: true" on every
    // request), otherwise the browser ignores the preloaded response
    link.setAttribute('crossorigin', 'use-credentials');
    link.setAttribute('href', href);
    const base = head.querySelector('base');
    head.insertBefore(link, base ? base.nextSibling : head.firstChild);
  }
}
