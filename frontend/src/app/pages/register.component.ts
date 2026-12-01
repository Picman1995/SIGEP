import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/api-error';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth">
      <aside class="auth-aside">
        <div class="brand">
          <span class="brand-mark"></span>
          <span>SIGEP</span>
        </div>
        <div>
          <p class="eyebrow light">Registro</p>
          <h1>Una cuenta para recepción</h1>
          <p class="aside-copy">El alta pública crea un usuario de recepción. Administración y calidad se asignan desde el padrón de usuarios.</p>
        </div>
        <p class="aside-foot">Gestión hospitalaria · Asunción</p>
      </aside>
      <div class="auth-panel">
        <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()">
          <p class="eyebrow">Nueva cuenta</p>
          <h2>Crear usuario</h2>
          <label class="field">
            <span>Nombre completo</span>
            <input formControlName="fullName" />
          </label>
          <label class="field">
            <span>Usuario</span>
            <input formControlName="username" autocomplete="username" />
          </label>
          <label class="field">
            <span>Correo</span>
            <input type="email" formControlName="email" autocomplete="email" />
          </label>
          <label class="field">
            <span>Contraseña</span>
            <input type="password" formControlName="password" autocomplete="new-password" />
          </label>
          @if (error) { <p class="form-error">{{ error }}</p> }
          <button class="btn primary wide" type="submit" [disabled]="loading">{{ loading ? 'Creando…' : 'Crear cuenta' }}</button>
          <p class="linkline">¿Ya tenés acceso? <a routerLink="/login">Ingresar</a></p>
        </form>
      </div>
    </section>
  `
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  loading = false;
  error = '';
  readonly form = this.fb.group({
    fullName: ['', Validators.required],
    username: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  constructor() {
    if (this.auth.isLoggedIn()) this.router.navigateByUrl('/app');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error = 'Revisá los datos. La contraseña necesita al menos 8 caracteres.';
      return;
    }
    this.loading = true;
    this.error = '';
    const value = this.form.getRawValue();
    this.auth.register({
      fullName: value.fullName ?? '',
      username: value.username ?? '',
      email: value.email ?? '',
      password: value.password ?? ''
    }).subscribe({
      next: () => this.router.navigateByUrl('/app'),
      error: (err) => {
        this.loading = false;
        this.error = errorMessage(err, 'No se pudo crear la cuenta');
      }
    });
  }
}
