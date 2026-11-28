import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Owner, OwnerStatement } from '../core/models';

@Component({
  selector: 'app-owners',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <header class="page-head">
      <div>
        <h1>Owners</h1>
        <p class="muted small">Owner accounts and monthly statements</p>
      </div>
    </header>

    <div class="owners">
      @for (o of owners(); track o.id) {
        <article class="card pad owner">
          <div class="spread">
            <div>
              <h2>{{ o.fullName }}</h2>
              <p class="small muted">{{ o.company || 'Private owner' }}</p>
            </div>
            <span class="badge teal">{{ o.propertyCount }} properties</span>
          </div>
          <div class="facts">
            <div><span class="small muted">Units</span><strong>{{ o.unitCount }}</strong></div>
            <div><span class="small muted">Contact</span><strong class="small-strong">{{ o.phone }}</strong></div>
          </div>
          <button class="btn ghost small" (click)="open(o)">View statement</button>
        </article>
      } @empty {
        <div class="card pad muted">No owners yet.</div>
      }
    </div>

    @if (statement(); as s) {
      <div class="modal-backdrop" (click)="statement.set(null)">
        <div class="modal wide" (click)="$event.stopPropagation()">
          <header>
            <div><h2>{{ s.ownerName }}</h2><p class="small muted" style="margin:2px 0 0">Statement · last 90 days</p></div>
            <button class="btn ghost small" (click)="statement.set(null)">Close</button>
          </header>
          <div class="body">
            <div class="stats">
              <div><span class="small muted">Rent roll</span><strong>{{ s.monthlyRentRoll | number:'1.0-0' }} EGP</strong></div>
              <div><span class="small muted">Collected (90d)</span><strong>{{ s.collectedLast90Days | number:'1.0-0' }} EGP</strong></div>
              <div><span class="small muted">Arrears</span><strong class="due">{{ s.outstanding | number:'1.0-0' }} EGP</strong></div>
              <div><span class="small muted">Maintenance (90d)</span><strong>{{ s.maintenanceCostLast90Days | number:'1.0-0' }} EGP</strong></div>
            </div>

            <div>
              <h3>Properties</h3>
              <table class="grid">
                <thead><tr><th>Property</th><th>City</th><th>Units</th><th>Occupied</th><th>Rent roll</th></tr></thead>
                <tbody>
                  @for (p of s.propertyList; track p.id) {
                    <tr><td>{{ p.name }}</td><td>{{ p.city }}</td><td>{{ p.unitCount }}</td><td>{{ p.occupiedCount }}</td><td>{{ p.monthlyRentRoll | number:'1.0-0' }} EGP</td></tr>
                  }
                </tbody>
              </table>
            </div>

            <div>
              <h3>Recent invoices</h3>
              <table class="grid">
                <thead><tr><th>Unit</th><th>Tenant</th><th>Period</th><th>Amount</th><th>Balance</th><th>Status</th></tr></thead>
                <tbody>
                  @for (i of s.recentInvoices; track i.id) {
                    <tr>
                      <td>{{ i.unitCode }}</td><td>{{ i.tenantName }}</td><td>{{ i.period }}</td>
                      <td>{{ i.amount | number:'1.0-0' }}</td><td>{{ i.balance | number:'1.0-0' }}</td>
                      <td><span class="badge" [class.green]="i.status === 'Paid'" [class.red]="i.status === 'Overdue'" [class.amber]="i.status === 'Partial' || i.status === 'Unpaid'">{{ i.status }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .page-head { margin-bottom: 16px; }
    h1 { font-size: 24px; margin: 0 0 2px; } h2 { font-size: 16px; margin: 0; } h3 { font-size: 13.5px; margin: 0 0 8px; color: var(--slate); text-transform: uppercase; letter-spacing: .04em; }
    .owners { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
    .owner { display: flex; flex-direction: column; gap: 14px; }
    .facts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; border-top: 1px solid var(--line); padding-top: 12px; }
    .facts strong { display: block; font-size: 18px; }
    .small-strong { font-size: 13px !important; }
    .modal.wide { width: min(820px, 100%); max-height: 86vh; overflow: auto; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .stats > div { background: #f8fafc; border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; }
    .stats strong { display: block; font-size: 16px; margin-top: 3px; }
    .due { color: var(--red); }
    @media (max-width: 720px) { .stats { grid-template-columns: 1fr 1fr; } h1 { font-size: 20px; } }
  `]
})
export class OwnersPage {
  private api = inject(ApiService);
  auth = inject(AuthService);
  owners = signal<Owner[]>([]);
  statement = signal<OwnerStatement | null>(null);

  constructor() { this.api.owners().subscribe(o => this.owners.set(o)); }

  open(owner: Owner) { this.api.statement(owner.id).subscribe(s => this.statement.set(s)); }
}
