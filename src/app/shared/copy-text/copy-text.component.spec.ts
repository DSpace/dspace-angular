import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';

import { CopyTextComponent } from './copy-text.component';

describe('CopyTextComponent', () => {
  let fixture: ComponentFixture<CopyTextComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TranslateModule.forRoot(), CopyTextComponent] });
    fixture = TestBed.createComponent(CopyTextComponent);
    fixture.componentRef.setInput('text', 'COLLECTION_x_ADMIN');
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  async function click(): Promise<void> {
    await fixture.componentInstance.copy();
    fixture.detectChanges();
  }

  it('should show the text', () => {
    expect(el.textContent).toContain('COLLECTION_x_ADMIN');
  });

  it('should copy when the button is clicked', () => {
    const copy = spyOn(fixture.componentInstance, 'copy').and.resolveTo();
    el.querySelector('button').click();
    expect(copy).toHaveBeenCalled();
  });

  it('should copy the text and say so', async () => {
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    await click();
    expect(write).toHaveBeenCalledWith('COLLECTION_x_ADMIN');
    expect(fixture.componentInstance.state()).toBe('copied');
    expect(el.querySelector('.fa-check')).not.toBeNull();
    expect(el.querySelector('[aria-live]').textContent).toContain('copy-text.copied');
  });

  it('should fall back to execCommand when the browser refuses the clipboard', async () => {
    spyOn(navigator.clipboard, 'writeText').and.rejectWith(new DOMException('no', 'NotAllowedError'));
    const exec = spyOn(document, 'execCommand').and.returnValue(true);
    await click();
    expect(exec).toHaveBeenCalledWith('copy');
    expect(fixture.componentInstance.state()).toBe('copied');
  });

  it('should say when it could not copy', async () => {
    spyOn(navigator.clipboard, 'writeText').and.rejectWith(new DOMException('no', 'NotAllowedError'));
    spyOn(document, 'execCommand').and.returnValue(false);
    await click();
    expect(fixture.componentInstance.state()).toBe('failed');
    expect(el.querySelector('.fa-times')).not.toBeNull();
  });
});
