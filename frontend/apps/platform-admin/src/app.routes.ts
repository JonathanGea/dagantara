import { Component } from '@angular/core';
import { Routes } from '@angular/router';

@Component({
  template: `
    <main class="min-h-screen bg-slate-100 px-6 py-16 text-slate-900">
      <section class="mx-auto max-w-2xl rounded-xl bg-white p-8 shadow-sm">
        <p class="text-sm font-medium text-slate-600">Dagantara</p>
        <h1 class="mt-2 text-3xl font-semibold">Admin Platform</h1>
        <p class="mt-3 text-sm text-slate-600">Titik masuk pengelolaan platform.</p>
      </section>
    </main>
  `,
})
class PlatformEntryPage {}

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', title: 'Admin Platform | Dagantara', component: PlatformEntryPage },
  { path: '**', redirectTo: 'login' },
];
