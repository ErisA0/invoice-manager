namespace InvoiceProject.Models;

public class WagePayment
{
    public int Id { get; set; }
    public int StaffProfileId { get; set; }
    public int UserId { get; set; } 
    public int Year { get; set; }
    public int Month { get; set; } 
    public decimal Amount { get; set; }
    public bool IsPaid { get; set; } = false;
    public DateTime? PaidDate { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public StaffProfile StaffProfile { get; set; } = null!;
}








