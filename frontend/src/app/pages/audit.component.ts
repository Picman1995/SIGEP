import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/api-error';
import { AuditEvent, auditActionLabel } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-audit',
  imports: [DatePipe],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Administración</p>
          <h1>Auditoría</h1>
          <p class="lede">Quién hizo cada alta, cambio o baja. Solo administración puede verlo.</p>
        </div>
      </header>
      <section class="card">
        @if (rows.length === 0) {
          <p class="empty">Todavía no hay movimientos.</p>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Fecha</th><th>Quién</th><th>Acción</th><th>Módulo</th><th>Detalle</th></tr></thead>
              <tbody>
                @for (item of rows; track item.id) {
                  <tr>
                    <td>{{ item.occurredAt | date:'dd/MM/yyyy HH:mm' }}</td>
                    <td>{{ item.actorName }}</td>
                    <td><span class="badge info">{{ label(item.action) }}</span></td>
                    <td>{{ item.entityName }}</td>
                    <td>{{ item.detail }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </section>
  `
})
export class AuditComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  rows: AuditEvent[] = [];

  ngOnInit(): void {
    this.api.audit().subscribe({
      next: (rows) => this.rows = rows,
      error: (err) => this.toast.err(errorMessage(err, 'No se pudo cargar la auditoría'))
    });
  }

  label(action: string): string {
    return auditActionLabel(action);
  }
}
