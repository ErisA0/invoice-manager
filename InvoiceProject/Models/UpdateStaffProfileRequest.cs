namespace InvoiceProject.Models;

public class UpdateStaffProfileRequest
{
    public int? UserId { get; set; }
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
    public decimal? Wage { get; set; }
    public decimal? Bonuses { get; set; }
    public string Position { get; set; } = string.Empty;
    public int? WorkingHoursPerWeek { get; set; }
    public DateTime? HireDate { get; set; }
}

