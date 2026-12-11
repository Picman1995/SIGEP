import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Appointment, AppointmentStatus, AuditEvent, Dashboard, Doctor, Patient, PatientPayload, PatientStatus, QualityReview, Role, Specialty, UserRow } from './models';

const API = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  dashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${API}/dashboard`);
  }

  patients(query = ''): Observable<Patient[]> {
    const params = query ? new HttpParams().set('q', query) : undefined;
    return this.http.get<Patient[]>(`${API}/patients`, { params });
  }

  createPatient(body: PatientPayload): Observable<Patient> {
    return this.http.post<Patient>(`${API}/patients`, body);
  }

  updatePatient(id: number, body: PatientPayload): Observable<Patient> {
    return this.http.put<Patient>(`${API}/patients/${id}`, body);
  }

  changePatientStatus(id: number, status: PatientStatus): Observable<Patient> {
    return this.http.patch<Patient>(`${API}/patients/${id}/status`, { status });
  }

  deletePatient(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/patients/${id}`);
  }

  doctors(): Observable<Doctor[]> {
    return this.http.get<Doctor[]>(`${API}/doctors`);
  }

  createDoctor(body: { fullName: string; specialtyId: number; licenseNumber: string; phone: string; active: boolean }): Observable<Doctor> {
    return this.http.post<Doctor>(`${API}/doctors`, body);
  }

  updateDoctor(id: number, body: { fullName: string; specialtyId: number; licenseNumber: string; phone: string; active: boolean }): Observable<Doctor> {
    return this.http.put<Doctor>(`${API}/doctors/${id}`, body);
  }

  deleteDoctor(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/doctors/${id}`);
  }

  appointments(): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${API}/appointments`);
  }

  createAppointment(body: { patientId: number; doctorId: number; scheduledAt: string; reason: string; status?: AppointmentStatus }): Observable<Appointment> {
    return this.http.post<Appointment>(`${API}/appointments`, body);
  }

  updateAppointment(id: number, body: { patientId: number; doctorId: number; scheduledAt: string; reason: string; status: AppointmentStatus }): Observable<Appointment> {
    return this.http.put<Appointment>(`${API}/appointments/${id}`, body);
  }

  deleteAppointment(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/appointments/${id}`);
  }

  reviews(): Observable<QualityReview[]> {
    return this.http.get<QualityReview[]>(`${API}/quality-reviews`);
  }

  createReview(body: { patientId: number; score: number; finding: string }): Observable<QualityReview> {
    return this.http.post<QualityReview>(`${API}/quality-reviews`, body);
  }

  deleteReview(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/quality-reviews/${id}`);
  }

  users(): Observable<UserRow[]> {
    return this.http.get<UserRow[]>(`${API}/users`);
  }

  updateUser(id: number, body: { role: Role; active: boolean }): Observable<UserRow> {
    return this.http.patch<UserRow>(`${API}/users/${id}`, body);
  }

  specialties(): Observable<Specialty[]> {
    return this.http.get<Specialty[]>(`${API}/specialties`);
  }

  createSpecialty(body: { name: string; active: boolean }): Observable<Specialty> {
    return this.http.post<Specialty>(`${API}/specialties`, body);
  }

  updateSpecialty(id: number, body: { name: string; active: boolean }): Observable<Specialty> {
    return this.http.put<Specialty>(`${API}/specialties/${id}`, body);
  }

  deleteSpecialty(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/specialties/${id}`);
  }

  audit(): Observable<AuditEvent[]> {
    return this.http.get<AuditEvent[]>(`${API}/audit`);
  }
}
