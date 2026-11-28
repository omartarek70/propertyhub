import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { DashboardSummary, Invoice, Lease, Maintenance, Owner, OwnerStatement, Property, Tenant, Unit } from './models';
import { API_BASE } from './api-base';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = `${API_BASE}/api`;

  summary() { return this.http.get<DashboardSummary>(`${this.base}/dashboard/summary`); }
  properties() { return this.http.get<Property[]>(`${this.base}/properties`); }
  units(status?: string, propertyId?: number) {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (propertyId) params = params.set('propertyId', propertyId);
    return this.http.get<Unit[]>(`${this.base}/units`, { params });
  }
  tenants() { return this.http.get<Tenant[]>(`${this.base}/tenants`); }
  leases(status?: string) {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<Lease[]>(`${this.base}/leases`, { params });
  }
  renewLease(id: number, months: number, newRent?: number) {
    return this.http.post<Lease>(`${this.base}/leases/${id}/renew`, { months, newRent: newRent ?? null });
  }
  createLease(body: { unitId: number; tenantId: number; startDate: string; endDate: string; monthlyRent: number; deposit: number; autoRenew: boolean; notes?: string }) {
    return this.http.post<Lease>(`${this.base}/leases`, body);
  }
  invoices(status?: string, period?: string) {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (period) params = params.set('period', period);
    return this.http.get<Invoice[]>(`${this.base}/invoices`, { params });
  }
  pay(invoiceId: number, amount: number, method: string, reference: string) {
    return this.http.post<Invoice>(`${this.base}/invoices/${invoiceId}/payments`, { amount, method, reference });
  }
  maintenance() { return this.http.get<Maintenance[]>(`${this.base}/maintenance`); }
  createMaintenance(body: { unitId: number; title: string; description: string; priority: string; reportedBy: string }) {
    return this.http.post<Maintenance>(`${this.base}/maintenance`, body);
  }
  updateMaintenance(id: number, body: { status?: string; cost?: number | null }) {
    return this.http.patch<Maintenance>(`${this.base}/maintenance/${id}`, body);
  }
  owners() { return this.http.get<Owner[]>(`${this.base}/owners`); }
  statement(ownerId: number) { return this.http.get<OwnerStatement>(`${this.base}/owners/${ownerId}/statement`); }
  createUnit(body: { propertyId: number; code: string; bedrooms: number; bathrooms: number; areaSqm: number; monthlyRent: number; status: string }) {
    return this.http.post<Unit>(`${this.base}/units`, body);
  }
}
