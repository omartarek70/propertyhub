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
[Route("api/invoices")]
public class InvoicesController : ControllerBase
{
    private readonly AppDbContext _db;
    public InvoicesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<InvoiceDto>>> List([FromQuery] string? status, [FromQuery] string? period, [FromQuery] int? leaseId)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var query = Scope.Invoices(_db, User.Role(), User.OwnerId(), User.TenantId())
            .Include(i => i.Lease).ThenInclude(l => l!.Unit)
            .Include(i => i.Lease).ThenInclude(l => l!.Tenant)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(period)) query = query.Where(i => i.Period == period);
        if (leaseId.HasValue) query = query.Where(i => i.LeaseId == leaseId.Value);

        var invoices = await query.OrderByDescending(i => i.Period).ThenBy(i => i.LeaseId).ToListAsync();
        var dtos = invoices.Select(i => Mapping.ToDto(i, today)).ToList();
        if (!string.IsNullOrWhiteSpace(status)) dtos = dtos.Where(d => d.Status.Equals(status, StringComparison.OrdinalIgnoreCase)).ToList();
        return Ok(dtos);
    }

    [Authorize(Roles = "Manager")]
    [HttpPost("{id:int}/payments")]
    public async Task<ActionResult<InvoiceDto>> RecordPayment(int id, PaymentRequest request)
    {
        var invoice = await _db.Invoices.Include(i => i.Payments)
            .Include(i => i.Lease).ThenInclude(l => l!.Unit)
            .Include(i => i.Lease).ThenInclude(l => l!.Tenant)
            .FirstOrDefaultAsync(i => i.Id == id);
        if (invoice == null) return NotFound();

        var balance = invoice.Amount - invoice.AmountPaid;
        if (request.Amount <= 0) return BadRequest(new { message = "Payment amount must be positive." });
        if (request.Amount > balance + 0.01m) return BadRequest(new { message = $"Payment is more than the remaining balance ({balance:0.00})." });

        _db.Payments.Add(new Payment
        {
            InvoiceId = invoice.Id,
            Amount = request.Amount,
            Method = string.IsNullOrWhiteSpace(request.Method) ? "Cash" : request.Method,
            Reference = request.Reference ?? "",
            PaidAt = DateTime.UtcNow
        });
        invoice.AmountPaid += request.Amount;
        await _db.SaveChangesAsync();
        return Ok(Mapping.ToDto(invoice, DateOnly.FromDateTime(DateTime.UtcNow)));
    }
}
