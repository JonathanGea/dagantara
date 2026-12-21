import { ElementRef, afterEveryRender, inject } from '@angular/core';

export class ScreenFocus {
  private readonly root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private pending?: { selector: string; from: Element | null };

  constructor() {
    afterEveryRender(() => {
      const pending = this.pending;
      this.pending = undefined;
      if (!pending) return;
      const active = document.activeElement;
      if (active === pending.from || (active === document.body && !pending.from?.isConnected)) {
        this.root.querySelector<HTMLElement>(pending.selector)?.focus();
      }
    });
  }

  to(selector: string, from = document.activeElement): void {
    this.pending = { selector, from };
  }
}
