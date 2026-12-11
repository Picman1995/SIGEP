import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth.guard';
import { LoginComponent } from './pages/login.component';
import { RegisterComponent } from './pages/register.component';
import { ShellComponent } from './pages/shell.component';
import { DashboardComponent } from './pages/dashboard.component';
import { PatientsComponent } from './pages/patients.component';
import { DoctorsComponent } from './pages/doctors.component';
import { SpecialtiesComponent } from './pages/specialties.component';
import { AppointmentsComponent } from './pages/appointments.component';
import { QualityComponent } from './pages/quality.component';
import { UsersComponent } from './pages/users.component';
import { AuditComponent } from './pages/audit.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginComponent },
  { path: 'registro', component: RegisterComponent },
  {
    path: 'app',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', component: DashboardComponent },
      { path: 'pacientes', component: PatientsComponent },
      { path: 'medicos', component: DoctorsComponent },
      { path: 'especialidades', component: SpecialtiesComponent, canActivate: [roleGuard(['ADMIN'])] },
      { path: 'citas', component: AppointmentsComponent },
      { path: 'calidad', component: QualityComponent, canActivate: [roleGuard(['ADMIN', 'QUALITY'])] },
      { path: 'usuarios', component: UsersComponent, canActivate: [roleGuard(['ADMIN'])] },
      { path: 'auditoria', component: AuditComponent, canActivate: [roleGuard(['ADMIN'])] }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
