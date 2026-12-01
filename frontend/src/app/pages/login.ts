import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Scene3d } from '../scene3d';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, Scene3d],
  template: `
    <div class="auth">
      <section class="pitch">
        <app-scene3d kind="estate" accent="#0f766e" [shift]="true" />
        <div class="pitch-inner">
          <div class="logo"><div class="mark">PH</div><span>PropertyHub</span></div>
          <h1>Rent, leases and maintenance<br />in one place.</h1>
          <p class="lead">A property management workspace for landlords and managers: units, contracts and renewals,
            rent collection with arrears tracking, maintenance requests, and owner statements.</p>
          <ul>
            <li>Lease register with renewal dates and automatic monthly invoices</li>
            <li>Rent collection, partial payments and arrears per unit</li>
            <li>Owner statements: rent roll, collected, arrears, maintenance cost</li>
            <li>Three roles: manager, owner, tenant</li>
          </ul>
        </div>
      </section>

      <section class="form-side">
        <form class="card pad login-card" (ngSubmit)="submit()">
          <h2>Sign in</h2>
          <p class="muted small">Demo accounts, password <strong>Demo&#64;12345</strong></p>

          <div class="field">
            <label for="email">Email</label>
            <input id="email" class="input" name="email" [(ngModel)]="email" autocomplete="username" />
          </div>
          <div class="field">
            <label for="password">Password</label>
            <input id="password" class="input" type="password" name="password" [(ngModel)]="password" autocomplete="current-password" />
          </div>

          @if (error()) { <div class="error">{{ error() }}</div> }

          <button class="btn" type="submit" [disabled]="loading()">
            {{ loading() ? 'Signing in...' : 'Sign in' }}
          </button>

          <div class="demo">
            <span class="muted small">Fill a demo role:</span>
            <div class="row">
              @for (r of roles; track r.email) {
                <button type="button" class="btn ghost small" (click)="fill(r.email)">{{ r.label }}</button>
              }
            </div>
          </div>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .auth { display: grid; grid-template-columns: 1.05fr .95fr; min-height: 100vh; }
    .pitch { background: radial-gradient(1200px 600px at 20% 10%, #123c3a 0%, #0b1220 55%); color: #e6edf7; display: flex; align-items: center; padding: 48px; position: relative; overflow: hidden; }
    .pitch-inner { max-width: 460px; position: relative; z-index: 1; }
    app-scene3d { opacity: .6; }
    @media (max-width: 900px) { app-scene3d { opacity: .3; } }
    .logo { display: flex; align-items: center; gap: 10px; font-weight: 700; margin-bottom: 34px; }
    .mark { width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(135deg, var(--brand-2), var(--brand)); display: grid; place-items: center; color: #fff; font-size: 13px; font-weight: 800; }
    h1 { font-size: 32px; line-height: 1.22; margin: 0 0 16px; letter-spacing: -.02em; }
    .lead { color: #a9b6c9; line-height: 1.6; margin: 0 0 22px; }
    ul { margin: 0; padding-left: 18px; color: #c3cddd; line-height: 1.9; font-size: 13.5px; }
    .form-side { display: flex; align-items: center; justify-content: center; padding: 32px; }
    .login-card { width: min(400px, 100%); display: flex; flex-direction: column; gap: 14px; }
    h2 { margin: 0; font-size: 21px; }
    .error { background: var(--red-soft); color: var(--red); border-radius: 10px; padding: 9px 12px; font-size: 13px; }
    .demo { border-top: 1px dashed var(--line); padding-top: 14px; display: flex; flex-direction: column; gap: 8px; }
    @media (max-width: 900px) {
      .auth { grid-template-columns: 1fr; }
      .pitch { padding: 28px 22px; }
      h1 { font-size: 24px; }
      .lead, ul { display: none; }
      .logo { margin-bottom: 8px; }
      .form-side { padding: 22px 16px 40px; }
    }
  `]
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = 'manager@propertyhub.demo';
  password = 'Demo@12345';
  loading = signal(false);
  error = signal('');
  roles = [
    { label: 'Manager', email: 'manager@propertyhub.demo' },
    { label: 'Owner', email: 'owner@propertyhub.demo' },
    { label: 'Tenant', email: 'tenant@propertyhub.demo' }
  ];

  fill(email: string) { this.email = email; this.password = 'Demo@12345'; }

  submit() {
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.email, this.password).subscribe({
      next: () => { this.loading.set(false); void this.router.navigate(['/dashboard']); },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message ?? 'Could not sign in. Check the API is running.');
      }
    });
  }
}
