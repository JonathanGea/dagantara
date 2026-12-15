import { Component, input, output } from '@angular/core';

@Component({
  selector: 'admin-access-recovery',
  template: `
    <section aria-labelledby="access-recovery-title">
      <h1 id="access-recovery-title">Izin belum dapat dimuat</h1>
      <p role="alert">Periksa koneksi Anda, lalu coba lagi untuk membuka halaman ini.</p>
      <button type="button" [disabled]="busy()" (click)="retry.emit()">
        {{ busy() ? 'Memeriksa…' : 'Coba lagi' }}
      </button>
    </section>
  `,
  styles: `
    h1 { margin: 0 0 8px; font-size: var(--admin-title); font-weight: 700; line-height: 1.2; }
    p { margin: 0 0 16px; color: var(--admin-muted); }
    button { padding: 8px 14px; border-radius: var(--admin-radius); background: var(--admin-ink); color: var(--admin-on-ink); }
    button:disabled { opacity: .55; }
  `,
})
export class AccessRecovery {
  readonly busy = input(false);
  readonly retry = output<void>();
}
