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
[Route("api/properties")]
public class PropertiesController : ControllerBase
{
    private readonly AppDbContext _db;
    public PropertiesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<PropertyDto>>> List()
    {
        var query = _db.Properties.Include(p => p.Owner).Include(p => p.Units).AsQueryable();
        if (User.Role() == "Owner") query = query.Where(p => p.OwnerId == User.OwnerId());
        if (User.Role() == "Tenant") query = query.Where(p => p.Units.Any(u => u.Leases.Any(l => l.TenantId == User.TenantId())));
        var properties = await query.OrderBy(p => p.Name).ToListAsync();
        return Ok(properties.Select(Mapping.ToDto).ToList());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PropertyDto>> Get(int id)
    {
        var property = await _db.Properties.Include(p => p.Owner).Include(p => p.Units).FirstOrDefaultAsync(p => p.Id == id);
        if (property == null) return NotFound();
        return Ok(Mapping.ToDto(property));
    }

    [Authorize(Roles = "Manager")]
    [HttpPost]
    public async Task<ActionResult<PropertyDto>> Create(PropertyRequest request)
    {
        if (!await _db.Owners.AnyAsync(o => o.Id == request.OwnerId)) return BadRequest(new { message = "Unknown owner." });
        var property = new Property
        {
            Name = request.Name.Trim(),
            Address = request.Address.Trim(),
            City = request.City.Trim(),
            Type = string.IsNullOrWhiteSpace(request.Type) ? "Residential" : request.Type.Trim(),
            OwnerId = request.OwnerId
        };
        _db.Properties.Add(property);
        await _db.SaveChangesAsync();
        var created = await _db.Properties.Include(p => p.Owner).Include(p => p.Units).FirstAsync(p => p.Id == property.Id);
        return Ok(Mapping.ToDto(created));
    }
}
