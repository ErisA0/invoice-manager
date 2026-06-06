using Microsoft.EntityFrameworkCore;
using InvoiceProject.Data;
using InvoiceProject.Models;

namespace InvoiceProject.Services;

public class ReportService
{
    private readonly AppDbContext _db;

    public ReportService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<decimal> GetRevenueAsync(DateTime start, DateTime end)
    {
        start = start.Date;
        end = end.Date.AddDays(1).AddTicks(-1);
        
        return await _db.Invoices
            .Where(i => i.InvoiceDate >= start && i.InvoiceDate <= end 
                && i.Type != "Quote")
            .SumAsync(i => (decimal?)i.Total) ?? 0m;
    }

    public async Task<List<RevenueByDate>> GetRevenueByDateAsync(DateTime start, DateTime end)
    {
        start = start.Date;
        end = end.Date.AddDays(1).AddTicks(-1);
        
        return await _db.Invoices
            .Where(i => i.InvoiceDate >= start && i.InvoiceDate <= end 
                && i.Type != "Quote")
            .GroupBy(i => i.InvoiceDate.Date)
            .Select(g => new RevenueByDate { Date = g.Key, Amount = g.Sum(i => (decimal?)i.Total) ?? 0m })
            .OrderBy(r => r.Date)
            .ToListAsync();
    }

    public async Task<List<ExpenseByCategory>> GetExpensesByCategoryAsync(DateTime start, DateTime end)
    {
        return await _db.Expenses
            .Where(e => e.ExpenseDate >= start && e.ExpenseDate <= end
                && e.Category != "Product Purchase"
                && e.Category != "Grant"
                && e.Category != "Sponsor")
            .GroupBy(e => e.Category)
            .Select(g => new ExpenseByCategory 
            { 
                Category = g.Key ?? "Uncategorized", 
                Amount = g.Sum(e => (decimal?)e.Amount) ?? 0m 
            })
            .ToListAsync();
    }

    public async Task<decimal> GetCostOfGoodsSoldAsync(DateTime start, DateTime end)
    {
        start = start.Date;
        end = end.Date.AddDays(1).AddTicks(-1);
        
        var invoices = await _db.Invoices
            .Include(i => i.Items)
            .ThenInclude(item => item.Product)
            .Where(i => i.InvoiceDate >= start && i.InvoiceDate <= end 
                && i.Type != "Quote")
            .ToListAsync();

        decimal cogs = 0m;
        foreach (var inv in invoices)
        {
            foreach (var item in inv.Items)
            {
                if (item.ProductId.HasValue && item.Product != null)
                {
                    var cost = item.Product.Cost;
                    cogs += item.Quantity * cost;
                }
            }
        }
        return cogs;
    }

    public async Task<decimal> GetProductPurchaseExpensesAsync(DateTime start, DateTime end)
    {
        return await _db.Expenses
            .Where(e => e.Category == "Product Purchase" && e.ExpenseDate <= end)
            .SumAsync(e => (decimal?)e.Amount) ?? 0m;
    }

    public async Task<decimal> GetOperatingExpensesAsync(DateTime start, DateTime end)
    {
        return await _db.Expenses
            .Where(e => e.ExpenseDate >= start && e.ExpenseDate <= end 
                && e.Category != "Product Purchase" 
                && e.Category != "Grant" 
                && e.Category != "Sponsor")
            .SumAsync(e => (decimal?)e.Amount) ?? 0m;
    }

    public async Task<decimal> GetGrantsSponsorsAsync(DateTime start, DateTime end)
    {
        return await _db.Expenses
            .Where(e => e.ExpenseDate >= start && e.ExpenseDate <= end 
                && (e.Category == "Grant" || e.Category == "Sponsor"))
            .SumAsync(e => (decimal?)e.Amount) ?? 0m;
    }

    public async Task<decimal> GetWagesAsync(DateTime start, DateTime end)
    {
        var totalMonthlyWages = await _db.StaffProfiles
            .Include(sp => sp.User)
            .Where(sp => sp.User != null && sp.User.IsActive && sp.Wage > 0)
            .SumAsync(sp => (decimal?)sp.Wage) ?? 0m;

        return totalMonthlyWages;
    }

    public async Task<decimal> GetBonusesAsync(DateTime start, DateTime end)
    {
        return await _db.StaffProfiles
            .Include(sp => sp.User)
            .Where(sp => sp.User != null && sp.User.IsActive)
            .SumAsync(sp => (decimal?)sp.Bonuses) ?? 0m;
    }

