import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MathService } from '@dspace/core/shared/math.service';
import { MockMathService } from '@dspace/core/shared/math.service.spec';
import {
  BehaviorSubject,
  Subject,
} from 'rxjs';

import { environment } from '../../../environments/environment';
import { MarkdownRenderService } from './markdown-render.service';

describe('MarkdownRenderService', () => {
  let service: MarkdownRenderService;
  let mathService: MockMathService;
  let el: HTMLElement;
  let originalEnabled: boolean;
  let originalMathjax: boolean;

  beforeAll(async () => {
    await import('markdown-it');
  });

  beforeEach(() => {
    originalEnabled = environment.markdown.enabled;
    originalMathjax = environment.markdown.mathjax;
    environment.markdown.enabled = true;
    environment.markdown.mathjax = false;

    mathService = new MockMathService();
    TestBed.configureTestingModule({
      providers: [
        { provide: MathService, useValue: mathService },
      ],
    });
    service = TestBed.inject(MarkdownRenderService);
    el = document.createElement('div');
  });

  afterEach(() => {
    environment.markdown.enabled = originalEnabled;
    environment.markdown.mathjax = originalMathjax;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('when markdown is disabled', () => {
    beforeEach(() => {
      environment.markdown.enabled = false;
    });

    it('should only render sanitized html', async () => {
      await service.render(el, '**bold**<script>alert(1)</script>');
      expect(el.innerHTML).toBe('**bold**');
    });

    it('should render markdown when forcePreview is set', async () => {
      await service.render(el, '**bold**', { forcePreview: true });
      expect(el.innerHTML).toContain('<strong>bold</strong>');
    });
  });

  describe('when markdown is enabled', () => {
    it('should render markdown wrapped in a block element', async () => {
      await service.render(el, '**bold**');
      expect(el.innerHTML.trim()).toBe('<p><strong>bold</strong></p>');
    });

    it('should render inline markdown without block wrappers', async () => {
      await service.render(el, '**bold**', { inline: true });
      expect(el.innerHTML).toBe('<strong>bold</strong>');
    });

    it('should sanitize the rendered html', async () => {
      await service.render(el, '**bold**<script>alert(1)</script><img src="x" onerror="alert(1)">');
      expect(el.innerHTML).toContain('<strong>bold</strong>');
      expect(el.innerHTML).not.toContain('<script');
      expect(el.innerHTML).not.toContain('onerror');
    });

    it('should not linkify words with dots', async () => {
      await service.render(el, 'Les informations demandés.es ne sont pas disponibles.');
      expect(el.innerHTML).not.toContain('<a href');
    });

    it('should linkify urls', async () => {
      await service.render(el, 'see https://dspace.org');
      expect(el.innerHTML).toContain('<a href="https://dspace.org">');
    });

    it('should clear the element for an empty value', async () => {
      el.innerHTML = 'old';
      await service.render(el, '');
      expect(el.innerHTML).toBe('');
    });

    it('should discard the result when isCurrent returns false', async () => {
      el.innerHTML = 'old';
      await service.render(el, '**bold**', { isCurrent: () => false });
      expect(el.innerHTML).toBe('old');
    });

    it('should write the result when isCurrent returns true', async () => {
      await service.render(el, '**bold**', { isCurrent: () => true });
      expect(el.innerHTML).toContain('<strong>bold</strong>');
    });
  });

  describe('when mathjax is enabled', () => {
    beforeEach(() => {
      environment.markdown.mathjax = true;
    });

    it('should render the math and then the markdown', async () => {
      spyOn(mathService, 'render').and.callFake((element: HTMLElement) => {
        element.innerHTML = element.innerHTML.replace('$x$', '<mjx-container>x</mjx-container>');
        return Promise.resolve();
      });
      await service.render(el, '**bold** $x$');
      await TestBed.inject(ApplicationRef).whenStable();
      expect(mathService.render).toHaveBeenCalledWith(el);
      expect(el.innerHTML).toContain('<strong>bold</strong>');
      expect(el.innerHTML).toContain('<mjx-container>x</mjx-container>');
    });

    it('should sanitize the value before the math rendering', async () => {
      spyOn(mathService, 'ready').and.returnValue(new BehaviorSubject(false));
      await service.render(el, 'text<script>alert(1)</script>');
      expect(el.innerHTML).toBe('text');
    });

    it('should not render when aborted before MathJax is ready', async () => {
      const ready$ = new Subject<boolean>();
      const abort$ = new Subject<void>();
      spyOn(mathService, 'ready').and.returnValue(ready$);
      spyOn(mathService, 'render').and.callThrough();
      await service.render(el, '**bold**', { abort$ });
      abort$.next();
      ready$.next(true);
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(mathService.render).not.toHaveBeenCalled();
      expect(el.innerHTML).toBe('**bold**');
    });

    it('should not render when the value is outdated once MathJax is ready', async () => {
      const ready$ = new Subject<boolean>();
      let current = true;
      spyOn(mathService, 'ready').and.returnValue(ready$);
      spyOn(mathService, 'render').and.callThrough();
      await service.render(el, '**bold**', { isCurrent: () => current });
      current = false;
      ready$.next(true);
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(mathService.render).not.toHaveBeenCalled();
    });
  });
});
