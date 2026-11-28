import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Lease, Tenant, Unit } from '../core/models';

@Component({
  selector: 'app-leases',
  standalone: true,
  imports: [DecimalPipe, FormsModule],
  template: `
    <header class="page-head">
      <div><h1>Leases</h1><p class="muted small">Contracts, renewals and deposits</p></div>
      @if (auth.isManager()) { <button class="btn small" (click)="openNew()">New lease</button> }
    </header>

    <div class="card pad toolbar">
      <div class="chips">
        @for (f of filters; track f) {
          <button class="chip" [class.active]="filter() === f" (click)="filter.set(f)">{{ f }}</button>
        }
      </div>
      <span class="small muted">{{ visible().length }} leases</span>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="grid">
          <thead><tr><th>Unit</th><th>Tenant</th><th>Term</th><th>Rent</th><th>Deposit</th><th>Outstanding</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (l of visible(); track l.id) {
              <tr>
                <td><strong>{{ l.unitCode }}</strong><div class="small muted">{{ l.propertyName }}</div></td>
                <td>{{ l.tenantName }}</td>
                <td class="small">{{ l.startDate }} → {{ l.endDate }}
                  <div class="muted">{{ l.daysToExpiry >= 0 ? l.daysToExpiry + ' days left' : 'ended ' + (-l.daysToExpiry) + ' days ago' }}</div>
                </td>
                <td>{{ l.monthlyRent | number:'1.0-0' }} EGP</td>
                <td>{{ l.deposit | number:'1.0-0' }} EGP</td>
                <td [class.due]="l.outstanding > 0">{{ l.outstanding | number:'1.0-0' }} EGP</td>
                <td><span class="badge" [class.green]="l.status === 'Active'" [class.amber]="l.status === 'Expiring'" [class.red]="l.status === 'Expired'">{{ l.status }}</span></td>
                <td>@if (auth.isManager() && l.status !== 'Terminated') { <button class="btn ghost small" (click)="openRenew(l)">Renew</button> }</td>
              </tr>
            } @empty {
              <tr><td colspan="8" class="muted pad">No leases match this filter.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (renewing(); as lease) {
      <div class="modal-backdrop" (click)="renewing.set(null)">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="renew()">
          <header><h2>Renew lease {{ lease.unitCode }}</h2><button type="button" class="btn ghost small" (click)="renewing.set(null)">Close</button></header>
          <div class="body">
            <p class="small muted" style="margin:0">Current term ends {{ lease.endDate }} at {{ lease.monthlyRent | number:'1.0-0' }} EGP per month. Invoices are generated for the extension.</p>
            <div class="two">
              <div class="field"><label>Extension (months)</label><input class="input" type="number" name="months" [(ngModel)]="renewForm.months" /></div>
              <div class="field"><label>New monthly rent (optional)</label><input class="input" type="number" name="newRent" [(ngModel)]="renewForm.newRent" /></div>
            </div>
            @if (error()) { <div class="error">{{ error() }}</div> }
          </div>
          <footer>
            <button type="button" class="btn ghost" (click)="renewing.set(null)">Cancel</button>
            <button class="btn" type="submit">Renew lease</button>
          </footer>
        </form>
      </div>
    }

    @if (showNew()) {
      <div class="modal-backdrop" (click)="showNew.set(false)">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="create()">
          <header><h2>New lease</h2><button type="button" class="btn ghost small" (click)="showNew.set(false)">Close</button></header>
          <div class="body">
            <div class="field">
              <label>Vacant unit</label>
              <select class="input" name="unitId" [(ngModel)]="newForm.unitId">
                @for (u of vacantUnits(); track u.id) { <option [value]="u.id">{{ u.code }} · {{ u.propertyName }} · {{ u.monthlyRent | number:'1.0-0' }} EGP</option> }
              </select>
            </div>
            <div class="field">
              <label>Tenant</label>
              <select class="input" name="tenantId" [(ngModel)]="newForm.tenantId">
                @for (t of tenants(); track t.id) { <option [value]="t.id">{{ t.fullName }}</option> }
              </select>
            </div>
            <div class="two">
              <div class="field"><label>Start</label><input class="input" type="date" name="startDate" [(ngModel)]="newForm.startDate" /></div>
              <div class="field"><label>End</label><input class="input" type="date" name="endDate" [(ngModel)]="newForm.endDate" /></div>
            </div>
            <div class="two">
              <div class="field"><label>Monthly rent (EGP)</label><input class="input" type="number" name="monthlyRent" [(ngModel)]="newForm.monthlyRent" /></div>
              <div class="field"><label>Deposit (EGP)</label><input class="input" type="number" name="deposit" [(ngModel)]="newForm.deposit" /></div>
            </div>
            <label class="check"><input type="checkbox" name="autoRenew" [(ngModel)]="newForm.autoRenew" /> Renew automatically</label>
            @if (error()) { <div class="error">{{ error() }}</div> }
          </div>
          <footer>
            <button type="button" class="btn ghost" (click)="showNew.set(false)">Cancel</button>
            <button class="btn" type="submit">Create lease</button>
          </footer>
        </form>
      </div>
    }
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
    h1 { font-size: 24px; margin: 0 0 2px; } h2 { font-size: 17px; margin: 0; }
    .toolbar { display: flex; gap: 14px; align-items: center; justify-content: space-between; margin-bottom: 14px; flex-wrap: wrap; }
    .chips { display: flex; gap: 8px; flex-wrap: wrap; }
    .chip { border: 1px solid var(--line); background: #fff; color: var(--slate); border-radius: 999px; padding: 7px 13px; font-size: 13px; font-weight: 600; }
    .chip.active { background: var(--ink); color: #fff; border-color: var(--ink); }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .due { color: var(--red); font-weight: 600; }
    .check { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: var(--slate); }
    .error { background: var(--red-soft); color: var(--red); padding: 9px 12px; border-radius: 10px; font-size: 13px; }
    @media (max-width: 640px) { h1 { font-size: 20px; } }
  `]
})
export class LeasesPage {
  private api = inject(ApiService);
  auth = inject(AuthService);

