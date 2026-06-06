using InvoiceProject.Services;

namespace InvoiceProject.Endpoints;

public static class ReportEndpoints
{
	public static void MapReportEndpoints(this WebApplication app)
	{
		app.MapGet("/reports/summary", async (string? startDate, string? endDate, ReportService reportService) =>
		{
			try
			{
				DateTime start, end;
				if (string.IsNullOrEmpty(startDate) || !DateTime.TryParse(startDate, out start))
				{
					start = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
				}
				if (string.IsNullOrEmpty(endDate) || !DateTime.TryParse(endDate, out end))
				{
					end = DateTime.UtcNow;
				}
				end = end.Date.AddDays(1).AddTicks(-1);

				var summary = await reportService.GetFinancialSummaryAsync(start, end);

				return Results.Ok(new
				{
					revenue = summary.Revenue,
					totalRevenue = summary.TotalRevenue,
					costOfGoodsSold = summary.CostOfGoodsSold,
					cogs = summary.CostOfGoodsSold,
					productExpenses = summary.ProductPurchaseExpenses,
					remainingProductExpenses = summary.RemainingProductExpenses,
					operatingExpenses = summary.OperatingExpenses,
					manualExpenses = summary.ManualExpenses,
					wages = summary.Wages,
					bonuses = summary.Bonuses,
                    totalExpenses = summary.TotalExpenses,
                    grantsSponsors = summary.GrantsSponsors,
                    profit = summary.Profit,
                    profitMargin = summary.ProfitMargin,
                    totalInvoices = summary.TotalInvoices,
                    paidInvoices = summary.PaidInvoices,
                    unpaidInvoices = summary.UnpaidInvoices
				});
			}
			catch (Exception ex)
			{
				Console.WriteLine($"Error generating summary report: {ex.Message}");
				if (ex.InnerException != null)
					Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
				return Results.Problem($"{ex.Message}", statusCode: 500);
			}
		})
		.WithName("GetReportSummary")
		.WithTags("Reports");

		app.MapGet("/reports/revenue", async (string? startDate, string? endDate, ReportService reportService) =>
		{
			try
			{
				DateTime start, end;
				if (string.IsNullOrEmpty(startDate) || !DateTime.TryParse(startDate, out start))
				{
					start = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
				}
				if (string.IsNullOrEmpty(endDate) || !DateTime.TryParse(endDate, out end))
				{
					end = DateTime.UtcNow;
				}
				end = end.Date.AddDays(1).AddTicks(-1);

				var revenue = await reportService.GetRevenueByDateAsync(start, end);

				return Results.Ok(revenue.Select(r => new { date = r.Date, amount = r.Amount }));
			}
			catch (Exception ex)
			{
				Console.WriteLine($"Stack trace: {ex.StackTrace}");
				if (ex.InnerException != null)
					Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
				return Results.Problem($"{ex.Message}", statusCode: 500);
			}
		})
		.WithName("GetRevenueReport")
		.WithTags("Reports");

		app.MapGet("/reports/expenses", async (string? startDate, string? endDate, ReportService reportService) =>
		{
			try
			{
				DateTime start, end;
				if (string.IsNullOrEmpty(startDate) || !DateTime.TryParse(startDate, out start))
				{
					start = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
				}
				if (string.IsNullOrEmpty(endDate) || !DateTime.TryParse(endDate, out end))
				{
					end = DateTime.UtcNow;
				}
				end = end.Date.AddDays(1).AddTicks(-1);

				var summary = await reportService.GetFinancialSummaryAsync(start, end);

				// Get expenses by category except Product Purchase, Grant, Sponsor
				var expenses = await reportService.GetExpensesByCategoryAsync(start, end);

				var expenseList = expenses.Select(e => new { category = e.Category, amount = e.Amount }).ToList();

				// Add product expenses
				if (summary.ProductPurchaseExpenses > 0)
				{
					expenseList.Add(new { category = "Product Costs", amount = summary.ProductPurchaseExpenses });
				}

				// Add wages
				if (summary.Wages > 0)
				{
					expenseList.Add(new { category = "Wages", amount = summary.Wages });
				}

				// Add bonuses
				if (summary.Bonuses > 0)
				{
					expenseList.Add(new { category = "Bonuses", amount = summary.Bonuses });
				}

				return Results.Ok(expenseList.OrderByDescending(e => e.amount));
			}
			catch (Exception ex)
			{
				Console.WriteLine($"Stack trace: {ex.StackTrace}");
				if (ex.InnerException != null)
					Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
				return Results.Problem($"{ex.Message}", statusCode: 500);
			}
		})
		.WithName("GetExpensesReport")
		.WithTags("Reports");

		app.MapGet("/reports/profit-loss", async (string? startDate, string? endDate, ReportService reportService) =>
		{
			try
			{
				DateTime start, end;
				if (string.IsNullOrEmpty(startDate) || !DateTime.TryParse(startDate, out start))
				{
					start = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
				}
				if (string.IsNullOrEmpty(endDate) || !DateTime.TryParse(endDate, out end))
				{
					end = DateTime.UtcNow;
				}
				end = end.Date.AddDays(1).AddTicks(-1);

				var summary = await reportService.GetFinancialSummaryAsync(start, end);

				return Results.Ok(new
				{
					revenue = summary.Revenue,
					totalRevenue = summary.TotalRevenue,
					costOfGoodsSold = summary.CostOfGoodsSold,
					cogs = summary.CostOfGoodsSold,
					productExpenses = summary.ProductPurchaseExpenses,
					remainingProductExpenses = summary.RemainingProductExpenses,
					operatingExpenses = summary.OperatingExpenses,
					manualExpenses = summary.ManualExpenses,
					wages = summary.Wages,
					bonuses = summary.Bonuses,
					totalExpenses = summary.TotalExpenses,
					grantsSponsors = summary.GrantsSponsors,
					profit = summary.Profit,
					profitMargin = summary.ProfitMargin,
					totalInvoices = summary.TotalInvoices,
                    paidInvoices = summary.PaidInvoices,
                    unpaidInvoices = summary.UnpaidInvoices
				});
			}
			catch (Exception ex)
			{
				Console.WriteLine($"Stack trace: {ex.StackTrace}");
				if (ex.InnerException != null)
					Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
				return Results.Problem($"404 profit-loss report: {ex.Message}", statusCode: 500);
			}
		})
		.WithName("GetProfitLossReport")
		.WithTags("Reports");
	}
}