import {
  Directive,
  ElementRef,
  inject,
  Input,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { Subject } from 'rxjs';

import { MarkdownRenderService } from './markdown-render.service';

@Directive({
  selector: '[dsMarkdown]',
})
export class MarkdownDirective implements OnInit, OnDestroy {

  @Input() dsMarkdown: string;
  private alive$ = new Subject<boolean>();

  el: HTMLElement;

  private readonly markdownRenderService = inject(MarkdownRenderService);

  constructor(private elementRef: ElementRef) {
    this.el = elementRef.nativeElement;
  }

  ngOnInit() {
    void this.render(this.dsMarkdown);
  }

  async render(value: string, forcePreview = false): Promise<void> {
    await this.markdownRenderService.render(this.el, value, {
      forcePreview,
      abort$: this.alive$,
    });
  }

  ngOnDestroy() {
    this.alive$.next(false);
  }
}
