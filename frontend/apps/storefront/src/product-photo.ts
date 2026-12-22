import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-product-photo',
  template: `
    @if (url(); as source) {
      @if (failedUrl() !== source) {
        <img [src]="source" [alt]="alt()" [loading]="loading()" referrerpolicy="no-referrer"
             (error)="failedUrl.set(source)">
      } @else {
        <span class="photo-empty">Foto belum tersedia</span>
      }
    } @else {
      <span class="photo-empty">Foto belum tersedia</span>
    }
  `,
})
export class ProductPhoto {
  readonly url = input.required<string | null>();
  readonly alt = input('');
  readonly loading = input<'lazy' | 'eager'>('lazy');
  protected readonly failedUrl = signal<string | null>(null);
}