    public async Task<(int total, int paid, int unpaid)> GetInvoiceCountsAsync(DateTime start, DateTime end)
    {
        start = start.Date;
        end = end.Date.AddDays(1).AddTicks(-1);
        
        var invoices = await _db.Invoices
            .Where(i => i.InvoiceDate >= start && i.InvoiceDate <= end && i.Type != "Quote")
            .ToListAsync();
        
        var total = invoices.Count;
        var paid = invoices.Count(i => i.Status == "Paid");
        var unpaid = total - paid;
        
        return (total, paid, unpaid);
    }

    public async Task<FinancialSummary> GetFinancialSummaryAsync(DateTime start, DateTime end)
    {
        end = end.Date.AddDays(1).AddTicks(-1);

        var revenue = await GetRevenueAsync(start, end);

        var cogs = await GetCostOfGoodsSoldAsync(start, end);

        var productPurchaseExpenses = await GetProductPurchaseExpensesAsync(start, end);

        var operatingExpenses = await GetOperatingExpensesAsync(start, end);

        var wages = await GetWagesAsync(start, end);

        var bonuses = await GetBonusesAsync(start, end);

        var grantsSponsors = await GetGrantsSponsorsAsync(start, end);

        var (totalInvoices, paidInvoices, unpaidInvoices) = await GetInvoiceCountsAsync(start, end);

        var profitFromSales = revenue - cogs; // Profit made from selling products

        var remainingProductExpenses = productPurchaseExpenses; // Full product purchase expenses (not reduced)

        var totalExpenses = productPurchaseExpenses + operatingExpenses + wages + bonuses;

        var totalRevenue = revenue + grantsSponsors;

        var profit = profitFromSales; // Net Profit is the profit from sales
        var profitMargin = totalRevenue > 0 ? Math.Round((profitFromSales / totalRevenue * 100), 2) : 0;

        // Debug logging
        Console.WriteLine($"📊 Financial Summary Debug ({start:yyyy-MM-dd} to {end:yyyy-MM-dd}):");
        Console.WriteLine($"   Revenue (from invoices): ${revenue:F2}");
        Console.WriteLine($"   Grants/Sponsors: ${grantsSponsors:F2}");
        Console.WriteLine($"   Total Revenue: ${totalRevenue:F2}");
        Console.WriteLine($"   COGS: ${cogs:F2}");
        Console.WriteLine($"   Product Purchase Expenses (cumulative): ${productPurchaseExpenses:F2}");
        Console.WriteLine($"   Remaining Product Expenses: ${remainingProductExpenses:F2}");
        Console.WriteLine($"   Operating Expenses: ${operatingExpenses:F2}");
        Console.WriteLine($"   Wages: ${wages:F2}");
        Console.WriteLine($"   Bonuses: ${bonuses:F2}");
        Console.WriteLine($"   Total Expenses: ${totalExpenses:F2}");
        Console.WriteLine($"   Profit from Sales: ${profitFromSales:F2}");
        Console.WriteLine($"   Net Profit: ${profit:F2}");
        Console.WriteLine($"   Profit Margin: {profitMargin}%");

        return new FinancialSummary
        {
            Revenue = revenue,
            TotalRevenue = totalRevenue,
            CostOfGoodsSold = cogs,
            ProductPurchaseExpenses = productPurchaseExpenses,
            RemainingProductExpenses = remainingProductExpenses,
            OperatingExpenses = operatingExpenses,
            ManualExpenses = operatingExpenses, // Manual expenses = operating expenses (excluding product purchases, grants, sponsors)
            Wages = wages,
            Bonuses = bonuses,
            TotalExpenses = totalExpenses,
            GrantsSponsors = grantsSponsors,
            Profit = profit,
            ProfitMargin = profitMargin,
            TotalInvoices = totalInvoices,
            PaidInvoices = paidInvoices,
            UnpaidInvoices = unpaidInvoices
        };
    }
}

public class FinancialSummary
{
    public decimal Revenue { get; set; }
    public decimal TotalRevenue { get; set; }
    public decimal CostOfGoodsSold { get; set; }
    public decimal ProductPurchaseExpenses { get; set; }
    public decimal RemainingProductExpenses { get; set; }
    public decimal OperatingExpenses { get; set; }
    public decimal ManualExpenses { get; set; }
    public decimal Wages { get; set; }
    public decimal Bonuses { get; set; }
    public decimal TotalExpenses { get; set; }
    public decimal GrantsSponsors { get; set; }
    public decimal Profit { get; set; }
    public decimal ProfitMargin { get; set; }
    public int TotalInvoices { get; set; }
    public int PaidInvoices { get; set; }
    public int UnpaidInvoices { get; set; }
}

public class RevenueByDate
{
    public DateTime Date { get; set; }
    public decimal Amount { get; set; }
}

public class ExpenseByCategory
{
    public string Category { get; set; } = string.Empty;
    public decimal Amount { get; set; }
}

