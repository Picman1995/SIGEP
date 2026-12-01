import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Role, roleLabel, UserRow } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-users',
  imports: [FormsModule],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Accesos</p>
          <h1>Usuarios</h1>
          <p class="lede">Administración ve todo el sistema. Recepción opera el padrón. Calidad revisa fichas sin modificarlas.</p>
        </div>
      </header>
      <section class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Persona</th><th>Usuario</th><th>Rol</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              @for (user of rows; track user.id) {
                <tr>
                  <td><strong>{{ user.fullName }}</strong><small>{{ user.email }}</small></td>
                  <td>{{ user.username }}</td>
                  <td>
                    <select [(ngModel)]="user.role" [disabled]="isSelf(user)">
                      <option value="ADMIN">Administración</option>
                      <option value="USER">Recepción</option>
                      <option value="QUALITY">Calidad</option>
                    </select>
                  </td>
                  <td>
                    <label class="check compact">
                      <input type="checkbox" [(ngModel)]="user.active" [disabled]="isSelf(user)" />
                      <span>{{ user.active ? 'Activo' : 'Desactivado' }}</span>
                    </label>
                  </td>
                  <td class="row-actions">
                    @if (isSelf(user)) {
                      <span class="badge info">Sesión actual</span>
                    } @else {
                      <button class="btn tiny primary" type="button" (click)="save(user)">Guardar</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </section>
  `
})
export class UsersComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  rows: UserRow[] = [];

  ngOnInit(): void {
    this.api.users().subscribe({
      next: (rows) => this.rows = rows,
      error: (err) => this.toast.err(errorMessage(err, 'No se pudieron cargar los usuarios'))
    });
  }

  isSelf(user: UserRow): boolean {
    return user.username === this.auth.user()?.username;
  }

  save(user: UserRow): void {
    this.api.updateUser(user.id, { role: user.role as Role, active: user.active }).subscribe({
      next: (saved) => {
        Object.assign(user, saved);
        this.toast.ok(`${saved.fullName} quedó como ${roleLabel(saved.role).toLowerCase()}`);
      },
      error: (err) => this.toast.err(errorMessage(err, 'No se pudo actualizar el usuario'))
    });
  }
}
