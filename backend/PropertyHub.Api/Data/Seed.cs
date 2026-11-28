using Microsoft.EntityFrameworkCore;
using PropertyHub.Api.Models;
using PropertyHub.Api.Services;

namespace PropertyHub.Api.Data;

public static class Seed
{
    public static async Task RunAsync(AppDbContext db)
    {
        if (await db.Users.AnyAsync()) return;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var monthStart = new DateOnly(today.Year, today.Month, 1);

        var owner1 = new Owner { FullName = "Nile Real Estate Holdings", Phone = "+20 100 111 2233", Email = "ops@nileholdings.example", Company = "Nile Holdings" };
        var owner2 = new Owner { FullName = "Hassan El-Sayed", Phone = "+20 122 555 8899", Email = "hassan@example.com", Company = "Private owner" };
        db.Owners.AddRange(owner1, owner2);

        var p1 = new Property { Name = "Palm Residence", Address = "12 El-Nasr St, New Maadi", City = "Cairo", Type = "Residential", Owner = owner1 };
        var p2 = new Property { Name = "Business Bay Tower", Address = "5th Settlement, 90th St", City = "Cairo", Type = "Commercial", Owner = owner1 };
        var p3 = new Property { Name = "Corniche Apartments", Address = "Corniche El Nil, Beni Suef", City = "Beni Suef", Type = "Residential", Owner = owner2 };
        db.Properties.AddRange(p1, p2, p3);

        var units = new List<Unit>
        {
            new() { Property = p1, Code = "A-101", Bedrooms = 2, Bathrooms = 1, AreaSqm = 95, MonthlyRent = 8500m, Status = UnitStatus.Occupied },
            new() { Property = p1, Code = "A-102", Bedrooms = 2, Bathrooms = 1, AreaSqm = 92, MonthlyRent = 8200m, Status = UnitStatus.Vacant },
            new() { Property = p1, Code = "A-201", Bedrooms = 3, Bathrooms = 2, AreaSqm = 130, MonthlyRent = 11500m, Status = UnitStatus.Occupied },
            new() { Property = p1, Code = "A-202", Bedrooms = 3, Bathrooms = 2, AreaSqm = 128, MonthlyRent = 11000m, Status = UnitStatus.Vacant },
            new() { Property = p1, Code = "A-301", Bedrooms = 4, Bathrooms = 3, AreaSqm = 175, MonthlyRent = 16000m, Status = UnitStatus.UnderMaintenance },
            new() { Property = p2, Code = "B-G01", Bedrooms = 0, Bathrooms = 1, AreaSqm = 60, MonthlyRent = 18000m, Status = UnitStatus.Occupied },
            new() { Property = p2, Code = "B-G02", Bedrooms = 0, Bathrooms = 1, AreaSqm = 58, MonthlyRent = 17500m, Status = UnitStatus.Occupied },
            new() { Property = p2, Code = "B-101", Bedrooms = 0, Bathrooms = 2, AreaSqm = 110, MonthlyRent = 26000m, Status = UnitStatus.Vacant },
            new() { Property = p3, Code = "C-01", Bedrooms = 3, Bathrooms = 2, AreaSqm = 140, MonthlyRent = 7000m, Status = UnitStatus.Occupied },
            new() { Property = p3, Code = "C-02", Bedrooms = 2, Bathrooms = 1, AreaSqm = 88, MonthlyRent = 5200m, Status = UnitStatus.Occupied }
        };
        db.Units.AddRange(units);

        var tenants = new List<Tenant>
        {
            new() { FullName = "Ahmed Kamal", Phone = "+20 111 234 5678", Email = "ahmed.kamal@example.com" },
            new() { FullName = "Mona Adel", Phone = "+20 100 987 6543", Email = "mona.adel@example.com" },
            new() { FullName = "Sara Fathy", Phone = "+20 106 445 1122", Email = "sara.fathy@example.com" },
            new() { FullName = "Tarek Nabil", Phone = "+20 128 776 3344", Email = "tarek.nabil@example.com" },
            new() { FullName = "Delta Retail LLC", Phone = "+20 2 2511 8899", Email = "finance@deltaretail.example" },
            new() { FullName = "Hala Mostafa", Phone = "+20 109 330 7711", Email = "hala.mostafa@example.com" }
        };
        db.Tenants.AddRange(tenants);

        var leases = new List<Lease>
        {
            new() { Unit = units[0], Tenant = tenants[0], StartDate = today.AddMonths(-10), EndDate = today.AddDays(45), MonthlyRent = 8500m, Deposit = 17000m, AutoRenew = true },
            new() { Unit = units[1], Tenant = tenants[1], StartDate = today.AddMonths(-14), EndDate = today.AddMonths(-2), MonthlyRent = 8200m, Deposit = 16400m },
            new() { Unit = units[2], Tenant = tenants[2], StartDate = today.AddMonths(-4), EndDate = today.AddMonths(8), MonthlyRent = 11500m, Deposit = 23000m, AutoRenew = true },
            new() { Unit = units[5], Tenant = tenants[4], StartDate = today.AddMonths(-6), EndDate = today.AddMonths(6), MonthlyRent = 18000m, Deposit = 54000m },
            new() { Unit = units[6], Tenant = tenants[3], StartDate = today.AddMonths(-3), EndDate = today.AddMonths(9), MonthlyRent = 17500m, Deposit = 52500m },
            new() { Unit = units[8], Tenant = tenants[5], StartDate = today.AddMonths(-8), EndDate = today.AddMonths(4), MonthlyRent = 7000m, Deposit = 14000m },
            new() { Unit = units[9], Tenant = tenants[1], StartDate = today.AddMonths(-1), EndDate = today.AddMonths(11), MonthlyRent = 5200m, Deposit = 10400m, AutoRenew = true }
        };
        foreach (var l in leases) l.Status = l.EndDate < today ? LeaseStatus.Expired : (l.EndDate <= today.AddDays(60) ? LeaseStatus.Expiring : LeaseStatus.Active);
        db.Leases.AddRange(leases);

        var random = new Random(7);
        var payments = new List<Payment>();
        foreach (var lease in leases)
        {
            for (var m = 5; m >= 0; m--)
            {
                var periodDate = monthStart.AddMonths(-m);
                var invoice = new Invoice
                {
                    Lease = lease,
                    Period = periodDate.ToString("yyyy-MM"),
                    DueDate = periodDate.AddDays(4),
                    Amount = lease.MonthlyRent
                };
                var roll = random.NextDouble();
                if (m > 0) invoice.AmountPaid = roll < 0.82 ? lease.MonthlyRent : (roll < 0.93 ? Math.Round(lease.MonthlyRent * 0.5m, 0) : 0m);
                else invoice.AmountPaid = roll < 0.55 ? lease.MonthlyRent : 0m;

                if (invoice.AmountPaid > 0)
                {
                    payments.Add(new Payment
                    {
                        Invoice = invoice,
                        Amount = invoice.AmountPaid,
                        PaidAt = periodDate.AddDays(random.Next(2, 18)).ToDateTime(TimeOnly.MinValue),
                        Method = roll < 0.5 ? "Bank transfer" : (roll < 0.8 ? "Cash" : "Wallet"),
                        Reference = $"RC-{periodDate:yyyyMM}-{lease.Id}"
                    });
                }
                db.Invoices.Add(invoice);
            }
        }
        db.Payments.AddRange(payments);

        db.MaintenanceRequests.AddRange(
            new MaintenanceRequest { Unit = units[4], Title = "Full repaint and kitchen refit", Description = "Unit is being prepared for re-letting. Repaint all rooms, replace kitchen cabinet doors.", Priority = MaintenancePriority.Medium, Status = MaintenanceStatus.InProgress, Cost = 18500m, ReportedBy = "Operations", ReportedAt = DateTime.UtcNow.AddDays(-9) },
            new MaintenanceRequest { Unit = units[0], Title = "Water heater leaking", Description = "Tenant reports water pooling under the heater in the second bathroom.", Priority = MaintenancePriority.High, Status = MaintenanceStatus.Open, ReportedBy = "Ahmed Kamal", ReportedAt = DateTime.UtcNow.AddDays(-2) },
            new MaintenanceRequest { Unit = units[5], Title = "Shop front shutter stuck", Description = "Roller shutter jams halfway. Needs service before opening hours.", Priority = MaintenancePriority.High, Status = MaintenanceStatus.Resolved, Cost = 1200m, ReportedBy = "Delta Retail LLC", ReportedAt = DateTime.UtcNow.AddDays(-16), ClosedAt = DateTime.UtcNow.AddDays(-14) },
            new MaintenanceRequest { Unit = units[8], Title = "Air conditioner not cooling", Description = "Living room AC runs but does not cool. Gas refill likely.", Priority = MaintenancePriority.Medium, Status = MaintenanceStatus.Closed, Cost = 750m, ReportedBy = "Hala Mostafa", ReportedAt = DateTime.UtcNow.AddDays(-25), ClosedAt = DateTime.UtcNow.AddDays(-22) },
            new MaintenanceRequest { Unit = units[2], Title = "Broken window latch", Description = "Bedroom window does not lock properly.", Priority = MaintenancePriority.Low, Status = MaintenanceStatus.Open, ReportedBy = "Sara Fathy", ReportedAt = DateTime.UtcNow.AddDays(-1) });

        var users = new List<User>
        {
            new() { Email = "manager@propertyhub.demo", FullName = "Omar Tarek", Role = "Manager", PasswordHash = PasswordService.Hash("Demo@12345") },
            new() { Email = "owner@propertyhub.demo", FullName = "Nile Holdings", Role = "Owner", PasswordHash = PasswordService.Hash("Demo@12345"), OwnerId = 1 },
            new() { Email = "tenant@propertyhub.demo", FullName = "Ahmed Kamal", Role = "Tenant", PasswordHash = PasswordService.Hash("Demo@12345"), TenantId = 1 }
        };
        db.Users.AddRange(users);

        await db.SaveChangesAsync();

        foreach (var u in db.Users.Where(u => u.Role == "Owner"))
        {
            // owner ids are assigned by the database in insertion order
        }
    }
}
