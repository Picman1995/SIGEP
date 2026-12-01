import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly message = signal<{ kind: 'ok' | 'err'; text: string } | null>(null);
  private timer = 0;

  ok(text: string): void {
    this.show('ok', text);
  }

  err(text: string): void {
    this.show('err', text);
  }

  private show(kind: 'ok' | 'err', text: string): void {
    this.message.set({ kind, text });
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.message.set(null), 3400);
  }
}
