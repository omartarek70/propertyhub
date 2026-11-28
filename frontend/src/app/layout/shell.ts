import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

interface NavItem { label: string; path: string; icon: string; }

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <aside class="side">
        <div class="brand">
          <div class="mark">PH</div>
          <div>
            <div class="brand-name">PropertyHub</div>
            <div class="brand-sub">Property management</div>
          </div>
        </div>

        <nav>
          @for (item of nav; track item.path) {
            <a [routerLink]="item.path" routerLinkActive="active" class="nav-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path [attr.d]="item.icon" />
              </svg>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="side-foot">
          <div class="who">
            <div class="avatar">{{ initials() }}</div>
            <div class="who-text">
              <div class="who-name">{{ user()?.fullName }}</div>
              <div class="who-role">{{ user()?.role }}</div>
            </div>
          </div>
          <button class="btn ghost small logout" (click)="auth.logout()">Sign out</button>
        </div>
      </aside>

      <main class="main">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; }
    .side {
      width: 244px; flex: 0 0 244px; background: var(--ink); color: #cfd6e4;
      display: flex; flex-direction: column; padding: 20px 14px; position: sticky; top: 0; height: 100vh;
    }
    .brand { display: flex; gap: 10px; align-items: center; padding: 4px 8px 20px; }
    .mark {
      width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(135deg, var(--brand-2), var(--brand));
      display: grid; place-items: center; color: #fff; font-weight: 800; font-size: 13px; letter-spacing: .02em;
    }
    .brand-name { color: #fff; font-weight: 700; font-size: 15px; }
    .brand-sub { font-size: 11.5px; color: #7f8aa0; }
    nav { display: flex; flex-direction: column; gap: 3px; }
    .nav-item {
      display: flex; align-items: center; gap: 11px; padding: 10px 11px; border-radius: 10px;
      color: #aab4c6; font-weight: 500; font-size: 13.5px;
    }
    .nav-item svg { width: 18px; height: 18px; }
    .nav-item:hover { background: #16213300; background: rgba(255,255,255,.05); color: #fff; }
    .nav-item.active { background: rgba(20,184,166,.14); color: #7ff0e0; }
    .side-foot { margin-top: auto; display: flex; flex-direction: column; gap: 10px; padding: 12px 6px 0; border-top: 1px solid rgba(255,255,255,.08); }
    .who { display: flex; gap: 10px; align-items: center; }
    .avatar { width: 32px; height: 32px; border-radius: 50%; background: #22304a; color: #dfe6f3; display: grid; place-items: center; font-size: 12px; font-weight: 700; }
    .who-name { color: #fff; font-size: 13px; font-weight: 600; }
    .who-role { color: #7f8aa0; font-size: 11.5px; }
    .logout { background: transparent; color: #cfd6e4; border-color: rgba(255,255,255,.14); }
    .logout:hover { background: rgba(255,255,255,.06); }
    .main { flex: 1; min-width: 0; padding: 26px 30px 40px; }
    @media (max-width: 900px) {
      .shell { flex-direction: column; }
      .side { width: 100%; flex: none; height: auto; position: static; padding: 14px 12px 10px; }
      .brand { padding-bottom: 12px; }
      nav { flex-direction: row; overflow-x: auto; gap: 6px; padding-bottom: 4px; }
      .nav-item { white-space: nowrap; padding: 8px 12px; font-size: 13px; }
      .side-foot { display: none; }
      .main { padding: 16px 14px 32px; }
    }
  `]
})
export class Shell {
  auth = inject(AuthService);
  user = this.auth.user;
  initials = computed(() => (this.user()?.fullName ?? '')
    .split(' ').filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join(''));

  nav: NavItem[] = [
    { label: 'Dashboard', path: 'dashboard', icon: 'M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zm10-12h8V3h-8v6z' },
    { label: 'Units', path: 'units', icon: 'M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M4 21h16M16 9h2a2 2 0 0 1 2 2v10M8 7h4M8 11h4M8 15h4' },
    { label: 'Leases', path: 'leases', icon: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6' },
    { label: 'Rent collection', path: 'invoices', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
    { label: 'Maintenance', path: 'maintenance', icon: 'M14.5 6a3.5 3.5 0 1 0-4.9 3.2L4 14.8V20h5.2l5.6-5.6A3.5 3.5 0 0 0 14.5 6z' },
    { label: 'Owners', path: 'owners', icon: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M22 19v-1a4 4 0 0 0-3-3.9' }
  ];
}