  leases = signal<Lease[]>([]);
  tenants = signal<Tenant[]>([]);
  units = signal<Unit[]>([]);
  filter = signal('All');
  renewing = signal<Lease | null>(null);
  showNew = signal(false);
  error = signal('');
  filters = ['All', 'Active', 'Expiring', 'Expired'];
  renewForm = { months: 12, newRent: null as number | null };
  newForm = { unitId: 0, tenantId: 0, startDate: '', endDate: '', monthlyRent: 0, deposit: 0, autoRenew: true };

  visible = computed(() => this.filter() === 'All' ? this.leases() : this.leases().filter(l => l.status === this.filter()));
  vacantUnits = computed(() => this.units().filter(u => u.status === 'Vacant'));

  constructor() {
    this.reload();
    this.api.tenants().subscribe(t => { this.tenants.set(t); if (t.length) this.newForm.tenantId = t[0].id; });
    this.api.units().subscribe(u => {
      this.units.set(u);
      const vacant = u.filter(x => x.status === 'Vacant');
      if (vacant.length) { this.newForm.unitId = vacant[0].id; this.newForm.monthlyRent = vacant[0].monthlyRent; this.newForm.deposit = vacant[0].monthlyRent * 2; }
    });
  }

  private reload() { this.api.leases().subscribe(l => this.leases.set(l)); }

  openRenew(lease: Lease) { this.error.set(''); this.renewForm = { months: 12, newRent: null }; this.renewing.set(lease); }

  renew() {
    const lease = this.renewing();
    if (!lease) return;
    this.api.renewLease(lease.id, this.renewForm.months, this.renewForm.newRent ?? undefined).subscribe({
      next: () => { this.renewing.set(null); this.reload(); },
      error: err => this.error.set(err?.error?.message ?? 'Could not renew the lease.')
    });
  }

  openNew() {
    this.error.set('');
    const today = new Date();
    const inYear = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
    this.newForm.startDate = today.toISOString().slice(0, 10);
    this.newForm.endDate = inYear.toISOString().slice(0, 10);
    this.showNew.set(true);
  }

  create() {
    this.api.createLease({ ...this.newForm, notes: '' }).subscribe({
      next: () => { this.showNew.set(false); this.reload(); this.api.units().subscribe(u => this.units.set(u)); },
      error: err => this.error.set(err?.error?.message ?? 'Could not create the lease.')
    });
  }
}
