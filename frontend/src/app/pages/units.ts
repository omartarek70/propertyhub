import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Property, Unit } from '../core/models';

@Component({
  selector: 'app-units',
  standalone: true,
  imports: [DecimalPipe, FormsModule],
  template: `
    <header class="page-head">
      <div><h1>Units</h1><p class="muted small">{{ units().length }} units in the portfolio</p></div>
      @if (auth.isManager()) { <button class="btn small" (click)="openForm()">Add unit</button> }
    </header>

    <div class="card pad toolbar">
      <div class="chips">
        @for (f of filters; track f) {
          <button class="chip" [class.active]="filter() === f" (click)="filter.set(f)">{{ label(f) }}</button>
        }
      </div>
      <input class="input search" placeholder="Search unit, property or tenant" [(ngModel)]="search" />
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="grid">
          <thead><tr><th>Unit</th><th>Property</th><th>Layout</th><th>Rent</th><th>Tenant</th><th>Lease ends</th><th>Status</th></tr></thead>
          <tbody>
            @for (u of visible(); track u.id) {
              <tr>
                <td><strong>{{ u.code }}</strong></td>
                <td>{{ u.propertyName }}</td>
                <td class="small">{{ u.bedrooms }} bd · {{ u.bathrooms }} ba · {{ u.areaSqm }} m²</td>
                <td>{{ u.monthlyRent | number:'1.0-0' }} EGP</td>
                <td>{{ u.currentTenant || '—' }}</td>
                <td class="small">{{ u.leaseEnd || '—' }}</td>
                <td><span class="badge" [class.green]="u.status === 'Occupied'" [class.amber]="u.status === 'UnderMaintenance'">{{ label(u.status) }}</span></td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="muted pad">No units match this filter.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (showForm()) {
      <div class="modal-backdrop" (click)="closeForm()">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="save()">
          <header><h2>Add unit</h2><button type="button" class="btn ghost small" (click)="closeForm()">Close</button></header>
          <div class="body">
            <div class="field">
              <label>Property</label>
              <select class="input" name="propertyId" [(ngModel)]="form.propertyId">
                @for (p of properties(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
              </select>
            </div>
            <div class="field"><label>Unit code</label><input class="input" name="code" [(ngModel)]="form.code" placeholder="A-401" /></div>
            <div class="two">
              <div class="field"><label>Bedrooms</label><input class="input" type="number" name="bedrooms" [(ngModel)]="form.bedrooms" /></div>
              <div class="field"><label>Bathrooms</label><input class="input" type="number" name="bathrooms" [(ngModel)]="form.bathrooms" /></div>
            </div>
            <div class="two">
              <div class="field"><label>Area (m²)</label><input class="input" type="number" name="areaSqm" [(ngModel)]="form.areaSqm" /></div>
              <div class="field"><label>Monthly rent (EGP)</label><input class="input" type="number" name="monthlyRent" [(ngModel)]="form.monthlyRent" /></div>
            </div>
            <div class="field">
              <label>Status</label>
              <select class="input" name="status" [(ngModel)]="form.status">
                <option value="Vacant">Vacant</option><option value="Occupied">Occupied</option><option value="UnderMaintenance">Under maintenance</option>
              </select>
            </div>
            @if (error()) { <div class="error">{{ error() }}</div> }
          </div>
          <footer>
            <button type="button" class="btn ghost" (click)="closeForm()">Cancel</button>
            <button class="btn" type="submit">Save unit</button>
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
    .search { max-width: 300px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .error { background: var(--red-soft); color: var(--red); padding: 9px 12px; border-radius: 10px; font-size: 13px; }
    @media (max-width: 640px) { .search { max-width: none; width: 100%; } h1 { font-size: 20px; } }
  `]
})
export class UnitsPage {
  private api = inject(ApiService);
  auth = inject(AuthService);

  units = signal<Unit[]>([]);
  properties = signal<Property[]>([]);
  filter = signal('All');
  search = '';
  showForm = signal(false);
  error = signal('');
  filters = ['All', 'Occupied', 'Vacant', 'UnderMaintenance'];
  form = { propertyId: 1, code: '', bedrooms: 2, bathrooms: 1, areaSqm: 90, monthlyRent: 8000, status: 'Vacant' };

  visible = computed(() => {
    const term = this.search.trim().toLowerCase();
    return this.units().filter(u => {
      const matchesFilter = this.filter() === 'All' || u.status === this.filter();
      const matchesTerm = !term || u.code.toLowerCase().includes(term) ||
        u.propertyName.toLowerCase().includes(term) || (u.currentTenant ?? '').toLowerCase().includes(term);
      return matchesFilter && matchesTerm;
    });
  });

  constructor() {
    this.api.units().subscribe(u => this.units.set(u));
    this.api.properties().subscribe(p => { this.properties.set(p); if (p.length) this.form.propertyId = p[0].id; });
  }

  label(status: string): string { return status === 'UnderMaintenance' ? 'Maintenance' : status; }
  openForm() { this.error.set(''); this.showForm.set(true); }
  closeForm() { this.showForm.set(false); }

  save() {
    this.api.createUnit(this.form).subscribe({
      next: unit => { this.units.update(list => [...list, unit]); this.closeForm(); },
      error: err => this.error.set(err?.error?.message ?? 'Could not save the unit.')
    });
  }
}
