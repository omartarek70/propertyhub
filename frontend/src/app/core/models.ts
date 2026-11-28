export interface User { id: number; email: string; fullName: string; role: string; ownerId?: number | null; tenantId?: number | null; }
export interface LoginResponse { token: string; user: User; }

export interface Property {
  id: number; name: string; address: string; city: string; type: string; ownerId: number; ownerName: string;
  unitCount: number; occupiedCount: number; monthlyRentRoll: number;
}
export interface Unit {
  id: number; propertyId: number; propertyName: string; code: string; bedrooms: number; bathrooms: number;
  areaSqm: number; monthlyRent: number; status: string; currentTenant?: string | null; leaseEnd?: string | null;
}
export interface Lease {
  id: number; unitId: number; unitCode: string; propertyName: string; tenantId: number; tenantName: string;
  startDate: string; endDate: string; monthlyRent: number; deposit: number; status: string; autoRenew: boolean;
  daysToExpiry: number; outstanding: number;
}
export interface Invoice {
  id: number; leaseId: number; unitCode: string; tenantName: string; period: string; dueDate: string;
  amount: number; amountPaid: number; balance: number; status: string;
}
export interface Maintenance {
  id: number; unitId: number; unitCode: string; propertyName: string; title: string; description: string;
  priority: string; status: string; cost?: number | null; reportedBy: string; reportedAt: string; closedAt?: string | null;
}
export interface Tenant { id: number; fullName: string; phone: string; email: string; activeLeases: number; outstanding: number; }
export interface Owner { id: number; fullName: string; phone: string; email: string; company: string; propertyCount: number; unitCount: number; }
export interface PeriodPoint { period: string; expected: number; collected: number; }
export interface DashboardSummary {
  totalUnits: number; occupied: number; vacant: number; underMaintenance: number; occupancyRate: number;
  monthlyRentRoll: number; collectedThisMonth: number; outstanding: number; openMaintenance: number;
  leasesExpiringSoon: number; collectionTrend: PeriodPoint[]; unitMix: { label: string; value: number }[];
}
export interface OwnerStatement {
  ownerId: number; ownerName: string; properties: number; units: number; occupied: number; monthlyRentRoll: number;
  collectedLast90Days: number; outstanding: number; maintenanceCostLast90Days: number;
  propertyList: Property[]; recentInvoices: Invoice[];
}
