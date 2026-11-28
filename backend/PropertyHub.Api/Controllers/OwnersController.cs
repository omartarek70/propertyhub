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
[Route("api/owners")]
public class OwnersController : ControllerBase
{
    private readonly AppDbContext _db;
    public OwnersController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<OwnerDto>>> List()
    {
        var owners = await _db.Owners.Include(o => o.Properties).ThenInclude(p => p.Units).OrderBy(o => o.FullName).ToListAsync();
        if (User.Role() == "Owner") owners = owners.Where(o => o.Id == User.OwnerId()).ToList();
        return Ok(owners.Select(Mapping.ToDto).ToList());
    }

    [HttpGet("{id:int}/statement")]
    public async Task<ActionResult<OwnerStatement>> Statement(int id)
    {
        if (User.Role() == "Owner" && User.OwnerId() != id) return Forbid();

        var owner = await _db.Owners
            .Include(o => o.Properties).ThenInclude(p => p.Units)
            .FirstOrDefaultAsync(o => o.Id == id);
        if (owner == null) return NotFound();

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var since = today.AddDays(-90);

        var invoices = await _db.Invoices
            .Include(i => i.Lease).ThenInclude(l => l!.Unit)
            .Include(i => i.Lease).ThenInclude(l => l!.Tenant)
            .Where(i => i.Lease!.Unit!.Property!.OwnerId == id)
            .ToListAsync();

        var maintenance = await _db.MaintenanceRequests
            .Where(m => m.Unit!.Property!.OwnerId == id && m.ReportedAt >= since.ToDateTime(TimeOnly.MinValue))
            .ToListAsync();

        var units = owner.Properties.SelectMany(p => p.Units).ToList();
        var statement = new OwnerStatement(
            owner.Id,
            owner.FullName,
            owner.Properties.Count,
            units.Count,
            units.Count(u => u.Status == UnitStatus.Occupied),
            units.Where(u => u.Status == UnitStatus.Occupied).Sum(u => u.MonthlyRent),
            invoices.Where(i => i.DueDate >= since).Sum(i => i.AmountPaid),
            invoices.Sum(i => i.Amount - i.AmountPaid),
            maintenance.Sum(m => m.Cost ?? 0),
            owner.Properties.Select(Mapping.ToDto).ToList(),
            invoices.OrderByDescending(i => i.Period).Take(12).Select(i => Mapping.ToDto(i, today)).ToList());

        return Ok(statement);
    }
}
