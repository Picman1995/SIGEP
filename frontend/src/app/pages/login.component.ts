import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/api-error';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth">
      <aside class="auth-aside">
        <div class="brand">
          <span class="brand-mark"></span>
          <span>Universidad Gran Asunción</span>
        </div>
        <div>
          <p class="eyebrow light">Taller Integral de Sistemas Informáticos</p>
          <h1>SIGEP</h1>
          <p class="aside-copy">Sistema de Administración Hospitalaria para la Gestión de Pacientes.</p>
          <div class="ops">
            <article><strong>Registrar</strong><span>Alta de nuevos pacientes</span></article>
            <article><strong>Consultar</strong><span>Búsqueda y listado general</span></article>
            <article><strong>Modificar</strong><span>Actualización de datos</span></article>
            <article><strong>Eliminar</strong><span>Baja con confirmación</span></article>
          </div>
        </div>
        <p class="aside-foot">Tadeo Ramírez · Merlina Acosta · César Cubilla · Ivan Gomez</p>
      </aside>
      <div class="auth-panel">
        <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()">
          <p class="eyebrow">Ingreso</p>
          <h2>Bienvenido al padrón</h2>
          <p class="hint">Usá tu usuario institucional para continuar.</p>
          <label class="field">
            <span>Usuario</span>
            <input formControlName="username" autocomplete="username" />
          </label>
          <label class="field">
            <span>Contraseña</span>
            <input type="password" formControlName="password" autocomplete="current-password" />
          </label>
          @if (error) { <p class="form-error">{{ error }}</p> }
          <button class="btn primary wide" type="submit" [disabled]="loading">{{ loading ? 'Ingresando…' : 'Ingresar' }}</button>
          <p class="linkline">¿Primera vez? <a routerLink="/registro">Crear una cuenta de recepción</a></p>
        </form>
      </div>
    </section>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  loading = false;
  error = '';
  readonly form = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });

  constructor() {
    if (this.auth.isLoggedIn()) this.router.navigateByUrl('/app');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error = 'Completá usuario y contraseña';
      return;
    }
    this.loading = true;
    this.error = '';
    const value = this.form.getRawValue();
    this.auth.login({ username: value.username ?? '', password: value.password ?? '' }).subscribe({
      next: () => this.router.navigateByUrl('/app'),
      error: (err) => {
        this.loading = false;
        this.error = errorMessage(err, 'No se pudo ingresar');
      }
    });
  }
}
