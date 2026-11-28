import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Invoice } from '../core/models';

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [DecimalPipe, FormsModule],
  template: `
    <header class="page-head">
      <div>
        <h1>Rent collection</h1>
        <p class="muted small">Invoices, payments and arrears</p>
      </div>
      <div class="row">
        <span class="badge red">Overdue {{ totals().overdue | number:'1.0-0' }} EGP</span>
        <span class="badge amber">Outstanding {{ totals().outstanding | number:'1.0-0' }} EGP</span>
      </div>
    </header>

    <div class="card pad toolbar">
      <div class="chips">
        @for (f of filters; track f) {
          <button class="chip" [class.active]="filter() === f" (click)="filter.set(f)">{{ f }}</button>
        }
      </div>
      <select class="input period" [ngModel]="period()" (ngModelChange)="period.set($event)">
        <option value="">All periods</option>
        @for (p of periods(); track p) { <option [value]="p">{{ p }}</option> }
      </select>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="grid">
          <thead><tr><th>Invoice</th><th>Unit</th><th>Tenant</th><th>Period</th><th>Due</th><th>Amount</th><th>Paid</th><th>Balance</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (i of visible(); track i.id) {
              <tr>
                <td class="small muted">#{{ i.id }}</td>
                <td><strong>{{ i.unitCode }}</strong></td>
                <td>{{ i.tenantName }}</td>
                <td>{{ i.period }}</td>
                <td class="small">{{ i.dueDate }}</td>
                <td>{{ i.amount | number:'1.0-0' }}</td>
                <td>{{ i.amountPaid | number:'1.0-0' }}</td>
                <td [class.due]="i.balance > 0">{{ i.balance | number:'1.0-0' }}</td>
                <td><span class="badge" [class.green]="i.status === 'Paid'" [class.red]="i.status === 'Overdue'" [class.amber]="i.status === 'Partial' || i.status === 'Unpaid'">{{ i.status }}</span></td>
                <td>
                  @if (auth.isManager() && i.balance > 0) {
                    <button class="btn ghost small" (click)="openPay(i)">Record payment</button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="10" class="muted pad">No invoices match this filter.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (paying(); as invoice) {
      <div class="modal-backdrop" (click)="paying.set(null)">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="pay()">
          <header><h2>Record payment</h2><button type="button" class="btn ghost small" (click)="paying.set(null)">Close</button></header>
          <div class="body">
            <p class="small muted" style="margin:0">Invoice #{{ invoice.id }} · {{ invoice.unitCode }} · {{ invoice.tenantName }} · {{ invoice.period }}. Balance {{ invoice.balance | number:'1.0-2' }} EGP.</p>
            <div class="two">
              <div class="field"><label>Amount (EGP)</label><input class="input" type="number" name="amount" [(ngModel)]="payForm.amount" /></div>
              <div class="field">
                <label>Method</label>
                <select class="input" name="method" [(ngModel)]="payForm.method">
                  <option>Bank transfer</option><option>Cash</option><option>Wallet</option><option>Cheque</option>
                </select>
              </div>
            </div>
            <div class="field"><label>Reference</label><input class="input" name="reference" [(ngModel)]="payForm.reference" placeholder="Transfer or receipt number" /></div>
            @if (error()) { <div class="error">{{ error() }}</div> }
          </div>
          <footer>
            <button type="button" class="btn ghost" (click)="paying.set(null)">Cancel</button>
            <button class="btn" type="submit">Save payment</button>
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
    .period { max-width: 170px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .due { color: var(--red); font-weight: 600; }
    .error { background: var(--red-soft); color: var(--red); padding: 9px 12px; border-radius: 10px; font-size: 13px; }
    @media (max-width: 640px) { h1 { font-size: 20px; } .period { max-width: none; width: 100%; } }
  `]
})
export class InvoicesPage {
  private api = inject(ApiService);
  auth = inject(AuthService);

  invoices = signal<Invoice[]>([]);
  filter = signal('All');
  period = signal('');
  paying = signal<Invoice | null>(null);
  error = signal('');
  payForm = { amount: 0, method: 'Bank transfer', reference: '' };
  filters = ['All', 'Overdue', 'Unpaid', 'Partial', 'Paid'];

  periods = computed(() => [...new Set(this.invoices().map(i => i.period))].sort().reverse());

  visible = computed(() => this.invoices().filter(i =>
    (this.filter() === 'All' || i.status === this.filter()) &&
    (!this.period() || i.period === this.period())));

  totals = computed(() => ({
    outstanding: this.invoices().reduce((sum, i) => sum + i.balance, 0),
    overdue: this.invoices().filter(i => i.status === 'Overdue').reduce((sum, i) => sum + i.balance, 0)
  }));

  constructor() { this.reload(); }

  private reload() { this.api.invoices().subscribe(i => this.invoices.set(i)); }

  openPay(invoice: Invoice) {
    this.error.set('');
    this.payForm = { amount: invoice.balance, method: 'Bank transfer', reference: '' };
    this.paying.set(invoice);
  }

  pay() {
    const invoice = this.paying();
    if (!invoice) return;
    this.api.pay(invoice.id, this.payForm.amount, this.payForm.method, this.payForm.reference).subscribe({
      next: () => { this.paying.set(null); this.reload(); },
      error: err => this.error.set(err?.error?.message ?? 'Could not save the payment.')
    });
  }
}
