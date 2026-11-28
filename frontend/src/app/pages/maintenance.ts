import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Maintenance, Unit } from '../core/models';

@Component({
  selector: 'app-maintenance',
  standalone: true,
  imports: [DecimalPipe, FormsModule],
  template: `
    <header class="page-head">
      <div>
        <h1>Maintenance</h1>
        <p class="muted small">Requests from tenants and staff, from report to closing</p>
      </div>
      <button class="btn small" (click)="openForm()">New request</button>
    </header>

    <div class="board">
      @for (column of columns; track column.status) {
        <section class="card column">
          <div class="pad spread column-head">
            <div class="row"><h2>{{ column.label }}</h2><span class="badge">{{ byStatus(column.status).length }}</span></div>
          </div>
          <div class="items">
            @for (m of byStatus(column.status); track m.id) {
              <article class="item">
                <div class="spread">
                  <strong>{{ m.title }}</strong>
                  <span class="badge" [class.red]="m.priority === 'High'" [class.amber]="m.priority === 'Medium'" [class.green]="m.priority === 'Low'">{{ m.priority }}</span>
                </div>
                <p class="small muted">{{ m.description }}</p>
                <div class="small muted">{{ m.unitCode }} · {{ m.propertyName }} · {{ m.reportedBy }}</div>
                @if (m.cost) { <div class="small">Cost: {{ m.cost | number:'1.0-0' }} EGP</div> }
                @if (auth.isManager()) {
                  <div class="row actions">
                    @if (m.status === 'Open') { <button class="btn ghost small" (click)="setStatus(m, 'InProgress')">Start</button> }
                    @if (m.status === 'InProgress') { <button class="btn ghost small" (click)="setStatus(m, 'Resolved')">Resolve</button> }
                    @if (m.status === 'Resolved') { <button class="btn ghost small" (click)="setStatus(m, 'Closed')">Close</button> }
                  </div>
                }
              </article>
            } @empty {
              <div class="pad muted small">Nothing here.</div>
            }
          </div>
        </section>
      }
    </div>

    @if (showForm()) {
      <div class="modal-backdrop" (click)="showForm.set(false)">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="save()">
          <header><h2>New maintenance request</h2><button type="button" class="btn ghost small" (click)="showForm.set(false)">Close</button></header>
          <div class="body">
            <div class="field">
              <label>Unit</label>
              <select class="input" name="unitId" [(ngModel)]="form.unitId">
                @for (u of units(); track u.id) { <option [value]="u.id">{{ u.code }} · {{ u.propertyName }}</option> }
              </select>
            </div>
            <div class="field"><label>Title</label><input class="input" name="title" [(ngModel)]="form.title" placeholder="Leaking water heater" /></div>
            <div class="field"><label>Description</label><textarea class="input" name="description" rows="3" [(ngModel)]="form.description"></textarea></div>
            <div class="two">
              <div class="field">
                <label>Priority</label>
                <select class="input" name="priority" [(ngModel)]="form.priority"><option>Low</option><option>Medium</option><option>High</option></select>
              </div>
              <div class="field"><label>Reported by</label><input class="input" name="reportedBy" [(ngModel)]="form.reportedBy" /></div>
            </div>
            @if (error()) { <div class="error">{{ error() }}</div> }
          </div>
          <footer>
            <button type="button" class="btn ghost" (click)="showForm.set(false)">Cancel</button>
            <button class="btn" type="submit">Create request</button>
          </footer>
        </form>
      </div>
    }
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
    h1 { font-size: 24px; margin: 0 0 2px; } h2 { font-size: 15px; margin: 0; }
    .board { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; align-items: start; }
    .column { min-height: 180px; }
    .column-head { border-bottom: 1px solid var(--line); }
    .items { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
    .item { border: 1px solid var(--line); border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 7px; background: #fff; }
    .item p { margin: 0; }
    .actions { margin-top: 4px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .error { background: var(--red-soft); color: var(--red); padding: 9px 12px; border-radius: 10px; font-size: 13px; }
    @media (max-width: 980px) { .board { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { h1 { font-size: 20px; } }
  `]
})
export class MaintenancePage {
  private api = inject(ApiService);
  auth = inject(AuthService);

  items = signal<Maintenance[]>([]);
  units = signal<Unit[]>([]);
  showForm = signal(false);
  error = signal('');
  columns = [
    { status: 'Open', label: 'Open' },
    { status: 'InProgress', label: 'In progress' },
    { status: 'Resolved', label: 'Resolved' }
  ];
  form = { unitId: 0, title: '', description: '', priority: 'Medium', reportedBy: 'Manager' };

  constructor() {
    this.reload();
    this.api.units().subscribe(u => { this.units.set(u); if (u.length) this.form.unitId = u[0].id; });
  }

  private reload() { this.api.maintenance().subscribe(m => this.items.set(m)); }

  byStatus(status: string): Maintenance[] { return this.items().filter(m => m.status === status); }

  openForm() { this.error.set(''); this.showForm.set(true); }

  save() {
    this.api.createMaintenance(this.form).subscribe({
      next: () => { this.showForm.set(false); this.reload(); },
      error: err => this.error.set(err?.error?.message ?? 'Could not create the request.')
    });
  }

  setStatus(item: Maintenance, status: string) {
    this.api.updateMaintenance(item.id, { status }).subscribe(() => this.reload());
  }
}
