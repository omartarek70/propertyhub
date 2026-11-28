using Microsoft.EntityFrameworkCore;
using PropertyHub.Api.Data;
using PropertyHub.Api.Models;

namespace PropertyHub.Api.Services;

public static class Scope
{
    public static IQueryable<Unit> Units(AppDbContext db, int userId, string role, int? ownerId, int? tenantId)
    {
        return role switch
        {
            "Owner" => db.Units.Where(u => u.Property!.OwnerId == ownerId),
            "Tenant" => db.Units.Where(u => u.Leases.Any(l => l.TenantId == tenantId)),
            _ => db.Units
        };
    }

    public static IQueryable<Lease> Leases(AppDbContext db, string role, int? ownerId, int? tenantId)
    {
        return role switch
        {
            "Owner" => db.Leases.Where(l => l.Unit!.Property!.OwnerId == ownerId),
            "Tenant" => db.Leases.Where(l => l.TenantId == tenantId),
            _ => db.Leases
        };
    }

    public static IQueryable<Invoice> Invoices(AppDbContext db, string role, int? ownerId, int? tenantId)
    {
        return role switch
        {
            "Owner" => db.Invoices.Where(i => i.Lease!.Unit!.Property!.OwnerId == ownerId),
            "Tenant" => db.Invoices.Where(i => i.Lease!.TenantId == tenantId),
            _ => db.Invoices
        };
    }

    public static IQueryable<MaintenanceRequest> Maintenance(AppDbContext db, string role, int? ownerId, int? tenantId)
    {
        return role switch
        {
            "Owner" => db.MaintenanceRequests.Where(m => m.Unit!.Property!.OwnerId == ownerId),
            "Tenant" => db.MaintenanceRequests.Where(m => m.Unit!.Leases.Any(l => l.TenantId == tenantId)),
            _ => db.MaintenanceRequests
        };
    }
}
