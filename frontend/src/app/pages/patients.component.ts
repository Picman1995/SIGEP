import { DatePipe } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Patient, PatientStatus, patientStatusLabel } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-patients',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Padrón</p>
          <h1>Pacientes</h1>
          <p class="lede">{{ visible.length }} registro{{ visible.length === 1 ? '' : 's' }} en esta vista.</p>
        </div>
        @if (canWrite) {
          <button class="btn primary" type="button" (click)="openCreate()">Nuevo paciente</button>
        }
      </header>
      <div class="toolbar">
        <input placeholder="Buscar por nombre, apellido o documento" (input)="onQuery($event)" />
        <select (change)="onStatus($event)">
          <option value="">Todos los estados</option>
          <option value="ACTIVO">Activos</option>
          <option value="INACTIVO">De baja</option>
        </select>
      </div>
      <section class="card">
        @if (visible.length === 0) {
          <p class="empty">No hay pacientes para mostrar.</p>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Paciente</th>
                  <th>Edad</th>
                  <th>Teléfono</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (patient of visible; track patient.id) {
                  <tr>
                    <td>{{ patient.documentNumber }}</td>
                    <td>
                      <strong>{{ patient.lastName }}, {{ patient.firstName }}</strong>
                      <small>{{ patient.sex }} · {{ patient.bloodType || 'Sin grupo' }}</small>
                    </td>
                    <td>{{ patient.age }}</td>
                    <td>{{ patient.phone }}</td>
                    <td><span class="badge" [class.ok]="patient.status === 'ACTIVO'" [class.muted]="patient.status === 'INACTIVO'">{{ label(patient.status) }}</span></td>
                    <td class="row-actions">
                      <button class="btn tiny ghost" type="button" (click)="openView(patient)">Ver</button>
                      @if (canWrite) {
                        <button class="btn tiny ghost" type="button" (click)="openEdit(patient)">Editar</button>
                        <button class="btn tiny ghost" type="button" (click)="askStatus(patient)">{{ patient.status === 'ACTIVO' ? 'Baja' : 'Alta' }}</button>
                      }
                      @if (canDelete) {
                        <button class="btn tiny danger" type="button" (click)="askDelete(patient)">Eliminar</button>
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

    @if (mode === 'view' && selected) {
      <div class="overlay" (click)="close()">
        <article class="dialog" (click)="$event.stopPropagation()">
          <header class="dialog-head">
            <div>
              <p class="eyebrow">Ficha</p>
              <h2>{{ selected.firstName }} {{ selected.lastName }}</h2>
            </div>
            <button class="btn tiny ghost" type="button" (click)="close()">Cerrar</button>
          </header>
          <dl class="facts">
            <div><dt>Documento</dt><dd>{{ selected.documentNumber }}</dd></div>
            <div><dt>Edad</dt><dd>{{ selected.age }}</dd></div>
            <div><dt>Sexo</dt><dd>{{ selected.sex }}</dd></div>
            <div><dt>Grupo</dt><dd>{{ selected.bloodType || 'No informado' }}</dd></div>
            <div><dt>Teléfono</dt><dd>{{ selected.phone }}</dd></div>
            <div><dt>Estado</dt><dd>{{ label(selected.status) }}</dd></div>
            <div class="wide"><dt>Dirección</dt><dd>{{ selected.address }}</dd></div>
            <div><dt>Alta</dt><dd>{{ selected.createdAt | date:'dd/MM/yyyy HH:mm' }}</dd></div>
          </dl>
        </article>
      </div>
    }

    @if (mode === 'form') {
      <div class="overlay">
        <form class="dialog" [formGroup]="form" (ngSubmit)="save()">
          <header class="dialog-head">
            <div>
              <p class="eyebrow">{{ selected ? 'Modificación' : 'Alta' }}</p>
              <h2>{{ selected ? 'Editar paciente' : 'Nuevo paciente' }}</h2>
            </div>
          </header>
          <div class="field-grid">
            <label class="field"><span>Documento</span><input formControlName="documentNumber" /></label>
            <label class="field"><span>Edad</span><input type="number" formControlName="age" min="0" max="120" /></label>
            <label class="field"><span>Nombre</span><input formControlName="firstName" /></label>
            <label class="field"><span>Apellido</span><input formControlName="lastName" /></label>
            <label class="field">
              <span>Sexo</span>
              <select formControlName="sex">
                <option value="">Elegir</option>
                <option>Masculino</option>
                <option>Femenino</option>
                <option>Otro</option>
              </select>
            </label>
            <label class="field">
              <span>Grupo sanguíneo</span>
              <select formControlName="bloodType">
                <option value="">No informado</option>
                <option>O+</option><option>O-</option><option>A+</option><option>A-</option>
                <option>B+</option><option>B-</option><option>AB+</option><option>AB-</option>
              </select>
            </label>
            <label class="field"><span>Teléfono</span><input formControlName="phone" /></label>
            <label class="field wide"><span>Dirección</span><input formControlName="address" /></label>
          </div>
          @if (formError) { <p class="form-error">{{ formError }}</p> }
          <div class="actions">
            <button class="btn ghost" type="button" (click)="close()">Cancelar</button>
            <button class="btn primary" type="submit" [disabled]="saving">{{ saving ? 'Guardando…' : 'Guardar' }}</button>
          </div>
        </form>
      </div>
    }

    @if (confirm) {
      <div class="overlay">
        <article class="dialog narrow">
          <h2>{{ confirm.title }}</h2>
          <p class="lede">{{ confirm.text }}</p>
          <div class="actions">
            <button class="btn ghost" type="button" (click)="confirm = null">Volver</button>
            <button class="btn" [class.danger]="confirm.danger" [class.primary]="!confirm.danger" type="button" (click)="runConfirm()">{{ confirm.action }}</button>
          </div>
        </article>
      </div>
    }
  `
})
export class PatientsComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private timer = 0;
  rows: Patient[] = [];
  query = '';
  status = '';
  mode: 'form' | 'view' | null = null;
  selected: Patient | null = null;
  saving = false;
  formError = '';
  confirm: { title: string; text: string; action: string; danger: boolean; run: () => void } | null = null;
  readonly form = this.fb.group({
    documentNumber: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    age: [null as number | null, [Validators.required, Validators.min(0), Validators.max(120)]],
    sex: ['', Validators.required],
    phone: ['', Validators.required],
    address: ['', Validators.required],
    bloodType: ['']
  });

  get canWrite(): boolean {
    return this.auth.hasRole('ADMIN', 'USER');
  }

  get canDelete(): boolean {
    return this.auth.hasRole('ADMIN');
  }

  get visible(): Patient[] {
    return this.status ? this.rows.filter((row) => row.status === this.status) : this.rows;
  }

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.timer);
  }

  label = patientStatusLabel;

  onQuery(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.query = value.trim();
      this.load();
    }, 250);
  }

  onStatus(event: Event): void {
    this.status = (event.target as HTMLSelectElement).value;
  }

  openCreate(): void {
    this.selected = null;
    this.form.reset({ documentNumber: '', firstName: '', lastName: '', age: null, sex: '', phone: '', address: '', bloodType: '' });
    this.formError = '';
    this.mode = 'form';
  }

  openEdit(patient: Patient): void {
    this.selected = patient;
    this.form.reset({
      documentNumber: patient.documentNumber,
      firstName: patient.firstName,
      lastName: patient.lastName,
      age: patient.age,
      sex: patient.sex,
      phone: patient.phone,
      address: patient.address,
      bloodType: patient.bloodType ?? ''
    });
    this.formError = '';
    this.mode = 'form';
  }

  openView(patient: Patient): void {
    this.selected = patient;
    this.mode = 'view';
  }

  close(): void {
    this.mode = null;
    this.selected = null;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError = 'Completá los datos obligatorios. La edad va de 0 a 120.';
      return;
    }
    const value = this.form.getRawValue();
    const body = {
      documentNumber: value.documentNumber ?? '',
      firstName: value.firstName ?? '',
      lastName: value.lastName ?? '',
      age: Number(value.age),
      sex: value.sex ?? '',
      phone: value.phone ?? '',
      address: value.address ?? '',
      bloodType: value.bloodType ? value.bloodType : null
    };
    this.saving = true;
    this.formError = '';
    const editing = !!this.selected;
    const request = this.selected ? this.api.updatePatient(this.selected.id, body) : this.api.createPatient(body);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.close();
        this.toast.ok(editing ? 'Paciente actualizado' : 'Paciente registrado');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.formError = errorMessage(err, 'No se pudo guardar el paciente');
      }
    });
  }

  askStatus(patient: Patient): void {
    const next: PatientStatus = patient.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    this.confirm = {
      title: next === 'INACTIVO' ? 'Dar de baja' : 'Reactivar paciente',
      text: next === 'INACTIVO'
        ? `${patient.firstName} ${patient.lastName} deja de figurar como activo y no podrá recibir citas nuevas.`
        : `${patient.firstName} ${patient.lastName} vuelve al padrón activo.`,
      action: next === 'INACTIVO' ? 'Confirmar baja' : 'Confirmar alta',
      danger: next === 'INACTIVO',
      run: () => this.api.changePatientStatus(patient.id, next).subscribe({
        next: () => {
          this.confirm = null;
          this.toast.ok(next === 'INACTIVO' ? 'Paciente dado de baja' : 'Paciente reactivado');
          this.load();
        },
        error: (err) => {
          this.confirm = null;
          this.toast.err(errorMessage(err, 'No se pudo cambiar el estado'));
        }
      })
    };
  }

  askDelete(patient: Patient): void {
    this.confirm = {
      title: 'Eliminar paciente',
      text: `Se borra a ${patient.firstName} ${patient.lastName} junto con sus citas y revisiones. Esta acción no se puede deshacer.`,
      action: 'Eliminar',
      danger: true,
      run: () => this.api.deletePatient(patient.id).subscribe({
        next: () => {
          this.confirm = null;
          this.toast.ok('Paciente eliminado');
          this.load();
        },
        error: (err) => {
          this.confirm = null;
          this.toast.err(errorMessage(err, 'No se pudo eliminar'));
        }
      })
    };
  }

  runConfirm(): void {
    this.confirm?.run();
  }

  private load(): void {
    this.api.patients(this.query).subscribe({
      next: (rows) => this.rows = rows,
      error: (err) => this.toast.err(errorMessage(err, 'No se pudo cargar el padrón'))
    });
  }
}
