namespace InvoiceProject.Models;

public class InvoiceItem
{
    public int Id { get; set; }
    public int InvoiceId { get; set; }
    public int? ProductId { get; set; } // Link to product if item is a product
    public string Description { get; set; } = string.Empty;
    public int Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal DiscountAmount { get; set; } = 0; // Item-level discount (fixed)
    public decimal DiscountPercent { get; set; } = 0; // Item-level discount (percentage)
    public decimal Total { get; set; }

    public Invoice Invoice { get; set; } = null!;
    public Product? Product { get; set; }
}

