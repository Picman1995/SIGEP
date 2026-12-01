import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Appointment, appointmentStatusLabel, Doctor, Patient } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-appointments',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Agenda</p>
          <h1>Citas</h1>
          <p class="lede">Cada cita vincula un paciente activo con un médico del plantel.</p>
        </div>
        @if (canWrite) {
          <button class="btn primary" type="button" (click)="openCreate()">Nueva cita</button>
        }
      </header>
      <section class="card">
        @if (rows.length === 0) {
          <p class="empty">No hay citas cargadas.</p>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Cuándo</th><th>Paciente</th><th>Médico</th><th>Motivo</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                @for (item of rows; track item.id) {
                  <tr>
                    <td>{{ item.scheduledAt | date:'dd/MM/yyyy HH:mm' }}</td>
                    <td>{{ item.patientName }}</td>
                    <td>{{ item.doctorName }}<small>{{ item.specialty }}</small></td>
                    <td>{{ item.reason }}</td>
                    <td><span class="badge" [class.info]="item.status === 'PROGRAMADA'" [class.ok]="item.status === 'ATENDIDA'" [class.muted]="item.status === 'CANCELADA'">{{ label(item.status) }}</span></td>
                    <td class="row-actions">
                      @if (canWrite) {
                        <button class="btn tiny ghost" type="button" (click)="openEdit(item)">Editar</button>
                        <button class="btn tiny danger" type="button" (click)="pending = item">Eliminar</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </section>

    @if (open) {
      <div class="overlay">
        <form class="dialog" [formGroup]="form" (ngSubmit)="save()">
          <header class="dialog-head">
            <div>
              <p class="eyebrow">{{ selected ? 'Modificación' : 'Alta' }}</p>
              <h2>{{ selected ? 'Editar cita' : 'Nueva cita' }}</h2>
            </div>
          </header>
          <div class="field-grid">
            <label class="field">
              <span>Paciente</span>
              <select formControlName="patientId">
                <option value="">Elegir</option>
                @for (patient of activePatients; track patient.id) {
                  <option [value]="patient.id">{{ patient.lastName }}, {{ patient.firstName }}</option>
                }
              </select>
            </label>
            <label class="field">
              <span>Médico</span>
              <select formControlName="doctorId">
                <option value="">Elegir</option>
                @for (doctor of activeDoctors; track doctor.id) {
                  <option [value]="doctor.id">{{ doctor.fullName }} · {{ doctor.specialty }}</option>
                }
              </select>
            </label>
            <label class="field"><span>Fecha y hora</span><input type="datetime-local" formControlName="scheduledAt" /></label>
            <label class="field">
              <span>Estado</span>
              <select formControlName="status">
                <option value="PROGRAMADA">Programada</option>
                <option value="ATENDIDA">Atendida</option>
                <option value="CANCELADA">Cancelada</option>
              </select>
            </label>
            <label class="field wide"><span>Motivo</span><input formControlName="reason" /></label>
          </div>
          @if (formError) { <p class="form-error">{{ formError }}</p> }
          <div class="actions">
            <button class="btn ghost" type="button" (click)="open = false">Cancelar</button>
            <button class="btn primary" type="submit" [disabled]="saving">{{ saving ? 'Guardando…' : 'Guardar' }}</button>
          </div>
        </form>
      </div>
    }

    @if (pending) {
      <div class="overlay">
        <article class="dialog narrow">
          <h2>Eliminar cita</h2>
          <p class="lede">Se elimina la cita de {{ pending.patientName }} con {{ pending.doctorName }}.</p>
          <div class="actions">
            <button class="btn ghost" type="button" (click)="pending = null">Volver</button>
            <button class="btn danger" type="button" (click)="remove()">Eliminar</button>
          </div>
        </article>
      </div>
    }
  `
})
export class AppointmentsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  rows: Appointment[] = [];
  patients: Patient[] = [];
  doctors: Doctor[] = [];
  open = false;
  selected: Appointment | null = null;
  pending: Appointment | null = null;
  saving = false;
  formError = '';
  readonly form = this.fb.group({
    patientId: ['', Validators.required],
    doctorId: ['', Validators.required],
    scheduledAt: ['', Validators.required],
    reason: ['', Validators.required],
    status: ['PROGRAMADA', Validators.required]
  });

  get canWrite(): boolean {
    return this.auth.hasRole('ADMIN', 'USER');
  }

  get activePatients(): Patient[] {
    return this.patients.filter((patient) => patient.status === 'ACTIVO' || patient.id === this.selected?.patientId);
  }

  get activeDoctors(): Doctor[] {
    return this.doctors.filter((doctor) => doctor.active || doctor.id === this.selected?.doctorId);
  }

  ngOnInit(): void {
    this.load();
    this.api.patients().subscribe((rows) => this.patients = rows);
    this.api.doctors().subscribe((rows) => this.doctors = rows);
  }

  label = appointmentStatusLabel;

  openCreate(): void {
    this.selected = null;
    this.form.reset({ patientId: '', doctorId: '', scheduledAt: '', reason: '', status: 'PROGRAMADA' });
    this.formError = '';
    this.open = true;
  }

  openEdit(item: Appointment): void {
    this.selected = item;
    this.form.reset({
      patientId: String(item.patientId),
      doctorId: String(item.doctorId),
      scheduledAt: item.scheduledAt.slice(0, 16),
      reason: item.reason,
      status: item.status
    });
    this.formError = '';
    this.open = true;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError = 'Elegí paciente, médico, fecha y motivo.';
      return;
    }
    const value = this.form.getRawValue();
    const when = value.scheduledAt ?? '';
    const body = {
      patientId: Number(value.patientId),
      doctorId: Number(value.doctorId),
      scheduledAt: when.length === 16 ? `${when}:00` : when,
      reason: value.reason ?? '',
      status: (value.status ?? 'PROGRAMADA') as Appointment['status']
    };
    this.saving = true;
    const request = this.selected ? this.api.updateAppointment(this.selected.id, body) : this.api.createAppointment(body);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.open = false;
        this.toast.ok(this.selected ? 'Cita actualizada' : 'Cita registrada');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.formError = errorMessage(err, 'No se pudo guardar la cita');
      }
    });
  }

  remove(): void {
    if (!this.pending) return;
    this.api.deleteAppointment(this.pending.id).subscribe({
      next: () => {
        this.pending = null;
        this.toast.ok('Cita eliminada');
        this.load();
      },
      error: (err) => {
        this.pending = null;
        this.toast.err(errorMessage(err, 'No se pudo eliminar la cita'));
      }
    });
  }

  private load(): void {
    this.api.appointments().subscribe({
      next: (rows) => this.rows = rows,
      error: (err) => this.toast.err(errorMessage(err, 'No se pudo cargar la agenda'))
    });
  }
}
