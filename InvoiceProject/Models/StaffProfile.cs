namespace InvoiceProject.Models;

public class StaffProfile
{
    public int Id { get; set; }
    public int UserId { get; set; } 
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public DateTime? BirthDate { get; set; }
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string IdNumber { get; set; } = string.Empty; 
    public string BankAccountNumber { get; set; } = string.Empty;
    public string BankName { get; set; } = string.Empty;
    public decimal Wage { get; set; } = 0; 
    public decimal Bonuses { get; set; } = 0; 
    public string Position { get; set; } = string.Empty; 
    public int WorkingHoursPerWeek { get; set; } = 40;
    public DateTime? HireDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
    public ICollection<WagePayment> WagePayments { get; set; } = new List<WagePayment>();
}

