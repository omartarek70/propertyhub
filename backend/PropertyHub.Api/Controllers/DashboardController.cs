using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropertyHub.Api.Contracts;
using PropertyHub.Api.Data;
using PropertyHub.Api.Models;
using PropertyHub.Api.Services;

namespace PropertyHub.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _db;
    public DashboardController(AppDbContext db) => _db = db;

    [HttpGet("summary")]
    public async Task<ActionResult<DashboardSummary>> Summary()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var monthStart = new DateOnly(today.Year, today.Month, 1);
        var role = User.Role();
        var ownerId = User.OwnerId();
        var tenantId = User.TenantId();

        var units = await Scope.Units(_db, User.UserId(), role, ownerId, tenantId)
            .Include(u => u.Leases).ThenInclude(l => l.Tenant)
            .Include(u => u.Property)
            .ToListAsync();

        var leases = await Scope.Leases(_db, role, ownerId, tenantId)
            .Include(l => l.Invoices)
            .ToListAsync();

        var invoices = await Scope.Invoices(_db, role, ownerId, tenantId).ToListAsync();
        var maintenance = await Scope.Maintenance(_db, role, ownerId, tenantId).ToListAsync();

        var activeLeases = leases.Where(l => Mapping.LeaseStatusOf(l, today) is "Active" or "Expiring").ToList();
        var totalUnits = units.Count;
        var occupied = units.Count(u => u.Status == UnitStatus.Occupied);
        var vacant = units.Count(u => u.Status == UnitStatus.Vacant);
        var underMaintenance = units.Count(u => u.Status == UnitStatus.UnderMaintenance);

        var trend = new List<PeriodPoint>();
        for (var m = 5; m >= 0; m--)
        {
            var period = monthStart.AddMonths(-m).ToString("yyyy-MM");
            var monthInvoices = invoices.Where(i => i.Period == period).ToList();
            trend.Add(new PeriodPoint(period, monthInvoices.Sum(i => i.Amount), monthInvoices.Sum(i => i.AmountPaid)));
        }

        var summary = new DashboardSummary(
            totalUnits,
            occupied,
            vacant,
            underMaintenance,
            totalUnits == 0 ? 0 : Math.Round(occupied * 100.0 / totalUnits, 1),
            activeLeases.Sum(l => l.MonthlyRent),
            invoices.Where(i => i.Period == monthStart.ToString("yyyy-MM")).Sum(i => i.AmountPaid),
            invoices.Sum(i => i.Amount - i.AmountPaid),
            maintenance.Count(m => m.Status is MaintenanceStatus.Open or MaintenanceStatus.InProgress),
            leases.Count(l => Mapping.LeaseStatusOf(l, today) == "Expiring"),
            trend,
            new List<StatusSlice>
            {
                new("Occupied", occupied),
                new("Vacant", vacant),
                new("Maintenance", underMaintenance)
            });

        return Ok(summary);
    }
}
