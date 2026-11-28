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
[Route("api/leases")]
public class LeasesController : ControllerBase
{
    private readonly AppDbContext _db;
    public LeasesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<LeaseDto>>> List([FromQuery] string? status)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var leases = await Scope.Leases(_db, User.Role(), User.OwnerId(), User.TenantId())
            .Include(l => l.Unit).ThenInclude(u => u!.Property)
            .Include(l => l.Tenant)
            .Include(l => l.Invoices)
            .OrderBy(l => l.EndDate)
            .ToListAsync();

        var dtos = leases.Select(l => Mapping.ToDto(l, today)).ToList();
        if (!string.IsNullOrWhiteSpace(status)) dtos = dtos.Where(d => d.Status.Equals(status, StringComparison.OrdinalIgnoreCase)).ToList();
        return Ok(dtos);
    }

    [Authorize(Roles = "Manager")]
    [HttpPost]
    public async Task<ActionResult<LeaseDto>> Create(LeaseRequest request)
    {
        if (request.EndDate <= request.StartDate) return BadRequest(new { message = "Lease end date must be after the start date." });
        var unit = await _db.Units.Include(u => u.Leases).ThenInclude(l => l.Invoices).Include(u => u.Property).FirstOrDefaultAsync(u => u.Id == request.UnitId);
        if (unit == null) return BadRequest(new { message = "Unknown unit." });
        var tenant = await _db.Tenants.FindAsync(request.TenantId);
        if (tenant == null) return BadRequest(new { message = "Unknown tenant." });

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var overlapping = unit.Leases.Any(l => l.Status != LeaseStatus.Terminated && l.StartDate <= request.EndDate && l.EndDate >= request.StartDate);
        if (overlapping) return BadRequest(new { message = "This unit already has a lease covering those dates." });

        var lease = new Lease
        {
            UnitId = request.UnitId,
            TenantId = request.TenantId,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            MonthlyRent = request.MonthlyRent,
            Deposit = request.Deposit,
            AutoRenew = request.AutoRenew,
            Notes = request.Notes ?? "",
            Status = request.EndDate < today ? LeaseStatus.Expired : (request.EndDate <= today.AddDays(60) ? LeaseStatus.Expiring : LeaseStatus.Active)
        };
        lease.Invoices = BuildInvoices(lease, request.StartDate, request.EndDate);
        _db.Leases.Add(lease);
        unit.Status = UnitStatus.Occupied;
        await _db.SaveChangesAsync();

        var created = await _db.Leases.Include(l => l.Unit).ThenInclude(u => u!.Property).Include(l => l.Tenant).Include(l => l.Invoices)
            .FirstAsync(l => l.Id == lease.Id);
        return Ok(Mapping.ToDto(created, today));
    }

    [Authorize(Roles = "Manager")]
    [HttpPost("{id:int}/renew")]
    public async Task<ActionResult<LeaseDto>> Renew(int id, RenewRequest request)
    {
        if (request.Months <= 0) return BadRequest(new { message = "Renewal must be at least one month." });
        var lease = await _db.Leases.Include(l => l.Unit).ThenInclude(u => u!.Property).Include(l => l.Tenant).Include(l => l.Invoices)
            .FirstOrDefaultAsync(l => l.Id == id);
        if (lease == null) return NotFound();

        var newStart = lease.EndDate.AddDays(1);
        var newEnd = lease.EndDate.AddMonths(request.Months);
        lease.EndDate = newEnd;
        if (request.NewRent.HasValue && request.NewRent.Value > 0) lease.MonthlyRent = request.NewRent.Value;
        lease.Status = LeaseStatus.Active;
        lease.Invoices.AddRange(BuildInvoices(lease, newStart, newEnd));
        await _db.SaveChangesAsync();
        return Ok(Mapping.ToDto(lease, DateOnly.FromDateTime(DateTime.UtcNow)));
    }

    [Authorize(Roles = "Manager")]
    [HttpPost("{id:int}/terminate")]
    public async Task<IActionResult> Terminate(int id)
    {
        var lease = await _db.Leases.Include(l => l.Unit).FirstOrDefaultAsync(l => l.Id == id);
        if (lease == null) return NotFound();
        lease.Status = LeaseStatus.Terminated;
        if (lease.Unit != null) lease.Unit.Status = UnitStatus.Vacant;
        await _db.SaveChangesAsync();
        return Ok(new { message = "Lease terminated." });
    }

    private static List<Invoice> BuildInvoices(Lease lease, DateOnly start, DateOnly end)
    {
        var invoices = new List<Invoice>();
        var cursor = new DateOnly(start.Year, start.Month, 1);
        while (cursor <= end)
        {
            invoices.Add(new Invoice
            {
                Period = cursor.ToString("yyyy-MM"),
                DueDate = cursor.AddDays(4),
                Amount = lease.MonthlyRent
            });
            cursor = cursor.AddMonths(1);
        }
        return invoices;
    }
}
