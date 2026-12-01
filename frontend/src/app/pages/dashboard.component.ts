import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { appointmentStatusLabel, Dashboard, patientStatusLabel } from '../core/models';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Panel</p>
          <h1>Hola, {{ firstName }}</h1>
          <p class="lede">El padrón concentra el alta, la consulta, la modificación y la baja de pacientes.</p>
        </div>
        <a class="btn primary" routerLink="/app/pacientes">Ir a pacientes</a>
      </header>
      @if (data) {
        <div class="stats">
          <article><span>Pacientes activos</span><strong>{{ data.activePatients }}</strong></article>
          <article><span>De baja</span><strong>{{ data.inactivePatients }}</strong></article>
          <article><span>Citas de hoy</span><strong>{{ data.appointmentsToday }}</strong></article>
          <article><span>Revisiones de calidad</span><strong>{{ data.qualityReviews }}</strong></article>
        </div>
        <div class="split">
          <section class="card">
            <header class="card-head"><h2>Últimos pacientes</h2><a routerLink="/app/pacientes">Ver padrón</a></header>
            @if (data.recentPatients.length === 0) {
              <p class="empty">Todavía no hay pacientes cargados.</p>
            } @else {
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th>Paciente</th><th>Documento</th><th>Estado</th></tr></thead>
                  <tbody>
                    @for (patient of data.recentPatients; track patient.id) {
                      <tr>
                        <td>{{ patient.lastName }}, {{ patient.firstName }}</td>
                        <td>{{ patient.documentNumber }}</td>
                        <td><span class="badge" [class.ok]="patient.status === 'ACTIVO'" [class.muted]="patient.status === 'INACTIVO'">{{ patientLabel(patient.status) }}</span></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>
          <section class="card">
            <header class="card-head"><h2>Próximas citas</h2><a routerLink="/app/citas">Ver agenda</a></header>
            @if (data.upcomingAppointments.length === 0) {
              <p class="empty">No hay citas programadas por delante.</p>
            } @else {
              <ul class="agenda">
                @for (item of data.upcomingAppointments; track item.id) {
                  <li>
                    <time>{{ item.scheduledAt | date:'dd/MM HH:mm' }}</time>
                    <div>
                      <strong>{{ item.patientName }}</strong>
                      <span>{{ item.doctorName }} · {{ item.reason }}</span>
                    </div>
                    <em>{{ visitLabel(item.status) }}</em>
                  </li>
                }
              </ul>
            }
          </section>
        </div>
      } @else {
        <p class="empty">Cargando el panel…</p>
      }
    </section>
  `
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  data: Dashboard | null = null;

  get firstName(): string {
    return this.auth.user()?.fullName.split(' ')[0] ?? '';
  }

  ngOnInit(): void {
    this.api.dashboard().subscribe((data) => this.data = data);
  }

  patientLabel = patientStatusLabel;
  visitLabel = appointmentStatusLabel;
}
