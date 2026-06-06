namespace InvoiceProject.Models;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty; 
    public string Role { get; set; } = "Staff"; // Admin, Staff
    public string FullName { get; set; } = string.Empty;
    public string Company { get; set; } = string.Empty; 
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime LastLoginAt { get; set; }

    public static string ExtractCompanyFromEmail(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
            return string.Empty;

        var parts = email.Split('@');
        if (parts.Length != 2)
            return string.Empty;

        var domain = parts[1];
        //take company name from domain ("flori.com" to "flori")
        var companyParts = domain.Split('.');
        return companyParts.Length > 0 ? companyParts[0] : string.Empty;
    }
}

