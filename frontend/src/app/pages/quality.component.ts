import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Patient, QualityReview } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-quality',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Control</p>
          <h1>Calidad del padrón</h1>
          <p class="lede">Cada revisión deja una nota sobre la completitud de la ficha, sin modificar los datos clínicos.</p>
        </div>
      </header>
      <div class="split">
        <form class="card form-card" [formGroup]="form" (ngSubmit)="save()">
          <h2>Nueva revisión</h2>
          <label class="field">
            <span>Paciente</span>
            <select formControlName="patientId">
              <option value="">Elegir</option>
              @for (patient of patients; track patient.id) {
                <option [value]="patient.id">{{ patient.lastName }}, {{ patient.firstName }} · {{ patient.documentNumber }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>Puntuación</span>
            <select formControlName="score">
              <option value="5">5 · Ficha completa</option>
              <option value="4">4 · Observación menor</option>
              <option value="3">3 · Datos a corregir</option>
              <option value="2">2 · Incompleta</option>
              <option value="1">1 · No utilizable</option>
            </select>
          </label>
          <label class="field">
            <span>Hallazgo</span>
            <textarea rows="4" formControlName="finding"></textarea>
          </label>
          @if (formError) { <p class="form-error">{{ formError }}</p> }
          <button class="btn primary" type="submit" [disabled]="saving">{{ saving ? 'Guardando…' : 'Registrar revisión' }}</button>
        </form>
        <section class="card">
          <header class="card-head"><h2>Historial</h2></header>
          @if (rows.length === 0) {
            <p class="empty">Todavía no hay revisiones.</p>
          } @else {
            <ul class="reviews">
              @for (review of rows; track review.id) {
                <li>
                  <div>
                    <strong>{{ review.patientName }}</strong>
                    <span>{{ review.reviewerName }} · {{ review.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                    <p>{{ review.finding }}</p>
                  </div>
                  <em>{{ review.score }}/5</em>
                  @if (canDelete) {
                    <button class="btn tiny danger" type="button" (click)="remove(review)">Eliminar</button>
                  }
                </li>
              }
            </ul>
          }
        </section>
      </div>
    </section>
  `
})
export class QualityComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  patients: Patient[] = [];
  rows: QualityReview[] = [];
  saving = false;
  formError = '';
  readonly form = this.fb.group({
    patientId: ['', Validators.required],
    score: ['5', Validators.required],
    finding: ['', Validators.required]
  });

  get canDelete(): boolean {
    return this.auth.hasRole('ADMIN');
  }

  ngOnInit(): void {
    this.api.patients().subscribe((rows) => this.patients = rows);
    this.load();
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError = 'Elegí un paciente y escribí el hallazgo.';
      return;
    }
    const value = this.form.getRawValue();
    this.saving = true;
    this.formError = '';
    this.api.createReview({
      patientId: Number(value.patientId),
      score: Number(value.score),
      finding: value.finding ?? ''
    }).subscribe({
      next: () => {
        this.saving = false;
        this.form.reset({ patientId: '', score: '5', finding: '' });
        this.toast.ok('Revisión registrada');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.formError = errorMessage(err, 'No se pudo registrar la revisión');
      }
    });
  }

  remove(review: QualityReview): void {
    this.api.deleteReview(review.id).subscribe({
      next: () => {
        this.toast.ok('Revisión eliminada');
        this.load();
      },
      error: (err) => this.toast.err(errorMessage(err, 'No se pudo eliminar'))
    });
  }

  private load(): void {
    this.api.reviews().subscribe({
      next: (rows) => this.rows = rows,
      error: (err) => this.toast.err(errorMessage(err, 'No se pudo cargar el historial'))
    });
  }
}
