using Microsoft.EntityFrameworkCore;
using PropertyHub.Api.Models;

namespace PropertyHub.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Owner> Owners => Set<Owner>();
    public DbSet<Property> Properties => Set<Property>();
    public DbSet<Unit> Units => Set<Unit>();
    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<Lease> Leases => Set<Lease>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<MaintenanceRequest> MaintenanceRequests => Set<MaintenanceRequest>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>().HasIndex(u => u.Email).IsUnique();
        b.Entity<Unit>().Property(u => u.Status).HasConversion<string>();
        b.Entity<Lease>().Property(l => l.Status).HasConversion<string>();
        b.Entity<MaintenanceRequest>().Property(m => m.Priority).HasConversion<string>();
        b.Entity<MaintenanceRequest>().Property(m => m.Status).HasConversion<string>();
        b.Entity<Invoice>().Property(i => i.Amount).HasPrecision(18, 2);
        b.Entity<Invoice>().Property(i => i.AmountPaid).HasPrecision(18, 2);
        b.Entity<Payment>().Property(p => p.Amount).HasPrecision(18, 2);
        b.Entity<Lease>().Property(l => l.MonthlyRent).HasPrecision(18, 2);
        b.Entity<Lease>().Property(l => l.Deposit).HasPrecision(18, 2);
        b.Entity<Unit>().Property(u => u.MonthlyRent).HasPrecision(18, 2);
        b.Entity<MaintenanceRequest>().Property(m => m.Cost).HasPrecision(18, 2);

        b.Entity<Property>().HasOne(p => p.Owner).WithMany(o => o.Properties).HasForeignKey(p => p.OwnerId);
        b.Entity<Unit>().HasOne(u => u.Property).WithMany(p => p.Units).HasForeignKey(u => u.PropertyId);
        b.Entity<Lease>().HasOne(l => l.Unit).WithMany(u => u.Leases).HasForeignKey(l => l.UnitId);
        b.Entity<Lease>().HasOne(l => l.Tenant).WithMany(t => t.Leases).HasForeignKey(l => l.TenantId);
        b.Entity<Invoice>().HasOne(i => i.Lease).WithMany(l => l.Invoices).HasForeignKey(i => i.LeaseId);
        b.Entity<Payment>().HasOne(p => p.Invoice).WithMany(i => i.Payments).HasForeignKey(p => p.InvoiceId);
        b.Entity<MaintenanceRequest>().HasOne(m => m.Unit).WithMany(u => u.MaintenanceRequests).HasForeignKey(m => m.UnitId);
    }
}
