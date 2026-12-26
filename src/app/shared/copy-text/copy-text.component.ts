import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  signal,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

/** What the last click on the button did. */
export type CopyState = 'idle' | 'copied' | 'failed';

/**
 * A text, such as an id, with a button that copies it to the clipboard. The
 * button shows on hover and keyboard focus (always on touch screens).
 */
@Component({
  selector: 'ds-copy-text',
  templateUrl: './copy-text.component.html',
  styleUrls: ['./copy-text.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslateModule,
  ],
})
export class CopyTextComponent {

  /** The text shown and copied. */
  @Input({ required: true }) text: string;

  /** Whether the last copy succeeded; back to idle after two seconds. */
  readonly state = signal<CopyState>('idle');

  private readonly document = inject(DOCUMENT);
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Copy the text to the clipboard and show whether it worked. */
  async copy(): Promise<void> {
    this.show(await this.write(this.text) ? 'copied' : 'failed');
  }

  /** navigator.clipboard needs a secure context; plain http sites fall back to execCommand */
  private async write(text: string): Promise<boolean> {
    const clipboard = this.document.defaultView?.navigator?.clipboard;
    if (clipboard && this.document.defaultView.isSecureContext) {
      try {
        await clipboard.writeText(text);
        return true;
      } catch (e) {
        // NotAllowedError: the browser refused (permission, page not focused); try the old way below
        if (!(e instanceof DOMException)) {
          throw e;
        }
      }
    }
    const area = this.document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    this.document.body.appendChild(area);
    area.select();
    const ok = this.document.execCommand('copy');
    area.remove();
    return ok;
  }

  private show(state: CopyState): void {
    this.state.set(state);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.state.set('idle'), 2000);
  }
}
