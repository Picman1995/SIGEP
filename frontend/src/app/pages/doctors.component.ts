import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Doctor, Specialty } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-doctors',
  imports: [ReactiveFormsModule],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Equipo</p>
          <h1>Médicos</h1>
          <p class="lede">{{ rows.length }} profesional{{ rows.length === 1 ? '' : 'es' }} en el plantel.</p>
        </div>
        @if (canManage) {
          <button class="btn primary" type="button" (click)="openCreate()">Nuevo médico</button>
        }
      </header>
      <section class="card">
        @if (rows.length === 0) {
          <p class="empty">No hay médicos cargados.</p>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Profesional</th><th>Especialidad</th><th>Matrícula</th><th>Teléfono</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                @for (doctor of rows; track doctor.id) {
                  <tr>
                    <td><strong>{{ doctor.fullName }}</strong></td>
                    <td>{{ doctor.specialty }}</td>
                    <td>{{ doctor.licenseNumber }}</td>
                    <td>{{ doctor.phone }}</td>
                    <td><span class="badge" [class.ok]="doctor.active" [class.muted]="!doctor.active">{{ doctor.active ? 'Activo' : 'Inactivo' }}</span></td>
                    <td class="row-actions">
                      @if (canManage) {
                        <button class="btn tiny ghost" type="button" (click)="openEdit(doctor)">Editar</button>
                        <button class="btn tiny danger" type="button" (click)="askDelete(doctor)">Eliminar</button>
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
              <h2>{{ selected ? 'Editar médico' : 'Nuevo médico' }}</h2>
            </div>
          </header>
          <div class="field-grid">
            <label class="field wide"><span>Nombre completo</span><input formControlName="fullName" /></label>
            <label class="field"><span>Especialidad</span>
              <select formControlName="specialtyId">
                <option [ngValue]="null">Elegí una especialidad</option>
                @for (item of specialtyChoices; track item.id) {
                  <option [ngValue]="item.id">{{ item.name }}</option>
                }
              </select>
            </label>
            <label class="field"><span>Matrícula</span><input formControlName="licenseNumber" /></label>
            <label class="field"><span>Teléfono</span><input formControlName="phone" /></label>
            <label class="check"><input type="checkbox" formControlName="active" /><span>Activo para recibir citas</span></label>
          </div>
          @if (formError) { <p class="form-error">{{ formError }}</p> }
          <div class="actions">
            <button class="btn ghost" type="button" (click)="close()">Cancelar</button>
            <button class="btn primary" type="submit" [disabled]="saving">{{ saving ? 'Guardando…' : 'Guardar' }}</button>
          </div>
        </form>
      </div>
    }

    @if (pending) {
      <div class="overlay">
        <article class="dialog narrow">
          <h2>Eliminar médico</h2>
          <p class="lede">{{ pending.fullName }} se quita del plantel. Si tiene citas, primero hay que eliminarlas.</p>
          <div class="actions">
            <button class="btn ghost" type="button" (click)="pending = null">Volver</button>
            <button class="btn danger" type="button" (click)="remove()">Eliminar</button>
          </div>
        </article>
      </div>
    }
  `
})
export class DoctorsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  rows: Doctor[] = [];
  specialties: Specialty[] = [];
  open = false;
  selected: Doctor | null = null;
  pending: Doctor | null = null;
  saving = false;
  formError = '';
  readonly form = this.fb.group({
    fullName: ['', Validators.required],
    specialtyId: [null as number | null, Validators.required],
    licenseNumber: ['', Validators.required],
    phone: ['', Validators.required],
    active: [true]
  });

  get specialtyChoices(): Specialty[] {
    const selected = this.form.controls.specialtyId.value;
    return this.specialties.filter((item) => item.active || item.id === selected);
  }

  get canManage(): boolean {
    return this.auth.hasRole('ADMIN');
  }

  ngOnInit(): void {
    this.load();
  }

  openCreate(): void {
    this.selected = null;
    this.form.reset({ fullName: '', specialtyId: null, licenseNumber: '', phone: '', active: true });
    this.formError = '';
    this.open = true;
  }

  openEdit(doctor: Doctor): void {
    this.selected = doctor;
    this.form.reset({
      fullName: doctor.fullName,
      specialtyId: doctor.specialtyId,
      licenseNumber: doctor.licenseNumber,
      phone: doctor.phone,
      active: doctor.active
    });
    this.formError = '';
    this.open = true;
  }

  close(): void {
    this.open = false;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError = 'Completá nombre, especialidad, matrícula y teléfono.';
      return;
    }
    const value = this.form.getRawValue();
    const body = {
      fullName: value.fullName ?? '',
      specialtyId: value.specialtyId ?? 0,
      licenseNumber: value.licenseNumber ?? '',
      phone: value.phone ?? '',
      active: !!value.active
    };
    this.saving = true;
    const request = this.selected ? this.api.updateDoctor(this.selected.id, body) : this.api.createDoctor(body);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.open = false;
        this.toast.ok(this.selected ? 'Médico actualizado' : 'Médico registrado');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.formError = errorMessage(err, 'No se pudo guardar');
      }
    });
  }

  askDelete(doctor: Doctor): void {
    this.pending = doctor;
  }

  remove(): void {
    if (!this.pending) return;
    this.api.deleteDoctor(this.pending.id).subscribe({
      next: () => {
        this.pending = null;
        this.toast.ok('Médico eliminado');
        this.load();
      },
      error: (err) => {
        this.pending = null;
        this.toast.err(errorMessage(err, 'No se pudo eliminar'));
      }
    });
  }

  private load(): void {
    this.api.doctors().subscribe({
      next: (rows) => this.rows = rows,
      error: (err) => this.toast.err(errorMessage(err, 'No se pudieron cargar los médicos'))
    });
    if (this.canManage) {
      this.api.specialties().subscribe({
        next: (rows) => this.specialties = rows,
        error: (err) => this.toast.err(errorMessage(err, 'No se pudieron cargar las especialidades'))
      });
    }
  }
}
