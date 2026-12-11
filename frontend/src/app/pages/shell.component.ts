import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { roleLabel } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <a class="side-brand" routerLink="/app">
          <span class="brand-mark"></span>
          <span>
            <strong>SIGEP</strong>
            <small>Gestión hospitalaria</small>
          </span>
        </a>
        <nav>
          <a routerLink="/app" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Inicio</a>
          <a routerLink="/app/pacientes" routerLinkActive="active">Pacientes</a>
          <a routerLink="/app/medicos" routerLinkActive="active">Médicos</a>
          @if (auth.hasRole('ADMIN')) {
            <a routerLink="/app/especialidades" routerLinkActive="active">Especialidades</a>
          }
          <a routerLink="/app/citas" routerLinkActive="active">Citas</a>
          @if (auth.hasRole('ADMIN', 'QUALITY')) {
            <a routerLink="/app/calidad" routerLinkActive="active">Calidad</a>
          }
          @if (auth.hasRole('ADMIN')) {
            <a routerLink="/app/usuarios" routerLinkActive="active">Usuarios</a>
            <a routerLink="/app/auditoria" routerLinkActive="active">Auditoría</a>
          }
        </nav>
        <div class="side-foot">
          <p>{{ auth.user()?.fullName }}</p>
          <span class="chip">{{ label }}</span>
          <button class="btn ghost tiny" type="button" (click)="logout()">Salir</button>
        </div>
      </aside>
      <section class="workspace">
        <router-outlet></router-outlet>
      </section>
      @if (toast.message(); as item) {
        <div class="toast" [class.ok]="item.kind === 'ok'" [class.err]="item.kind === 'err'">{{ item.text }}</div>
      }
    </div>
  `
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  get label(): string {
    const role = this.auth.user()?.role;
    return role ? roleLabel(role) : '';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
