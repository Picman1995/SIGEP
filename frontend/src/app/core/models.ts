export type Role = 'ADMIN' | 'USER' | 'QUALITY';
export type PatientStatus = 'ACTIVO' | 'INACTIVO';
export type AppointmentStatus = 'PROGRAMADA' | 'ATENDIDA' | 'CANCELADA';

export interface SessionUser {
  username: string;
  fullName: string;
  role: Role;
}

export interface AuthResponse extends SessionUser {
  token: string;
}

export interface UserRow {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  active: boolean;
}

export interface Patient {
  id: number;
  documentNumber: string;
  firstName: string;
  lastName: string;
  age: number;
  sex: string;
  phone: string;
  address: string;
  bloodType: string | null;
  status: PatientStatus;
  createdAt: string;
}

export interface PatientPayload {
  documentNumber: string;
  firstName: string;
  lastName: string;
  age: number;
  sex: string;
  phone: string;
  address: string;
  bloodType: string | null;
}

export interface Doctor {
  id: number;
  fullName: string;
  specialtyId: number;
  specialty: string;
  licenseNumber: string;
  phone: string;
  active: boolean;
}

export interface Specialty {
  id: number;
  name: string;
  active: boolean;
}

export interface AuditEvent {
  id: number;
  occurredAt: string;
  actorName: string;
  action: string;
  entityName: string;
  entityId: number | null;
  detail: string;
}

export interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  specialty: string;
  scheduledAt: string;
  reason: string;
  status: AppointmentStatus;
}

export interface QualityReview {
  id: number;
  patientId: number;
  patientName: string;
  reviewerName: string;
  score: number;
  finding: string;
  createdAt: string;
}

export interface Dashboard {
  activePatients: number;
  inactivePatients: number;
  doctors: number;
  appointmentsToday: number;
  scheduledAppointments: number;
  qualityReviews: number;
  recentPatients: Patient[];
  upcomingAppointments: Appointment[];
}

export function roleLabel(role: Role): string {
  if (role === 'ADMIN') return 'Administración';
  if (role === 'QUALITY') return 'Calidad';
  return 'Recepción';
}

export function patientStatusLabel(status: PatientStatus): string {
  return status === 'ACTIVO' ? 'Activo' : 'De baja';
}

export function auditActionLabel(action: string): string {
  if (action === 'ALTA') return 'Alta';
  if (action === 'MODIFICACION') return 'Modificación';
  if (action === 'BAJA') return 'Baja';
  if (action === 'ELIMINACION') return 'Eliminación';
  if (action === 'INGRESO') return 'Ingreso';
  return action;
}

export function appointmentStatusLabel(status: AppointmentStatus): string {
  if (status === 'PROGRAMADA') return 'Programada';
  if (status === 'ATENDIDA') return 'Atendida';
  return 'Cancelada';
}
