using PropertyHub.Api.Models;

namespace PropertyHub.Api.Contracts;

public record LoginRequest(string Email, string Password);

public record LoginResponse(string Token, UserDto User);

public record UserDto(int Id, string Email, string FullName, string Role, int? OwnerId, int? TenantId);

public record OwnerDto(int Id, string FullName, string Phone, string Email, string Company, int PropertyCount, int UnitCount);

public record PropertyDto(int Id, string Name, string Address, string City, string Type, int OwnerId, string OwnerName,
    int UnitCount, int OccupiedCount, decimal MonthlyRentRoll);

public record PropertyRequest(string Name, string Address, string City, string Type, int OwnerId);

public record UnitDto(int Id, int PropertyId, string PropertyName, string Code, int Bedrooms, int Bathrooms,
    double AreaSqm, decimal MonthlyRent, string Status, string? CurrentTenant, DateOnly? LeaseEnd);

public record UnitRequest(int PropertyId, string Code, int Bedrooms, int Bathrooms, double AreaSqm, decimal MonthlyRent, string? Status);

public record TenantDto(int Id, string FullName, string Phone, string Email, int ActiveLeases, decimal Outstanding);

public record TenantRequest(string FullName, string Phone, string Email);

public record LeaseDto(int Id, int UnitId, string UnitCode, string PropertyName, int TenantId, string TenantName,
    DateOnly StartDate, DateOnly EndDate, decimal MonthlyRent, decimal Deposit, string Status, bool AutoRenew,
    int DaysToExpiry, decimal Outstanding);

public record LeaseRequest(int UnitId, int TenantId, DateOnly StartDate, DateOnly EndDate, decimal MonthlyRent, decimal Deposit, bool AutoRenew, string? Notes);

public record RenewRequest(int Months, decimal? NewRent);

public record InvoiceDto(int Id, int LeaseId, string UnitCode, string TenantName, string Period, DateOnly DueDate,
    decimal Amount, decimal AmountPaid, decimal Balance, string Status);

public record PaymentRequest(decimal Amount, string Method, string? Reference);

public record MaintenanceDto(int Id, int UnitId, string UnitCode, string PropertyName, string Title, string Description,
    string Priority, string Status, decimal? Cost, string ReportedBy, DateTime ReportedAt, DateTime? ClosedAt);

public record MaintenanceRequestDto(int UnitId, string Title, string Description, string Priority, string ReportedBy);

public record MaintenanceUpdateRequest(string? Status, decimal? Cost);

public record DashboardSummary(int TotalUnits, int Occupied, int Vacant, int UnderMaintenance, double OccupancyRate,
    decimal MonthlyRentRoll, decimal CollectedThisMonth, decimal Outstanding, int OpenMaintenance,
    int LeasesExpiringSoon, List<PeriodPoint> CollectionTrend, List<StatusSlice> UnitMix);

public record PeriodPoint(string Period, decimal Expected, decimal Collected);

public record StatusSlice(string Label, int Value);

public record OwnerStatement(int OwnerId, string OwnerName, int Properties, int Units, int Occupied,
    decimal MonthlyRentRoll, decimal CollectedLast90Days, decimal Outstanding, decimal MaintenanceCostLast90Days,
    List<PropertyDto> PropertyList, List<InvoiceDto> RecentInvoices);
