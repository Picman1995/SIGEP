import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/api-error';
import { Specialty } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-specialties',
  imports: [ReactiveFormsModule],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Catálogo</p>
          <h1>Especialidades</h1>
          <p class="lede">El médico elige una de esta lista. No se escribe a mano.</p>
        </div>
        <button class="btn primary" type="button" (click)="openCreate()">Nueva especialidad</button>
      </header>
      <section class="card">
        @if (rows.length === 0) {
          <p class="empty">No hay especialidades cargadas.</p>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Nombre</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                @for (item of rows; track item.id) {
                  <tr>
                    <td><strong>{{ item.name }}</strong></td>
                    <td><span class="badge" [class.ok]="item.active" [class.muted]="!item.active">{{ item.active ? 'Activa' : 'Inactiva' }}</span></td>
                    <td class="row-actions">
                      <button class="btn tiny ghost" type="button" (click)="openEdit(item)">Editar</button>
                      <button class="btn tiny danger" type="button" (click)="askDelete(item)">Eliminar</button>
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
              <h2>{{ selected ? 'Editar especialidad' : 'Nueva especialidad' }}</h2>
            </div>
          </header>
          <div class="field-grid">
            <label class="field wide"><span>Nombre</span><input formControlName="name" /></label>
            <label class="check"><input type="checkbox" formControlName="active" /><span>Disponible para asignar a médicos</span></label>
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
          <h2>Eliminar especialidad</h2>
          <p class="lede">{{ pending.name }} se quita del catálogo. Si algún médico la usa, primero hay que cambiarla.</p>
          <div class="actions">
            <button class="btn ghost" type="button" (click)="pending = null">Volver</button>
            <button class="btn danger" type="button" (click)="remove()">Eliminar</button>
          </div>
        </article>
      </div>
    }
  `
})
export class SpecialtiesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  rows: Specialty[] = [];
  open = false;
  selected: Specialty | null = null;
  pending: Specialty | null = null;
  saving = false;
  formError = '';
  readonly form = this.fb.group({
    name: ['', Validators.required],
    active: [true]
  });

  ngOnInit(): void {
    this.load();
  }

  openCreate(): void {
    this.selected = null;
    this.form.reset({ name: '', active: true });
    this.formError = '';
    this.open = true;
  }

  openEdit(item: Specialty): void {
    this.selected = item;
    this.form.reset({ name: item.name, active: item.active });
    this.formError = '';
    this.open = true;
  }

  close(): void {
    this.open = false;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError = 'Completá el nombre.';
      return;
    }
    const value = this.form.getRawValue();
    const body = { name: value.name ?? '', active: !!value.active };
    this.saving = true;
    const request = this.selected ? this.api.updateSpecialty(this.selected.id, body) : this.api.createSpecialty(body);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.open = false;
        this.toast.ok(this.selected ? 'Especialidad actualizada' : 'Especialidad registrada');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.formError = errorMessage(err, 'No se pudo guardar');
      }
    });
  }

  askDelete(item: Specialty): void {
    this.pending = item;
  }

  remove(): void {
    if (!this.pending) return;
    this.api.deleteSpecialty(this.pending.id).subscribe({
      next: () => {
        this.pending = null;
        this.toast.ok('Especialidad eliminada');
        this.load();
      },
      error: (err) => {
        this.pending = null;
        this.toast.err(errorMessage(err, 'No se pudo eliminar'));
      }
    });
  }

  private load(): void {
    this.api.specialties().subscribe({
      next: (rows) => this.rows = rows,
      error: (err) => this.toast.err(errorMessage(err, 'No se pudieron cargar las especialidades'))
    });
  }
}
