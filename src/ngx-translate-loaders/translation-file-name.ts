import { environment } from '../environments/environment';

/**
 * Returns name of the i18n translation file under which the browser can retrieve translation messages for the given
 * language.
 * In production mode the i18n translation file name contains the content hash of the translation file, so it can be
 * easily cached.
 *
 * @param lang the language code
 * @param suffix the file extension
 */
export function getTranslationFileName(lang: string, suffix: string): string {
  const i18nFileHash: string = environment.production ? `.${(process.env.languageHashes as any)[lang + '.json5']}` : '';
  return `${lang}${i18nFileHash}${suffix}`;
}

/**
 * Returns the (relative) URL under which the browser can retrieve the translation overrides of a theme for the given
 * language. Used for both the preload link (server) and the actual request (browser), as the preloaded response is
 * only reused if the URLs are identical.
 *
 * @param themeName the name of the theme
 * @param lang the language code
 */
export function getThemeTranslationFileUrl(themeName: string, lang: string): string {
  return `assets/${themeName}/i18n/${lang}.json5`;
}
