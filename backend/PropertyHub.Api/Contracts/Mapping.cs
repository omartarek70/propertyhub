using PropertyHub.Api.Models;

namespace PropertyHub.Api.Contracts;

public static class Mapping
{
    public static string InvoiceStatusOf(Invoice i, DateOnly today)
    {
        if (i.AmountPaid >= i.Amount) return "Paid";
        if (i.DueDate < today) return "Overdue";
        return i.AmountPaid > 0 ? "Partial" : "Unpaid";
    }

    public static InvoiceDto ToDto(Invoice i, DateOnly today) => new(
        i.Id, i.LeaseId, i.Lease?.Unit?.Code ?? "", i.Lease?.Tenant?.FullName ?? "", i.Period, i.DueDate,
        i.Amount, i.AmountPaid, i.Amount - i.AmountPaid, InvoiceStatusOf(i, today));

    public static string LeaseStatusOf(Lease l, DateOnly today)
    {
        if (l.Status == LeaseStatus.Terminated) return "Terminated";
        if (l.EndDate < today) return "Expired";
        return l.EndDate <= today.AddDays(60) ? "Expiring" : "Active";
    }

    public static LeaseDto ToDto(Lease l, DateOnly today) => new(
        l.Id, l.UnitId, l.Unit?.Code ?? "", l.Unit?.Property?.Name ?? "", l.TenantId, l.Tenant?.FullName ?? "",
        l.StartDate, l.EndDate, l.MonthlyRent, l.Deposit, LeaseStatusOf(l, today), l.AutoRenew,
        (l.EndDate.DayNumber - today.DayNumber),
        l.Invoices.Sum(i => i.Amount - i.AmountPaid));

    public static UnitDto ToDto(Unit u, DateOnly today)
    {
        var lease = u.Leases
            .Where(l => l.Status != LeaseStatus.Terminated && l.StartDate <= today && l.EndDate >= today)
            .OrderByDescending(l => l.StartDate)
            .FirstOrDefault();
        return new UnitDto(u.Id, u.PropertyId, u.Property?.Name ?? "", u.Code, u.Bedrooms, u.Bathrooms, u.AreaSqm,
            u.MonthlyRent, u.Status.ToString(), lease?.Tenant?.FullName, lease?.EndDate);
    }

    public static PropertyDto ToDto(Property p) => new(
        p.Id, p.Name, p.Address, p.City, p.Type, p.OwnerId, p.Owner?.FullName ?? "",
        p.Units.Count, p.Units.Count(u => u.Status == UnitStatus.Occupied), p.Units.Where(u => u.Status == UnitStatus.Occupied).Sum(u => u.MonthlyRent));

    public static MaintenanceDto ToDto(MaintenanceRequest m) => new(
        m.Id, m.UnitId, m.Unit?.Code ?? "", m.Unit?.Property?.Name ?? "", m.Title, m.Description,
        m.Priority.ToString(), m.Status.ToString(), m.Cost, m.ReportedBy, m.ReportedAt, m.ClosedAt);

    public static OwnerDto ToDto(Owner o) => new(
        o.Id, o.FullName, o.Phone, o.Email, o.Company, o.Properties.Count, o.Properties.Sum(p => p.Units.Count));
}
