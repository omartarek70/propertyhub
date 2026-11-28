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
[Route("api/units")]
public class UnitsController : ControllerBase
{
    private readonly AppDbContext _db;
    public UnitsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<UnitDto>>> List([FromQuery] string? status, [FromQuery] int? propertyId)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var query = Scope.Units(_db, User.UserId(), User.Role(), User.OwnerId(), User.TenantId())
            .Include(u => u.Property)
            .Include(u => u.Leases).ThenInclude(l => l.Tenant)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<UnitStatus>(status, true, out var parsed))
            query = query.Where(u => u.Status == parsed);
        if (propertyId.HasValue) query = query.Where(u => u.PropertyId == propertyId.Value);

        var units = await query.OrderBy(u => u.PropertyId).ThenBy(u => u.Code).ToListAsync();
        return Ok(units.Select(u => Mapping.ToDto(u, today)).ToList());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<UnitDto>> Get(int id)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var unit = await _db.Units.Include(u => u.Property).Include(u => u.Leases).ThenInclude(l => l.Tenant)
            .FirstOrDefaultAsync(u => u.Id == id);
        if (unit == null) return NotFound();
        if (User.Role() == "Owner" && unit.Property?.OwnerId != User.OwnerId()) return Forbid();
        return Ok(Mapping.ToDto(unit, today));
    }

    [Authorize(Roles = "Manager")]
    [HttpPost]
    public async Task<ActionResult<UnitDto>> Create(UnitRequest request)
    {
        if (!await _db.Properties.AnyAsync(p => p.Id == request.PropertyId)) return BadRequest(new { message = "Unknown property." });
        var unit = new Unit
        {
            PropertyId = request.PropertyId,
            Code = request.Code.Trim(),
            Bedrooms = request.Bedrooms,
            Bathrooms = request.Bathrooms,
            AreaSqm = request.AreaSqm,
            MonthlyRent = request.MonthlyRent,
            Status = Enum.TryParse<UnitStatus>(request.Status ?? "Vacant", true, out var status) ? status : UnitStatus.Vacant
        };
        _db.Units.Add(unit);
        await _db.SaveChangesAsync();
        var created = await _db.Units.Include(u => u.Property).Include(u => u.Leases).FirstAsync(u => u.Id == unit.Id);
        return Ok(Mapping.ToDto(created, DateOnly.FromDateTime(DateTime.UtcNow)));
    }

    [Authorize(Roles = "Manager")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<UnitDto>> Update(int id, UnitRequest request)
    {
        var unit = await _db.Units.Include(u => u.Property).Include(u => u.Leases).ThenInclude(l => l.Tenant)
            .FirstOrDefaultAsync(u => u.Id == id);
        if (unit == null) return NotFound();
        unit.Code = request.Code.Trim();
        unit.Bedrooms = request.Bedrooms;
        unit.Bathrooms = request.Bathrooms;
        unit.AreaSqm = request.AreaSqm;
        unit.MonthlyRent = request.MonthlyRent;
        if (Enum.TryParse<UnitStatus>(request.Status ?? "", true, out var status)) unit.Status = status;
        await _db.SaveChangesAsync();
        return Ok(Mapping.ToDto(unit, DateOnly.FromDateTime(DateTime.UtcNow)));
    }

    [Authorize(Roles = "Manager")]
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<UnitDto>> SetStatus(int id, [FromBody] StatusRequest request)
    {
        var unit = await _db.Units.Include(u => u.Property).Include(u => u.Leases).ThenInclude(l => l.Tenant)
            .FirstOrDefaultAsync(u => u.Id == id);
        if (unit == null) return NotFound();
        if (!Enum.TryParse<UnitStatus>(request.Status, true, out var status)) return BadRequest(new { message = "Unknown status." });
        unit.Status = status;
        await _db.SaveChangesAsync();
        return Ok(Mapping.ToDto(unit, DateOnly.FromDateTime(DateTime.UtcNow)));
    }
}

public record StatusRequest(string Status);
