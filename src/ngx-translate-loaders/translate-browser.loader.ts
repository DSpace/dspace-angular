import { HttpClient } from '@angular/common/http';
import { AppConfig } from '@dspace/config/app-config.interface';
import { getDefaultThemeConfig } from '@dspace/config/config.util';
import { TranslateLoader } from '@ngx-translate/core';
import JSON5 from 'json5';
import {
  forkJoin,
  Observable,
  of,
} from 'rxjs';
import {
  catchError,
  map,
} from 'rxjs/operators';

import { environment } from '../environments/environment';
import { resolveActiveThemeChain } from './theme-i18n.util';
import {
  getThemeTranslationFileUrl,
  getTranslationFileName,
} from './translation-file-name';

/**
 * A TranslateLoader for ngx-translate to retrieve i18n messages using HttpClient.
 *
 * Also fetches per-theme translation overrides from `assets/<theme>/i18n/<lang>.json5` for the
 * active theme and its ancestors (root → active), merging them on top of the base translations
 * so the active theme's keys win. Only the active theme's inheritance chain is loaded — sibling
 * themes are excluded to prevent cross-theme key pollution.
 * This removes the need for the build-time `merge-i18n` script, allowing a single Docker image
 * to serve multiple customers with their own theme-specific translations.
 */
export class TranslateBrowserLoader implements TranslateLoader {
  constructor(
    protected http: HttpClient,
    protected prefix?: string,
    protected suffix?: string,
  ) {
  }

  /**
   * Return the i18n messages for a given language, including the overrides of the active theme
   *
   * @param lang the language code
   */
  getTranslation(lang: string): Observable<any> {
    // Fetch base translations + the active theme's override files (root ancestor → active theme).
    // Only the active theme's inheritance chain is loaded; sibling themes are excluded.
    const base$ = this.fetchBase(lang);
    const activeName = getDefaultThemeConfig(environment as unknown as AppConfig).name;
    const orderedThemes = resolveActiveThemeChain(environment.themes ?? [], activeName)
      .filter((name: string) => this.hasThemeOverride(name, lang));

    // Nothing to override for this language, so return the base translations as-is.
    if (orderedThemes.length === 0) {
      return base$;
    }

    const themeStreams = orderedThemes.map((name: string) => this.fetchThemeOverride(name, lang));

    return forkJoin([base$, ...themeStreams]).pipe(
      map((parts) => parts.reduce((acc, part) => Object.assign(acc, part), {})),
    );
  }

  /**
   * Fetch the base i18n file (the hashed JSON produced by the build pipeline).
   */
  protected fetchBase(lang: string): Observable<Record<string, string>> {
    const url = `${this.prefix}${getTranslationFileName(lang, this.suffix)}`;
    return this.http.get(url, { responseType: 'text' }).pipe(
      map((json: any) => JSON.parse(json)),
      catchError((error: unknown) => {
        // eslint-disable-next-line no-console
        console.warn(`[TranslateBrowserLoader] Failed to load i18n file ${url}:`, error);
        return of({});
      }),
    );
  }

  /**
   * Fetch the override JSON5 file for the given theme/language.
   * Returns an empty object if the file is missing (most themes won't override every language).
   */
  protected fetchThemeOverride(themeName: string, lang: string): Observable<Record<string, string>> {
    const url = getThemeTranslationFileUrl(themeName, lang);
    return this.http.get(url, { responseType: 'text' }).pipe(
      map((text: string) => JSON5.parse(text) as Record<string, string>),
      catchError((error: unknown) => {
        // eslint-disable-next-line no-console
        console.warn(`[TranslateBrowserLoader] Failed to load theme i18n file ${url}:`, error);
        return of({});
      }),
    );
  }

  /**
   * The languages each theme provides an override file for, as collected at build time
   */
  protected themeLanguages(): Record<string, string[]> {
    return (process.env.themeLanguages as any) ?? {};
  }

  /**
   * Whether the build contains an i18n override file for this theme and language.
   * Requesting a file that isn't there costs a 404 before the merge can complete.
   */
  protected hasThemeOverride(themeName: string, lang: string): boolean {
    return this.themeLanguages()[themeName]?.includes(lang) === true;
  }
}
