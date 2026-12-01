import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthResponse, SessionUser } from './models';

const API = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly user = signal<SessionUser | null>(this.read());

  isLoggedIn(): boolean {
    return !!localStorage.getItem('sigep.token') && !!this.user();
  }

  hasRole(...roles: SessionUser['role'][]): boolean {
    const role = this.user()?.role;
    return !!role && roles.includes(role);
  }

  login(body: { username: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/login`, body).pipe(tap((res) => this.persist(res)));
  }

  register(body: { fullName: string; username: string; email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/register`, body).pipe(tap((res) => this.persist(res)));
  }

  logout(): void {
    localStorage.removeItem('sigep.token');
    localStorage.removeItem('sigep.user');
    this.user.set(null);
  }

  private persist(res: AuthResponse): void {
    localStorage.setItem('sigep.token', res.token);
    const session: SessionUser = { username: res.username, fullName: res.fullName, role: res.role };
    localStorage.setItem('sigep.user', JSON.stringify(session));
    this.user.set(session);
  }

  private read(): SessionUser | null {
    const raw = localStorage.getItem('sigep.user');
    if (!raw || !localStorage.getItem('sigep.token')) return null;
    try {
      return JSON.parse(raw) as SessionUser;
    } catch {
      return null;
    }
  }
}
