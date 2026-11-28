namespace PropertyHub.Api.Models;

public enum UnitStatus { Vacant, Occupied, UnderMaintenance }
public enum LeaseStatus { Active, Expiring, Expired, Terminated }
public enum MaintenancePriority { Low, Medium, High }
public enum MaintenanceStatus { Open, InProgress, Resolved, Closed }

public class User
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string FullName { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "Manager"; // Manager | Owner | Tenant
    public int? OwnerId { get; set; }
    public int? TenantId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Owner
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string Company { get; set; } = "";
    public List<Property> Properties { get; set; } = new();
}

public class Property
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Address { get; set; } = "";
    public string City { get; set; } = "";
    public string Type { get; set; } = "Residential";
    public int OwnerId { get; set; }
    public Owner? Owner { get; set; }
    public List<Unit> Units { get; set; } = new();
}

public class Unit
{
    public int Id { get; set; }
    public int PropertyId { get; set; }
    public Property? Property { get; set; }
    public string Code { get; set; } = "";
    public int Bedrooms { get; set; }
    public int Bathrooms { get; set; }
    public double AreaSqm { get; set; }
    public decimal MonthlyRent { get; set; }
    public UnitStatus Status { get; set; } = UnitStatus.Vacant;
    public List<Lease> Leases { get; set; } = new();
    public List<MaintenanceRequest> MaintenanceRequests { get; set; } = new();
}

public class Tenant
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public List<Lease> Leases { get; set; } = new();
}

public class Lease
{
    public int Id { get; set; }
    public int UnitId { get; set; }
    public Unit? Unit { get; set; }
    public int TenantId { get; set; }
    public Tenant? Tenant { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public decimal MonthlyRent { get; set; }
    public decimal Deposit { get; set; }
    public LeaseStatus Status { get; set; } = LeaseStatus.Active;
    public bool AutoRenew { get; set; }
    public string Notes { get; set; } = "";
    public List<Invoice> Invoices { get; set; } = new();
}

public class Invoice
{
    public int Id { get; set; }
    public int LeaseId { get; set; }
    public Lease? Lease { get; set; }
    public string Period { get; set; } = ""; // yyyy-MM
    public DateOnly DueDate { get; set; }
    public decimal Amount { get; set; }
    public decimal AmountPaid { get; set; }
    public List<Payment> Payments { get; set; } = new();
}

public class Payment
{
    public int Id { get; set; }
    public int InvoiceId { get; set; }
    public Invoice? Invoice { get; set; }
    public decimal Amount { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
    public string Method { get; set; } = "Cash";
    public string Reference { get; set; } = "";
}

public class MaintenanceRequest
{
    public int Id { get; set; }
    public int UnitId { get; set; }
    public Unit? Unit { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public MaintenancePriority Priority { get; set; } = MaintenancePriority.Medium;
    public MaintenanceStatus Status { get; set; } = MaintenanceStatus.Open;
    public decimal? Cost { get; set; }
    public string ReportedBy { get; set; } = "";
    public DateTime ReportedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ClosedAt { get; set; }
}
