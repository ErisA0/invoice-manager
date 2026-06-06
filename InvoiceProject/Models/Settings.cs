namespace InvoiceProject.Models;

public class Settings
{
    public int Id { get; set; }
    public string CompanyName { get; set; } = "Your Company Name";
    public string CompanyLogoUrl { get; set; } = string.Empty;
    public string ManagerName { get; set; } = string.Empty;
    public string CompanyAddress { get; set; } = string.Empty;
    public string CompanyPhone { get; set; } = string.Empty;
    public string CompanyEmail { get; set; } = string.Empty;
    public string TaxId { get; set; } = string.Empty;
    public string DefaultNotes { get; set; } = string.Empty;
    public int DefaultPaymentTerms { get; set; } = 30; // days
    public decimal DefaultTaxRate { get; set; } = 0;

    // Theme Settings (Admin only)
    //public string PrimaryColor { get; set; } = "#2563eb"; // Blue
    //public string SecondaryColor { get; set; } = "#7c3aed"; // Purple
    //public string AccentColor { get; set; } = "#10b981"; // Green
    //public string NavbarColor { get; set; } = "#ffffff"; // White
    //public string SidebarColor { get; set; } = "#f9fafb"; // Light gray
    //public string ButtonColor { get; set; } = "#2563eb"; // Blue
    //public string ThemeMode { get; set; } = "light"; // light, dark

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

