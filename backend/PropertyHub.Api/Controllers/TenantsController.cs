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
[Route("api/tenants")]
public class TenantsController : ControllerBase
{
    private readonly AppDbContext _db;
    public TenantsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<TenantDto>>> List()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var tenants = await _db.Tenants
            .Include(t => t.Leases).ThenInclude(l => l.Invoices)
            .Include(t => t.Leases).ThenInclude(l => l.Unit).ThenInclude(u => u!.Property)
            .OrderBy(t => t.FullName)
            .ToListAsync();

        var result = tenants.Select(t =>
        {
            var leases = t.Leases.Where(l => Mapping.LeaseStatusOf(l, today) is "Active" or "Expiring").ToList();
            return new TenantDto(t.Id, t.FullName, t.Phone, t.Email, leases.Count, leases.Sum(l => l.Invoices.Sum(i => i.Amount - i.AmountPaid)));
        }).ToList();

        if (User.Role() == "Owner")
        {
            var ownerId = User.OwnerId();
            var visible = await _db.Leases.Where(l => l.Unit!.Property!.OwnerId == ownerId).Select(l => l.TenantId).Distinct().ToListAsync();
            result = result.Where(r => visible.Contains(r.Id)).ToList();
        }
        if (User.Role() == "Tenant") result = result.Where(r => r.Id == User.TenantId()).ToList();
        return Ok(result);
    }

    [Authorize(Roles = "Manager")]
    [HttpPost]
    public async Task<ActionResult<TenantDto>> Create(TenantRequest request)
    {
        var tenant = new Tenant { FullName = request.FullName.Trim(), Phone = request.Phone.Trim(), Email = request.Email.Trim() };
        _db.Tenants.Add(tenant);
        await _db.SaveChangesAsync();
        return Ok(new TenantDto(tenant.Id, tenant.FullName, tenant.Phone, tenant.Email, 0, 0));
    }
}
