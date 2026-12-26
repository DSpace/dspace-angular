import { Component } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';

import { environment } from '../../environments/environment';
import { MetadataValue } from '../core/shared/metadata.models';
import { MetadataDirective } from './metadata.directive';

@Component({
  imports: [
    MetadataDirective,
  ],
  template: `
    <span [dsMetadata]="mv"></span>
    <div id="md" [dsMetadata]="mv" [dsMetadataMarkdown]="true"></div>
    <div id="md-inline" [dsMetadata]="mv" dsMetadataMarkdown="inline"></div>
  `,
})
class HostComponent {
  mv?: MetadataValue | null;
}

describe('MetadataDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let span: HTMLSpanElement;
  let sanitizer: DomSanitizer;

  function createMetadata(value?: string, language?: string): MetadataValue {
    return {
      uuid: '123',
      value: value,
      language: language,
      place: undefined,
      authority: undefined,
      confidence: undefined,
    } as MetadataValue;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    sanitizer = TestBed.inject(DomSanitizer);
    fixture.detectChanges();
    span = fixture.nativeElement.querySelector('span');
  });

  it('is empty and has no lang by default', () => {
    expect(span.innerHTML).toBe('');
    expect(span.hasAttribute('lang')).toBeFalse();
  });

  it('renders value and lang when metadata provided', () => {
    host.mv = createMetadata('Hello', 'en');
    fixture.detectChanges();
    expect(span.innerHTML).toBe('Hello');
    expect(span.getAttribute('lang')).toBe('en');
  });

  it('updates value and lang when metadata changes', () => {
    host.mv = createMetadata('First', 'en');
    fixture.detectChanges();
    host.mv = createMetadata('Deuxième', 'fr');
    fixture.detectChanges();
    expect(span.innerHTML).toBe('Deuxième');
    expect(span.getAttribute('lang')).toBe('fr');
  });

  it('clears content and lang when metadata set to null', () => {
    host.mv = createMetadata('Hello', 'en');
    fixture.detectChanges();
    host.mv = null;
    fixture.detectChanges();
    expect(span.innerHTML).toBe('');
    expect(span.hasAttribute('lang')).toBeFalse();
  });

  it('removes lang attribute when language missing', () => {
    host.mv = createMetadata('Value', undefined);
    fixture.detectChanges();
    expect(span.innerHTML).toBe('Value');
    expect(span.hasAttribute('lang')).toBeFalse();
  });

  it('renders empty string when value is undefined', () => {
    host.mv = createMetadata(undefined, 'en');
    fixture.detectChanges();
    expect(span.innerHTML).toBe('');
    expect(span.getAttribute('lang')).toBe('en');
  });

  it('sets innerHTML allowing markup', () => {
    host.mv = createMetadata('<em>Italic</em>', 'en');
    fixture.detectChanges();
    expect(span.innerHTML.toLowerCase()).toBe('<em>italic</em>');
  });

  it('sanitizes the value before setting innerHTML', () => {
    const sanitizeSpy = spyOn(sanitizer, 'sanitize').and.callThrough();
    host.mv = createMetadata('<em>Italic</em>', 'en');
    fixture.detectChanges();
    expect(sanitizeSpy).toHaveBeenCalledWith(jasmine.any(Number), '<em>Italic</em>');
  });

  it('strips out script tags from the value (XSS protection)', () => {
    host.mv = createMetadata('<script>alert("XSS")</script>Safe text', 'en');
    fixture.detectChanges();
    expect(span.innerHTML).not.toContain('<script');
    expect(span.innerHTML).toContain('Safe text');
  });

  it('strips out inline event handlers from the value (XSS protection)', () => {
    host.mv = createMetadata('<img src="x" onerror="document.body.insertAdjacentHTML(\'afterbegin\',\'<h1>XSS!</h1>\')">', 'en');
    fixture.detectChanges();
    expect(span.innerHTML).not.toContain('onerror');
    expect(document.body.querySelector('h1')).toBeNull();
  });

  describe('markdown support', () => {
    let md: HTMLElement;
    let mdInline: HTMLElement;
    let originalEnabled: boolean;

    beforeAll(async () => {
      await import('markdown-it');
    });

    beforeEach(() => {
      originalEnabled = environment.markdown.enabled;
      md = fixture.nativeElement.querySelector('#md');
      mdInline = fixture.nativeElement.querySelector('#md-inline');
    });

    afterEach(() => {
      environment.markdown.enabled = originalEnabled;
    });

    it('does not render markdown by default, even when enabled in the configuration', () => {
      environment.markdown.enabled = true;
      host.mv = createMetadata('**bold**', 'en');
      fixture.detectChanges();
      expect(span.innerHTML).toBe('**bold**');
    });

    it('renders markdown when requested and enabled in the configuration', async () => {
      environment.markdown.enabled = true;
      host.mv = createMetadata('**bold**', 'en');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(md.innerHTML).toContain('<strong>bold</strong>');
      expect(md.innerHTML).toContain('<p>');
      expect(md.getAttribute('lang')).toBe('en');
    });

    it('renders inline markdown without block wrappers', async () => {
      environment.markdown.enabled = true;
      host.mv = createMetadata('**bold**', 'en');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mdInline.innerHTML).toBe('<strong>bold</strong>');
    });

    it('does not render markdown when disabled in the configuration', async () => {
      environment.markdown.enabled = false;
      host.mv = createMetadata('**bold**', 'en');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(md.innerHTML).toBe('**bold**');
    });

    it('sanitizes the rendered markdown', async () => {
      environment.markdown.enabled = true;
      host.mv = createMetadata('**bold**<script>alert(1)</script>', 'en');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(md.innerHTML).toContain('<strong>bold</strong>');
      expect(md.innerHTML).not.toContain('<script');
    });

    it('clears the content when the metadata is set to null', async () => {
      environment.markdown.enabled = true;
      host.mv = createMetadata('**bold**', 'en');
      fixture.detectChanges();
      await fixture.whenStable();
      host.mv = null;
      fixture.detectChanges();
      await fixture.whenStable();
      expect(md.innerHTML).toBe('');
    });
  });
});
