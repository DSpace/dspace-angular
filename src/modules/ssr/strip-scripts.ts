/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */

/**
 * Matches all <script> elements except JSON-LD structured data (type="application/ld+json").
 * Script elements cannot be nested, and Angular escapes "<" in the serialized transfer state,
 * so a non-greedy match up to the next closing tag is safe for server-side rendered pages.
 */
const SCRIPT_REGEX = /<script\b(?![^>]*\btype\s*=\s*["']?application\/ld\+json)[^>]*>[\s\S]*?<\/script\s*>/gi;

/**
 * Matches all <link rel="modulepreload"> elements.
 */
const MODULEPRELOAD_REGEX = /<link\b[^>]*\brel\s*=\s*["']?modulepreload\b[^>]*>/gi;

/**
 * Removes everything from a server-side rendered page that would make a client bootstrap
 * the Angular application: all <script> elements (including the transfer state), except
 * JSON-LD structured data, and all <link rel="modulepreload"> elements.
 *
 * Used to serve static HTML to bots/crawlers, see the "ssr.stripScriptsForBots" configuration.
 *
 * @param html the server-side rendered page
 * @returns the page without Angular scripts
 */
export function stripScripts(html: string): string {
  return html
    .replace(SCRIPT_REGEX, '')
    .replace(MODULEPRELOAD_REGEX, '');
}
