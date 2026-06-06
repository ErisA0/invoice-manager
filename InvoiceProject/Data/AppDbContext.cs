using Microsoft.EntityFrameworkCore;
using InvoiceProject.Models;

namespace InvoiceProject.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Customer> Customers { get; set; }
    public DbSet<Invoice> Invoices { get; set; }
    public DbSet<InvoiceItem> InvoiceItems { get; set; }
    public DbSet<Settings> Settings { get; set; }
    public DbSet<Payment> Payments { get; set; }
    public DbSet<Product> Products { get; set; }
    public DbSet<Expense> Expenses { get; set; }
    public DbSet<User> Users { get; set; }
    public DbSet<StaffProfile> StaffProfiles { get; set; }
    public DbSet<WagePayment> WagePayments { get; set; }


    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Invoice>()
            .HasOne(i => i.Customer)
            .WithMany(c => c.Invoices)
            .HasForeignKey(i => i.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<InvoiceItem>()
            .HasOne(ii => ii.Invoice)
            .WithMany(i => i.Items)
            .HasForeignKey(ii => ii.InvoiceId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Payment>()
            .HasOne(p => p.Invoice)
            .WithMany(i => i.Payments)
            .HasForeignKey(p => p.InvoiceId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<InvoiceItem>()
            .HasOne(ii => ii.Product)
            .WithMany()
            .HasForeignKey(ii => ii.ProductId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<StaffProfile>()
            .HasOne(sp => sp.User)
            .WithMany()
            .HasForeignKey(sp => sp.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<WagePayment>()
            .HasOne(wp => wp.StaffProfile)
            .WithMany(sp => sp.WagePayments)
            .HasForeignKey(wp => wp.StaffProfileId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Invoice>()
            .HasOne(i => i.CreatedBy)
            .WithMany()
            .HasForeignKey(i => i.CreatedByUserId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<Invoice>()
            .Property(i => i.SubTotal)
            .HasPrecision(18, 2);
        modelBuilder.Entity<Invoice>()
            .Property(i => i.DiscountAmount)
            .HasPrecision(18, 2);
        modelBuilder.Entity<Invoice>()
            .Property(i => i.DiscountPercent)
            .HasPrecision(18, 2);
        modelBuilder.Entity<Invoice>()
            .Property(i => i.TaxAmount)
            .HasPrecision(18, 2);
        modelBuilder.Entity<Invoice>()
            .Property(i => i.TaxRate)
            .HasPrecision(18, 2);
        modelBuilder.Entity<Invoice>()
            .Property(i => i.Total)
            .HasPrecision(18, 2);

        modelBuilder.Entity<InvoiceItem>()
            .Property(ii => ii.UnitPrice)
            .HasPrecision(18, 2);
        modelBuilder.Entity<InvoiceItem>()
            .Property(ii => ii.DiscountAmount)
            .HasPrecision(18, 2);
        modelBuilder.Entity<InvoiceItem>()
            .Property(ii => ii.DiscountPercent)
            .HasPrecision(18, 2);
        modelBuilder.Entity<InvoiceItem>()
            .Property(ii => ii.Total)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Payment>()
            .Property(p => p.Amount)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Settings>()
            .Property(s => s.DefaultTaxRate)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Product>()
            .Property(p => p.Price)
            .HasPrecision(18, 2);
        modelBuilder.Entity<Product>()
            .Property(p => p.Cost)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Expense>()
            .Property(e => e.Amount)
            .HasPrecision(18, 2);

        modelBuilder.Entity<StaffProfile>()
            .Property(sp => sp.Wage)
            .HasPrecision(18, 2);
        
        modelBuilder.Entity<StaffProfile>()
            .Property(sp => sp.Bonuses)
            .HasPrecision(18, 2);

        modelBuilder.Entity<WagePayment>()
            .Property(wp => wp.Amount)
            .HasPrecision(18, 2);
    }
}
