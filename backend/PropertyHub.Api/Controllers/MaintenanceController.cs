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
[Route("api/maintenance")]
public class MaintenanceController : ControllerBase
{
    private readonly AppDbContext _db;
    public MaintenanceController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<MaintenanceDto>>> List([FromQuery] string? status)
    {
        var query = Scope.Maintenance(_db, User.Role(), User.OwnerId(), User.TenantId())
            .Include(m => m.Unit).ThenInclude(u => u!.Property)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<MaintenanceStatus>(status, true, out var parsed))
            query = query.Where(m => m.Status == parsed);

        var items = await query.OrderByDescending(m => m.ReportedAt).ToListAsync();
        return Ok(items.Select(Mapping.ToDto).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<MaintenanceDto>> Create(MaintenanceRequestDto request)
    {
        var unit = await _db.Units.Include(u => u.Property).FirstOrDefaultAsync(u => u.Id == request.UnitId);
        if (unit == null) return BadRequest(new { message = "Unknown unit." });
        if (User.Role() == "Owner" && unit.Property?.OwnerId != User.OwnerId()) return Forbid();
        if (User.Role() == "Tenant" && !await _db.Leases.AnyAsync(l => l.UnitId == unit.Id && l.TenantId == User.TenantId())) return Forbid();

        var item = new MaintenanceRequest
        {
            UnitId = request.UnitId,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Priority = Enum.TryParse<MaintenancePriority>(request.Priority, true, out var priority) ? priority : MaintenancePriority.Medium,
            ReportedBy = string.IsNullOrWhiteSpace(request.ReportedBy) ? "Tenant" : request.ReportedBy,
            Status = MaintenanceStatus.Open,
            ReportedAt = DateTime.UtcNow
        };
        _db.MaintenanceRequests.Add(item);
        await _db.SaveChangesAsync();
        item.Unit = unit;
        return Ok(Mapping.ToDto(item));
    }

    [Authorize(Roles = "Manager")]
    [HttpPatch("{id:int}")]
    public async Task<ActionResult<MaintenanceDto>> Update(int id, MaintenanceUpdateRequest request)
    {
        var item = await _db.MaintenanceRequests.Include(m => m.Unit).ThenInclude(u => u!.Property).FirstOrDefaultAsync(m => m.Id == id);
        if (item == null) return NotFound();

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            if (!Enum.TryParse<MaintenanceStatus>(request.Status, true, out var status)) return BadRequest(new { message = "Unknown status." });
            item.Status = status;
            if (status is MaintenanceStatus.Resolved or MaintenanceStatus.Closed)
            {
                item.ClosedAt = DateTime.UtcNow;
                if (item.Unit != null && item.Unit.Status == UnitStatus.UnderMaintenance) item.Unit.Status = UnitStatus.Vacant;
            }
            if (status is MaintenanceStatus.Open or MaintenanceStatus.InProgress && item.Unit != null && item.Unit.Status == UnitStatus.Vacant)
                item.Unit.Status = UnitStatus.UnderMaintenance;
        }
        if (request.Cost.HasValue) item.Cost = request.Cost.Value;
        await _db.SaveChangesAsync();
        return Ok(Mapping.ToDto(item));
    }
}
