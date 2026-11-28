import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { DashboardSummary, Lease, Maintenance } from '../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  template: `
    <header class="page-head">
      <div>
        <h1>Dashboard</h1>
        <p class="muted small">Portfolio health at a glance</p>
      </div>
      <div class="row">
        <a class="btn ghost small" routerLink="/invoices">Collect rent</a>
        <a class="btn small" routerLink="/units">Units</a>
      </div>
    </header>

    @if (loading()) {
      <div class="card pad muted">Loading portfolio...</div>
    } @else if (summary(); as s) {
      <section class="kpis">
        <div class="card pad kpi">
          <span class="kpi-label">Occupancy</span>
          <div class="kpi-value">{{ s.occupancyRate }}%</div>
          <span class="small muted">{{ s.occupied }} of {{ s.totalUnits }} units occupied</span>
        </div>
        <div class="card pad kpi">
          <span class="kpi-label">Monthly rent roll</span>
          <div class="kpi-value">{{ s.monthlyRentRoll | number:'1.0-0' }} <span class="unit">EGP</span></div>
          <span class="small muted">Active leases</span>
        </div>
        <div class="card pad kpi">
          <span class="kpi-label">Collected this month</span>
          <div class="kpi-value">{{ s.collectedThisMonth | number:'1.0-0' }} <span class="unit">EGP</span></div>
          <span class="small muted">Of {{ s.monthlyRentRoll | number:'1.0-0' }} EGP billed</span>
        </div>
        <div class="card pad kpi">
          <span class="kpi-label">Outstanding</span>
          <div class="kpi-value warn">{{ s.outstanding | number:'1.0-0' }} <span class="unit">EGP</span></div>
          <span class="small muted">Unpaid and overdue invoices</span>
        </div>
      </section>

      <section class="two-col">
        <div class="card pad">
          <div class="spread">
            <div>
              <h2>Rent collection</h2>
              <p class="muted small">Billed vs collected, last 6 months</p>
            </div>
            <div class="legend small">
              <span><i class="dot expected"></i> Billed</span>
              <span><i class="dot collected"></i> Collected</span>
            </div>
          </div>
          <div class="chart">
            @for (p of s.collectionTrend; track p.period) {
              <div class="col">
                <div class="bars">
                  <div class="bar expected" [style.height.%]="height(p.expected, maxTrend())" [title]="'Billed ' + (p.expected | number:'1.0-0')"></div>
                  <div class="bar collected" [style.height.%]="height(p.collected, maxTrend())" [title]="'Collected ' + (p.collected | number:'1.0-0')"></div>
                </div>
                <span class="tick">{{ monthLabel(p.period) }}</span>
              </div>
            }
          </div>
        </div>

        <div class="card pad">
          <h2>Unit mix</h2>
          <p class="muted small">{{ s.totalUnits }} units across the portfolio</p>
          <div class="mix">
            @for (slice of s.unitMix; track slice.label) {
              <div class="mix-row">
                <div class="spread small">
                  <span>{{ slice.label }}</span>
                  <strong>{{ slice.value }}</strong>
                </div>
                <div class="track"><div class="fill" [class]="slice.label.toLowerCase()" [style.width.%]="s.totalUnits ? (slice.value * 100 / s.totalUnits) : 0"></div></div>
              </div>
            }
          </div>
          <div class="mini-stats">
            <div><span class="small muted">Open maintenance</span><strong>{{ s.openMaintenance }}</strong></div>
            <div><span class="small muted">Leases expiring in 60 days</span><strong>{{ s.leasesExpiringSoon }}</strong></div>
          </div>
        </div>
      </section>

      <section class="two-col">
        <div class="card">
          <div class="pad spread">
            <div><h2>Renewals and arrears</h2><p class="muted small">Leases that need attention</p></div>
            <a class="btn ghost small" routerLink="/leases">All leases</a>
          </div>
          <div class="table-wrap">
            <table class="grid">
              <thead><tr><th>Unit</th><th>Tenant</th><th>Ends</th><th>Outstanding</th><th>Status</th></tr></thead>
              <tbody>
                @for (l of attentionLeases(); track l.id) {
                  <tr>
                    <td><strong>{{ l.unitCode }}</strong><div class="small muted">{{ l.propertyName }}</div></td>
                    <td>{{ l.tenantName }}</td>
                    <td>{{ l.endDate }}</td>
                    <td>{{ l.outstanding | number:'1.0-0' }} EGP</td>
                    <td><span class="badge" [class.amber]="l.status === 'Expiring'" [class.red]="l.status === 'Expired'">{{ l.status }}</span></td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="muted pad">Nothing needs attention.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="pad spread">
            <div><h2>Maintenance</h2><p class="muted small">Latest requests</p></div>
            <a class="btn ghost small" routerLink="/maintenance">All requests</a>
          </div>
          <div class="list">
            @for (m of openMaintenance(); track m.id) {
              <div class="list-row">
                <div>
                  <div class="strong">{{ m.title }}</div>
                  <div class="small muted">{{ m.unitCode }} · {{ m.propertyName }} · {{ m.reportedBy }}</div>
                </div>
                <span class="badge" [class.red]="m.priority === 'High'" [class.amber]="m.priority === 'Medium'" [class.green]="m.priority === 'Low'">{{ m.priority }}</span>
              </div>
            } @empty {
              <div class="pad muted">No open requests.</div>
            }
          </div>
        </div>
      </section>
    }
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
    h1 { font-size: 24px; margin: 0 0 2px; letter-spacing: -.02em; }
    h2 { font-size: 15.5px; margin: 0 0 2px; }
    .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
    .kpi { display: flex; flex-direction: column; gap: 4px; }
    .kpi-label { font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
    .kpi-value { font-size: 26px; font-weight: 700; letter-spacing: -.02em; }
    .kpi-value.warn { color: var(--red); }
    .unit { font-size: 13px; font-weight: 600; color: var(--muted); }
    .two-col { display: grid; grid-template-columns: 1.35fr .95fr; gap: 14px; margin-bottom: 14px; }
    .legend { display: flex; gap: 14px; color: var(--muted); }
    .dot { display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 5px; }
    .dot.expected { background: #dbe2ec; }
    .dot.collected { background: var(--brand); }
    .chart { display: flex; align-items: flex-end; gap: 10px; height: 190px; margin-top: 18px; }
    .col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; height: 100%; }
    .bars { flex: 1; display: flex; align-items: flex-end; gap: 4px; width: 100%; justify-content: center; }
    .bar { width: 42%; max-width: 22px; border-radius: 6px 6px 3px 3px; min-height: 3px; transition: height .3s ease; }
    .bar.expected { background: #e3e9f1; }
    .bar.collected { background: linear-gradient(180deg, var(--brand-2), var(--brand)); }
    .tick { font-size: 11.5px; color: var(--muted); }
    .mix { display: flex; flex-direction: column; gap: 12px; margin-top: 18px; }
    .mix-row { display: flex; flex-direction: column; gap: 6px; }
    .track { height: 8px; background: #eef1f6; border-radius: 999px; overflow: hidden; }
    .fill { height: 100%; border-radius: 999px; background: var(--brand); }
    .fill.vacant { background: #c9d3e2; }
    .fill.maintenance { background: var(--amber); }
    .mini-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--line); }
    .mini-stats strong { display: block; font-size: 20px; margin-top: 2px; }
    .list { display: flex; flex-direction: column; }
    .list-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 13px 20px; border-top: 1px solid #f0f2f7; }
    .strong { font-weight: 600; }
    @media (max-width: 1100px) { .kpis { grid-template-columns: repeat(2, minmax(0,1fr)); } .two-col { grid-template-columns: 1fr; } }
    @media (max-width: 560px) { .kpis { grid-template-columns: 1fr; } h1 { font-size: 20px; } .chart { height: 160px; } }
  `]
})
export class DashboardPage {
  private api = inject(ApiService);
  auth = inject(AuthService);
  summary = signal<DashboardSummary | null>(null);
  leases = signal<Lease[]>([]);
  maintenance = signal<Maintenance[]>([]);
  loading = signal(true);

  maxTrend = computed(() => Math.max(1, ...this.summary()?.collectionTrend.map(p => Math.max(p.expected, p.collected)) ?? [1]));

  attentionLeases = computed(() => this.leases()
    .filter(l => l.status === 'Expiring' || l.status === 'Expired' || l.outstanding > 0)
    .sort((a, b) => a.daysToExpiry - b.daysToExpiry)
    .slice(0, 5));

  openMaintenance = computed(() => this.maintenance()
    .filter(m => m.status === 'Open' || m.status === 'InProgress')
    .slice(0, 4));

  constructor() {
    this.api.summary().subscribe(s => { this.summary.set(s); this.loading.set(false); });
    this.api.leases().subscribe(l => this.leases.set(l));
    this.api.maintenance().subscribe(m => this.maintenance.set(m));
  }

  height(value: number, max: number): number { return max > 0 ? Math.max(2, (value / max) * 100) : 2; }

  monthLabel(period: string): string {
    const [year, month] = period.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleString('en', { month: 'short' });
  }
}
