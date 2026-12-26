import {
  Directive,
  ElementRef,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  Renderer2,
  SecurityContext,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Subject } from 'rxjs';

import { MetadataValue } from '../core/shared/metadata.models';
import { MarkdownRenderService } from './utils/markdown-render.service';
import { normalizeLanguageCode } from './utils/normalize-language-code-utils';

/**
 * A directive that sets the innerHTML and lang attribute of the host element
 * based on the provided `MetadataValue`.
 *
 * - The `innerHTML` is set to the `value` property of the `MetadataValue`.
 * - The `lang` attribute is set to the `language` property of the `MetadataValue`.
 * - If the `MetadataValue` is null or undefined, the `innerHTML` is cleared and the `lang` attribute is removed.
 * - If the optional `dsMetadataMarkdown` input is true, the value is rendered as Markdown (and MathJax/LaTeX),
 *   as long as this is enabled in the configuration (`markdown.enabled` and `markdown.mathjax`).
 *   By default the value is rendered as plain (sanitized) HTML, so the markdown must be requested only for
 *   the fields that are expected to contain it, e.g. the title or the description.
 */
@Directive({
  selector: '[dsMetadata]',
  standalone: true,
})
export class MetadataDirective implements OnChanges, OnDestroy {
  /**
   * Stores the current `MetadataValue` provided to the directive.
   */
  private _metadataValue?: MetadataValue;

  /**
   * Reference to the host DOM element.
   */
  private el = inject(ElementRef);

  /**
   * Angular Renderer2 instance for safely manipulating the DOM.
   */
  private renderer = inject(Renderer2);

  /**
   * Angular DomSanitizer instance used to sanitize the metadata value before
   * inserting it into the DOM as innerHTML, preventing XSS attacks.
   */
  private sanitizer = inject(DomSanitizer);

  /**
   * Service used to render the value as markdown, when requested through `dsMetadataMarkdown`.
   */
  private markdownRenderService = inject(MarkdownRenderService);

  /**
   * Emits when the directive is destroyed, to abort any pending markdown rendering.
   */
  private destroy$ = new Subject<void>();

  /**
   * Incremented on every update of the host, used to discard the results of outdated asynchronous renderings.
   */
  private renderId = 0;

  /**
   * Input property for the directive. Accepts a `MetadataValue` object.
   * When set, it updates the host element's `innerHTML` and `lang` attribute.
   */
  @Input() dsMetadata: MetadataValue | null | undefined;

  /**
   * Optional input property. When true the value is rendered as Markdown (and MathJax/LaTeX), if enabled in the
   * configuration. With 'inline' the markdown is rendered without block wrappers such as `<p>`, which is
   * suited for short values like titles. Defaults to false, so that markdown is applied only where explicitly requested.
   */
  @Input() dsMetadataMarkdown: boolean | 'inline' = false;

  ngOnChanges(): void {
    this._metadataValue = this.dsMetadata ?? undefined;
    this.updateHost();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Updates the host element's `innerHTML` and `lang` attribute based on the current `MetadataValue`.
   * - If `MetadataValue` is provided:
   *   - Sets `innerHTML` to the sanitized `MetadataValue.value` (or an empty string if `value` is null/undefined).
   *   - Sets the `lang` attribute to `MetadataValue.language` (or removes it if `language` is null/undefined).
   * - If `MetadataValue` is null/undefined:
   *   - Clears the `innerHTML`.
   *   - Removes the `lang` attribute.
   */
  private updateHost(): void {
    const currentRenderId = ++this.renderId;
    if (this._metadataValue) {
      const val = this._metadataValue.value ?? '';
      if (this.dsMetadataMarkdown) {
        void this.markdownRenderService.render(this.el.nativeElement, val, {
          inline: this.dsMetadataMarkdown === 'inline',
          abort$: this.destroy$,
          isCurrent: () => currentRenderId === this.renderId,
        });
      } else {
        const sanitizedVal = this.sanitizer.sanitize(SecurityContext.HTML, val) ?? '';
        this.renderer.setProperty(this.el.nativeElement, 'innerHTML', sanitizedVal);
      }
      if (this._metadataValue.language) {
        const normalizedLang = normalizeLanguageCode(this._metadataValue.language);
        this.renderer.setAttribute(this.el.nativeElement, 'lang', normalizedLang);
      } else {
        this.renderer.removeAttribute(this.el.nativeElement, 'lang');
      }
    } else {
      this.renderer.setProperty(this.el.nativeElement, 'innerHTML', '');
      this.renderer.removeAttribute(this.el.nativeElement, 'lang');
    }
  }
}
