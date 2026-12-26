import {
  inject,
  Injectable,
  InjectionToken,
  Injector,
  SecurityContext,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MathService } from '@dspace/core/shared/math.service';
import { isEmpty } from '@dspace/shared/utils/empty.util';
import { Observable } from 'rxjs';
import {
  filter,
  take,
  takeUntil,
} from 'rxjs/operators';

import { environment } from '../../../environments/environment';

const markdownItLoader = async () => (await import('markdown-it')).default;
export type LazyMarkdownIt = ReturnType<typeof markdownItLoader>;
export const MARKDOWN_IT = new InjectionToken<LazyMarkdownIt>(
  'Lazily loaded MarkdownIt',
  { providedIn: 'root', factory: markdownItLoader },
);

/**
 * Options for {@link MarkdownRenderService.render}
 */
export interface MarkdownRenderOptions {
  /**
   * Render markdown even when it is disabled in the configuration (e.g. for previews)
   */
  forcePreview?: boolean;

  /**
   * Render only the inline markdown, without wrapping the text in block elements (e.g. `<p>`).
   * Useful for short values such as titles.
   */
  inline?: boolean;

  /**
   * Emits when the pending (asynchronous) rendering must be aborted, e.g. when the host is destroyed
   */
  abort$?: Observable<unknown>;

  /**
   * Called before the asynchronous steps write to the element. When it returns false the result is discarded,
   * e.g. because a newer value has been rendered in the meantime
   */
  isCurrent?: () => boolean;
}

/**
 * Service that renders a (sanitized) markdown / MathJax string as HTML into a DOM element.
 * It is shared by the {@link MarkdownDirective} and the {@link MetadataDirective}.
 */
@Injectable({ providedIn: 'root' })
export class MarkdownRenderService {

  private readonly markdownIt = inject(MARKDOWN_IT);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly injector = inject(Injector);

  /**
   * Render the given value into the given element.
   * The value is always sanitized before being written into the element.
   * When markdown is disabled in the configuration (and not forced) only sanitized HTML is rendered.
   */
  async render(el: HTMLElement, value: string, options: MarkdownRenderOptions = {}): Promise<void> {
    if (isEmpty(value) || (!environment.markdown.enabled && !options.forcePreview)) {
      el.innerHTML = this.sanitizer.sanitize(SecurityContext.HTML, value) ?? '';
    } else if (environment.markdown.mathjax) {
      this.renderMathjaxThenMarkdown(el, value, options);
    } else {
      await this.renderMarkdown(el, value, false, options);
    }
  }

  private renderMathjaxThenMarkdown(el: HTMLElement, value: string, options: MarkdownRenderOptions): void {
    // MathService is resolved lazily as it is only provided by the application configuration
    const mathService = this.injector.get(MathService);
    el.innerHTML = this.sanitizer.sanitize(SecurityContext.HTML, value) ?? '';
    let ready$ = mathService.ready().pipe(
      filter((ready) => ready),
      take(1),
    );
    if (options.abort$) {
      ready$ = ready$.pipe(takeUntil(options.abort$));
    }
    ready$.subscribe(() => {
      if (options.isCurrent && !options.isCurrent()) {
        return;
      }
      void mathService.render(el)?.then(() => {
        if (!options.isCurrent || options.isCurrent()) {
          void this.renderMarkdown(el, el.innerHTML, true, options);
        }
      });
    });
  }

  private async renderMarkdown(el: HTMLElement, value: string, alreadySanitized: boolean, options: MarkdownRenderOptions): Promise<void> {
    const MarkdownIt = await this.markdownIt;
    const md = new MarkdownIt({
      html: true,
      linkify: true,
    });
    md.linkify.set({
      fuzzyLink: false,
    });

    const rendered = options.inline ? md.renderInline(value) : md.render(value);
    const html = alreadySanitized ? rendered : this.sanitizer.sanitize(SecurityContext.HTML, rendered);
    if (!options.isCurrent || options.isCurrent()) {
      el.innerHTML = html ?? '';
    }
  }
}
