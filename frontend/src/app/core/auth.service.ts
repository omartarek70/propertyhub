import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { LoginResponse, User } from './models';
import { API_BASE } from './api-base';

const TOKEN_KEY = 'propertyhub.token';
const USER_KEY = 'propertyhub.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly user = signal<User | null>(this.readUser());

  private readUser(): User | null {
    try { const raw = localStorage.getItem(USER_KEY); return raw ? JSON.parse(raw) as User : null; } catch { return null; }
  }

  token(): string | null { return localStorage.getItem(TOKEN_KEY); }

  login(email: string, password: string) {
    return this.http.post<LoginResponse>(`${API_BASE}/api/auth/login`, { email, password }).pipe(
      tap(res => {
        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        this.user.set(res.user);
      })
    );
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.user.set(null);
    void this.router.navigate(['/login']);
  }

  isManager(): boolean { return this.user()?.role === 'Manager'; }
}
