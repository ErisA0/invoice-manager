using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using InvoiceProject.Data;
using InvoiceProject.Models;
using InvoiceProject.Services;
using InvoiceProject.Endpoints;
using System.Text.Json;
using System.Diagnostics;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    options.SerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:5174")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<ReportService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    try
    {
        Console.WriteLine("Checking database connection...");
        Console.WriteLine($"Connection: {builder.Configuration.GetConnectionString("DefaultConnection")}");
        
        var canConnect = await db.Database.CanConnectAsync();
        if (canConnect)
            Console.WriteLine("Database connection successful!");
        else
            Console.WriteLine("Database does not exist or is not reachable yet. Attempting to create schema...");

        {
            try
            {
                var migrations = db.Database.GetMigrations();
                if (migrations.Any())
                {
                    Console.WriteLine("Applying database migrations...");
                    await db.Database.MigrateAsync();
                    Console.WriteLine("Database migrations applied successfully!");
                }
                else
                {
                    Console.WriteLine("No migrations found. Creating database schema from the current model...");
                    await db.Database.EnsureCreatedAsync();
                    Console.WriteLine("Database schema created successfully!");
                }
            }
            catch (Exception migrateEx)
            {
                if (migrateEx.Message.Contains("already an object named"))
                {
                    Console.WriteLine("Migration warning: Some tables may already exist. Please verify the database schema.");
                }
                else
                {
                    Console.WriteLine($"Migration error: {migrateEx.Message}");
                }
            }

            try
            {
                var pendingMigrations = await db.Database.GetPendingMigrationsAsync();
                if (pendingMigrations.Any())
                {
                    Console.WriteLine($"Please run 'dotnet ef database update' to apply migrations.");
                }
            }
            catch (Exception schemaEx)
            {
                Console.WriteLine($"Could not check migrations: {schemaEx.Message}");
            }
            
            try
            {
                var settings = await db.Settings.FirstOrDefaultAsync();
                if (settings == null)
                {
                    settings = new Settings
                    {
                        CompanyName = "Your Company Name",
                        CompanyLogoUrl = string.Empty,
                        ManagerName = string.Empty,
                        CompanyAddress = string.Empty,
                        CompanyPhone = string.Empty,
                        CompanyEmail = string.Empty,
                        TaxId = string.Empty,
                        DefaultNotes = string.Empty,
                        DefaultPaymentTerms = 30,
                        DefaultTaxRate = 0,
                        // PrimaryColor = "#2563eb",
                        // SecondaryColor = "#7c3aed",
                        // AccentColor = "#10b981",
                        // NavbarColor = "#ffffff",
                        // SidebarColor = "#f9fafb",
                        // ButtonColor = "#2563eb",
                        // ThemeMode = "light",
                        UpdatedAt = DateTime.UtcNow
                    };
                    db.Settings.Add(settings);
                    await db.SaveChangesAsync();
                    Console.WriteLine("✅ Default settings created!");
                }
                else
                {
                    Console.WriteLine("✅ Settings verified!");
                }
            }
            catch (Exception settingsEx)
            {
                Console.WriteLine($"⚠️ Settings check: {settingsEx.Message}");
            }
            
            try
            {
                if (!await db.Users.AnyAsync())
                {
                    var adminUser = new User
                    {
                        Username = "admin",
                        Email = "admin@flori.com",
                        PasswordHash = "admin123", 
                        Role = "Admin",
                        FullName = "Administrator",
                        Company = User.ExtractCompanyFromEmail("admin@flori.com"), // "flori"
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow,
                        LastLoginAt = DateTime.UtcNow
                    };
                    
                    var staffUser = new User
                    {
                        Username = "staff",
                        Email = "staff@flori.com",
                        PasswordHash = "staff123", 
                        Role = "Staff",
                        FullName = "Staff User",
                        Company = User.ExtractCompanyFromEmail("staff@flori.com"), // "flori"
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow,
                        LastLoginAt = DateTime.UtcNow
                    };
                    
                    db.Users.Add(adminUser);
                    db.Users.Add(staffUser);
                    await db.SaveChangesAsync();
                    Console.WriteLine("✅ Default users created! (admin@flori.com/admin123, staff@flori.com/staff123)");
                }
            }
            catch (Exception userEx)
            {
                Console.WriteLine($"⚠️ User seeding: {userEx.Message}");
            }
            
            // Verify tables exist
            try
            {
                var customerCount = await db.Customers.CountAsync();
                var invoiceCount = await db.Invoices.CountAsync();
                var settingsCount = await db.Settings.CountAsync();
                var staffProfilesCount = await db.StaffProfiles.CountAsync();
                Console.WriteLine($"Tables Exist...");
            }
            catch (Exception tableEx)
            {
                Console.WriteLine($"Warning: Could not query tables.");

            }
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Database setup error: {ex.Message}");
        if (ex.InnerException != null)
        {
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        }
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
    }
}
 // COMITTT --------------------------------------------------------------------------------------------------
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Only redirect to HTTPS in production
if (!app.Environment.IsDevelopment())
{
app.UseHttpsRedirection();
}
app.UseStaticFiles(); 
app.UseCors("AllowReactApp");

var sessions = new Dictionary<string, User>();

User? GetCurrentUser(HttpContext context)
{
    var sessionId = context.Request.Headers["X-Session-Id"].FirstOrDefault();
    if (string.IsNullOrEmpty(sessionId) || !sessions.ContainsKey(sessionId))
        return null;
    return sessions[sessionId];
}

// Helper function to require admin role
bool RequireAdmin(HttpContext context, out User? user)
{
    user = GetCurrentUser(context);
    return user != null && user.Role == "Admin" && user.IsActive;
}

// Helper function to require any authenticated user
bool RequireAuth(HttpContext context, out User? user)
{
    user = GetCurrentUser(context);
    return user != null && user.IsActive;
}

// ========== AUTHENTICATION ENDPOINTS ==========
app.MapPost("/auth/login", async (LoginRequest request, AppDbContext db, HttpContext context) =>
{
    try
    {
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
            return Results.BadRequest("Username and password are required");
        
        var user = await db.Users
            .FirstOrDefaultAsync(u => u.Username == request.Username && u.IsActive);
        
        if (user == null || user.PasswordHash != request.Password) // Simple check - in production, use proper hashing
            return Results.Unauthorized();
        
        // Create session
        var sessionId = Guid.NewGuid().ToString();
        sessions[sessionId] = user;
        
        // Update last login and ensure company is set
        user.LastLoginAt = DateTime.UtcNow;
        if (string.IsNullOrEmpty(user.Company))
        {
            user.Company = User.ExtractCompanyFromEmail(user.Email);
        }
        await db.SaveChangesAsync();
        
        // Return user info (without password)
        return Results.Ok(new
        {
            sessionId,
            user = new
            {
                id = user.Id,
                username = user.Username,
                email = user.Email,
                role = user.Role,
                fullName = user.FullName,
                company = user.Company
            }
        });
    }
    catch (Exception ex)
    {
        var detail = ex.InnerException == null
            ? ex.Message
            : $"{ex.Message} Inner exception: {ex.InnerException.Message}";
        return Results.Problem($"Login failed: {detail}", statusCode: 500);
    }
})
.WithName("Login")
.WithTags("Auth")
.Accepts<LoginRequest>("application/json");

app.MapPost("/auth/logout", (HttpContext context) =>
{
    try
    {
        var sessionId = context.Request.Headers["X-Session-Id"].FirstOrDefault();
        if (!string.IsNullOrEmpty(sessionId) && sessions.ContainsKey(sessionId))
        {
            sessions.Remove(sessionId);
        }
        return Results.Ok(new { message = "Logged out successfully" });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Logout failed: {ex.Message}", statusCode: 500);
    }
})
.WithName("Logout")
.WithTags("Auth");

app.MapGet("/auth/me", (HttpContext context) =>
{
    try
    {
        var user = GetCurrentUser(context);
        if (user == null)
            return Results.Unauthorized();
        
        return Results.Ok(new
        {
            id = user.Id,
            username = user.Username,
            email = user.Email,
            role = user.Role,
            fullName = user.FullName,
            company = user.Company
        });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Failed to get user: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetCurrentUser")
.WithTags("Auth");

// ========== CUSTOMERS ENDPOINTS ==========
app.MapGet("/customers", async (AppDbContext db) =>
{
    var customers = await db.Customers
        .OrderByDescending(c => c.CreatedAt)
        .ToListAsync();
    return Results.Ok(customers);
})
.WithName("GetCustomers")
.WithTags("Customers")
.Produces<List<Customer>>();

app.MapGet("/customers/{id}", async (int id, AppDbContext db) =>
{
    var customer = await db.Customers.FindAsync(id);
    if (customer == null)
        return Results.NotFound();
    return Results.Ok(customer);
})
.WithName("GetCustomer")
.WithTags("Customers")
.Produces<Customer>();

app.MapPost("/customers", async (Customer customer, AppDbContext db) =>
{
    try
    {
        // Basic validation
        if (string.IsNullOrWhiteSpace(customer.Name))
            return Results.BadRequest("Customer name is required");
        
        if (string.IsNullOrWhiteSpace(customer.Email))
            return Results.BadRequest("Customer email is required");
        
        customer.CreatedAt = DateTime.UtcNow;
        db.Customers.Add(customer);
        await db.SaveChangesAsync();
        return Results.Created($"/customers/{customer.Id}", customer);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error creating customer: {ex.Message}", statusCode: 500);
    }
})
.WithName("CreateCustomer")
.WithTags("Customers")
.Accepts<Customer>("application/json")
.Produces<Customer>(201);

app.MapPut("/customers/{id}", async (int id, Customer updatedCustomer, AppDbContext db) =>
{
    try
    {
        var customer = await db.Customers.FindAsync(id);
        if (customer == null)
            return Results.NotFound();

        customer.Name = updatedCustomer.Name;
        customer.Email = updatedCustomer.Email;
        customer.Phone = updatedCustomer.Phone;
        customer.Address = updatedCustomer.Address;
        customer.City = updatedCustomer.City;
        customer.State = updatedCustomer.State;
        customer.ZipCode = updatedCustomer.ZipCode;

        await db.SaveChangesAsync();
        return Results.Ok(customer);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error updating customer: {ex.Message}", statusCode: 500);
    }
})
.WithName("UpdateCustomer")
.WithTags("Customers")
.Produces<Customer>();

app.MapDelete("/customers/{id}", async (int id, AppDbContext db) =>
{
    try
    {
        var customer = await db.Customers.FindAsync(id);
        if (customer == null)
            return Results.NotFound();

        db.Customers.Remove(customer);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error deleting customer: {ex.Message}", statusCode: 500);
    }
})
.WithName("DeleteCustomer")
.WithTags("Customers");

// ========== INVOICES ENDPOINTS ==========
app.MapGet("/invoices", async (AppDbContext db) =>
{
    try
    {
        var invoices = await db.Invoices
            .Include(i => i.Customer)
            .Include(i => i.CreatedBy)
            .Include(i => i.Items)
            .OrderByDescending(i => i.InvoiceDate)
            .ToListAsync();
        return Results.Ok(invoices);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error loading invoices: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetInvoices")
.WithTags("Invoices")
.Produces<List<Invoice>>();

app.MapGet("/invoices/{id}", async (int id, AppDbContext db) =>
{
    try
    {
        var invoice = await db.Invoices
            .Include(i => i.Customer)
            .Include(i => i.CreatedBy)
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == id);
        
        if (invoice == null)
            return Results.NotFound();
        
        return Results.Ok(invoice);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error loading invoice: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetInvoice")
.WithTags("Invoices")
.Produces<Invoice>();

app.MapPost("/invoices", async (Invoice invoice, AppDbContext db, HttpContext context) =>
{
    try
    {
        var currentUser = GetCurrentUser(context);
        
        if (invoice.CustomerId <= 0)
            return Results.BadRequest("Customer is required");
        
        if (invoice.Items == null || invoice.Items.Count == 0)
            return Results.BadRequest("At least one invoice item is required");
        
        var customer = await db.Customers.FindAsync(invoice.CustomerId);
        if (customer == null)
            return Results.BadRequest("Customer not found");
        
        foreach (var item in invoice.Items)
        {
            if (string.IsNullOrWhiteSpace(item.Description))
                return Results.BadRequest("Item description is required");
            if (item.Quantity <= 0)
                return Results.BadRequest("Item quantity must be greater than 0");
            if (item.UnitPrice < 0)
                return Results.BadRequest("Item unit price cannot be negative");
        }
        
        if (string.IsNullOrEmpty(invoice.Type))
        {
            invoice.Type = "Invoice";
        }
        if (invoice.DiscountAmount == 0 && invoice.DiscountPercent == 0)
        {
            invoice.DiscountAmount = 0;
            invoice.DiscountPercent = 0;
        }
        
        foreach (var item in invoice.Items)
        {
            var itemSubtotal = item.Quantity * item.UnitPrice;
            var itemDiscount = 0m;
            
            if (item.DiscountPercent > 0)
            {
                itemDiscount = itemSubtotal * (item.DiscountPercent / 100);
            }
            else if (item.DiscountAmount > 0)
            {
                itemDiscount = item.DiscountAmount;
            }
            
            item.Total = itemSubtotal - itemDiscount;
        }
        
        invoice.SubTotal = invoice.Items.Sum(item => item.Total);
        
        var invoiceDiscount = 0m;
        if (invoice.DiscountPercent > 0)
        {
            invoiceDiscount = invoice.SubTotal * (invoice.DiscountPercent / 100);
        }
        else if (invoice.DiscountAmount > 0)
        {
            invoiceDiscount = invoice.DiscountAmount;
        }
        
        var subtotalAfterDiscount = invoice.SubTotal - invoiceDiscount;
        
        invoice.TaxAmount = subtotalAfterDiscount * (invoice.TaxRate / 100);
        invoice.Total = subtotalAfterDiscount + invoice.TaxAmount;
        invoice.CreatedAt = DateTime.UtcNow;
        
        if (currentUser != null)
        {
            invoice.CreatedByUserId = currentUser.Id;
        }

        if (string.IsNullOrEmpty(invoice.InvoiceNumber))
        {
            var prefix = invoice.Type == "Quote" ? "QUO" : "INV";
            var count = await db.Invoices.CountAsync();
            invoice.InvoiceNumber = $"{prefix}-{(count + 1):D6}";
        }

        db.Invoices.Add(invoice);
        await db.SaveChangesAsync();
        
        if (invoice.Type != "Quote" && invoice.Status != "Draft")
        {
            foreach (var item in invoice.Items)
            {
                if (item.ProductId.HasValue)
                {
                    var product = await db.Products.FindAsync(item.ProductId.Value);
                    if (product != null)
                    {
                        product.Quantity = Math.Max(0, product.Quantity - item.Quantity);
                        product.UpdatedAt = DateTime.UtcNow;
                        // No expense entry created for sales - purchases are tracked separately
                    }
                }
            }
            await db.SaveChangesAsync();
        }

        // Reload with related data
        var createdInvoice = await db.Invoices
            .Include(i => i.Customer)
            .Include(i => i.CreatedBy)
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == invoice.Id);

        return Results.Created($"/invoices/{invoice.Id}", createdInvoice);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error creating invoice: {ex.Message}", statusCode: 500);
    }
})
.WithName("CreateInvoice")
.WithTags("Invoices")
.Accepts<Invoice>("application/json")
.Produces<Invoice>(201);

// Calculate invoice totals without saving (for preview)
app.MapPost("/invoices/calculate", async (Invoice invoice, AppDbContext db) =>
{
    try
    {
        if (invoice.Items == null || invoice.Items.Count == 0)
        {
            return Results.BadRequest("At least one invoice item is required");
        }

        foreach (var item in invoice.Items)
        {
            if (item.Quantity <= 0)
                return Results.BadRequest("Item quantity must be greater than 0");
            if (item.UnitPrice < 0)
                return Results.BadRequest("Item unit price cannot be negative");
        }

        var calculatedItems = new List<object>();
        foreach (var item in invoice.Items)
        {
            var itemSubtotal = item.Quantity * item.UnitPrice;
            var itemDiscount = 0m;
            
            if (item.DiscountPercent > 0)
            {
                itemDiscount = itemSubtotal * (item.DiscountPercent / 100);
                if (itemDiscount > itemSubtotal)
                    itemDiscount = itemSubtotal;
            }
            else if (item.DiscountAmount > 0)
            {
                itemDiscount = item.DiscountAmount;
                if (itemDiscount > itemSubtotal)
                    itemDiscount = itemSubtotal;
            }
            
            var itemTotal = Math.Max(0m, itemSubtotal - itemDiscount); 
            calculatedItems.Add(new
            {
                item.Id,
                item.ProductId,
                item.Description,
                item.Quantity,
                item.UnitPrice,
                item.DiscountAmount,
                item.DiscountPercent,
                Total = itemTotal
            });
        }
        
        var subTotal = calculatedItems.Sum(item => (decimal)((dynamic)item).Total);
        
        var invoiceDiscount = 0m;
        if (invoice.DiscountPercent > 0)
        {
            invoiceDiscount = subTotal * (invoice.DiscountPercent / 100);
            if (invoiceDiscount > subTotal)
                invoiceDiscount = subTotal;
        }
        else if (invoice.DiscountAmount > 0)
        {
            invoiceDiscount = invoice.DiscountAmount;
            if (invoiceDiscount > subTotal)
                invoiceDiscount = subTotal;
        }
        
        var subtotalAfterDiscount = Math.Max(0m, subTotal - invoiceDiscount); // Ensure non-negative
        
        // Calculate tax on discounted amount (tax rate should be non-negative)
        var taxRate = Math.Max(0m, invoice.TaxRate);
        var taxAmount = subtotalAfterDiscount * (taxRate / 100);
        var total = subtotalAfterDiscount + taxAmount;
        
        return Results.Ok(new
        {
            items = calculatedItems,
            subTotal,
            discountAmount = invoiceDiscount,
            subtotalAfterDiscount,
            taxRate = invoice.TaxRate,
            taxAmount,
            total
        });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error calculating invoice totals: {ex.Message}", statusCode: 500);
    }
})
.WithName("CalculateInvoice")
.WithTags("Invoices")
.Accepts<Invoice>("application/json")
.Produces(200);

app.MapPut("/invoices/{id}", async (int id, Invoice updatedInvoice, AppDbContext db) =>
{
    try
    {
        var invoice = await db.Invoices
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == id);
        
        if (invoice == null)
            return Results.NotFound();

        // Update invoice properties
        invoice.InvoiceNumber = updatedInvoice.InvoiceNumber;
        invoice.CustomerId = updatedInvoice.CustomerId;
        invoice.InvoiceDate = updatedInvoice.InvoiceDate;
        invoice.DueDate = updatedInvoice.DueDate;
        invoice.TaxRate = updatedInvoice.TaxRate;
        invoice.Status = updatedInvoice.Status;
        invoice.Notes = updatedInvoice.Notes;
        invoice.DiscountAmount = updatedInvoice.DiscountAmount;
        invoice.DiscountPercent = updatedInvoice.DiscountPercent;
        if (!string.IsNullOrEmpty(updatedInvoice.Type))
        {
            invoice.Type = updatedInvoice.Type;
        }

    // Store old items and status for inventory management
    var oldItems = invoice.Items.ToList();
    var oldStatus = invoice.Status;
    var oldType = invoice.Type;
    
    // Remove existing items
    db.InvoiceItems.RemoveRange(invoice.Items);

    // Add new items with discount calculation (single pass)
    foreach (var item in updatedInvoice.Items)
    {
        item.InvoiceId = invoice.Id;
        
        // Calculate item total with discounts
        var itemSubtotal = item.Quantity * item.UnitPrice;
        var itemDiscount = 0m;
        
        if (item.DiscountPercent > 0)
        {
            itemDiscount = itemSubtotal * (item.DiscountPercent / 100);
        }
        else if (item.DiscountAmount > 0)
        {
            itemDiscount = item.DiscountAmount;
        }
        
        item.Total = itemSubtotal - itemDiscount;
        db.InvoiceItems.Add(item);
    }
    
    // Calculate invoice totals
    invoice.SubTotal = updatedInvoice.Items.Sum(item => item.Total);
    
    // Apply invoice-level discount
    invoice.DiscountAmount = updatedInvoice.DiscountAmount;
    invoice.DiscountPercent = updatedInvoice.DiscountPercent;
    
    var invoiceDiscount = 0m;
    if (invoice.DiscountPercent > 0)
    {
        invoiceDiscount = invoice.SubTotal * (invoice.DiscountPercent / 100);
    }
    else if (invoice.DiscountAmount > 0)
    {
        invoiceDiscount = invoice.DiscountAmount;
    }
    
    var subtotalAfterDiscount = invoice.SubTotal - invoiceDiscount;
    
    // Calculate tax on discounted amount
    invoice.TaxAmount = subtotalAfterDiscount * (invoice.TaxRate / 100);
    invoice.Total = subtotalAfterDiscount + invoice.TaxAmount;
    
    await db.SaveChangesAsync();
    
    if ((oldStatus == "Draft" || oldType == "Quote") && 
        (invoice.Status != "Draft" && invoice.Type != "Quote"))
    {
        // Decrement quantities for new items
        foreach (var item in updatedInvoice.Items)
        {
            if (item.ProductId.HasValue)
            {
                var product = await db.Products.FindAsync(item.ProductId.Value);
                if (product != null)
                {
                    product.Quantity = Math.Max(0, product.Quantity - item.Quantity);
                    product.UpdatedAt = DateTime.UtcNow;
                    // No expense entry created for sales - purchases are tracked separately
                }
            }
        }
        await db.SaveChangesAsync();
    }
    else if (oldStatus != "Draft" && oldType != "Quote" && 
             (invoice.Status == "Draft" || invoice.Type == "Quote"))
    {
        // Restore quantities from old items
        foreach (var oldItem in oldItems)
        {
            if (oldItem.ProductId.HasValue)
            {
                var product = await db.Products.FindAsync(oldItem.ProductId.Value);
                if (product != null)
                {
                    product.Quantity += oldItem.Quantity;
                    product.UpdatedAt = DateTime.UtcNow;
                    // No expense entry needed - sales don't create expenses
                }
            }
        }
        await db.SaveChangesAsync();
    }
    // If invoice was already finalized and items changed, adjust inventory
    else if (invoice.Status != "Draft" && invoice.Type != "Quote")
    {
        // Restore old quantities
        foreach (var oldItem in oldItems)
        {
            if (oldItem.ProductId.HasValue)
            {
                var product = await db.Products.FindAsync(oldItem.ProductId.Value);
                if (product != null)
                {
                    product.Quantity += oldItem.Quantity;
                    product.UpdatedAt = DateTime.UtcNow;
                }
            }
        }
        // Decrement new quantities
        foreach (var item in updatedInvoice.Items)
        {
            if (item.ProductId.HasValue)
            {
                var product = await db.Products.FindAsync(item.ProductId.Value);
                if (product != null)
                {
                    product.Quantity = Math.Max(0, product.Quantity - item.Quantity);
                    product.UpdatedAt = DateTime.UtcNow;
                }
            }
        }
        await db.SaveChangesAsync();
    }

        // Reload with related data
        var savedInvoice = await db.Invoices
            .Include(i => i.Customer)
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == invoice.Id);

        return Results.Ok(savedInvoice);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error updating invoice: {ex.Message}", statusCode: 500);
    }
})
.WithName("UpdateInvoice")
.WithTags("Invoices")
.Produces<Invoice>();

app.MapDelete("/invoices/{id}", async (int id, AppDbContext db) =>
{
    try
    {
        var invoice = await db.Invoices.FindAsync(id);
        if (invoice == null)
            return Results.NotFound();

        db.Invoices.Remove(invoice);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error deleting invoice: {ex.Message}", statusCode: 500);
    }
})
.WithName("DeleteInvoice")
.WithTags("Invoices");

// ========== SETTINGS ENDPOINTS ==========
app.MapGet("/settings", async (AppDbContext db, HttpContext context) =>
{
    try
    {
        // Require authentication
        if (!RequireAuth(context, out var user))
        {
            return Results.Unauthorized();
        }
        
        var settings = await db.Settings.FirstOrDefaultAsync();
        if (settings == null)
        {
            settings = new Settings
            {
                CompanyName = "Your Company Name",
                CompanyLogoUrl = string.Empty,
                ManagerName = string.Empty,
                CompanyAddress = string.Empty,
                CompanyPhone = string.Empty,
                CompanyEmail = string.Empty,
                TaxId = string.Empty,
                DefaultNotes = string.Empty,
                DefaultPaymentTerms = 30,
                DefaultTaxRate = 0,
                // PrimaryColor = "#2563eb",
                // SecondaryColor = "#7c3aed",
                // AccentColor = "#10b981",
                // NavbarColor = "#ffffff",
                // SidebarColor = "#f9fafb",
                // ButtonColor = "#2563eb",
                // ThemeMode = "light",
                UpdatedAt = DateTime.UtcNow
            };
            db.Settings.Add(settings);
            await db.SaveChangesAsync();
        }
        return Results.Ok(settings);
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error loading settings: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetSettings")
.WithTags("Settings")
.Produces<Settings>();

app.MapPut("/settings", async (Settings updatedSettings, AppDbContext db, HttpContext context) =>
{
    try
    {
        // Check if user is admin
        if (!RequireAdmin(context, out var user))
        {
            return Results.Forbid();
        }
        
        var settings = await db.Settings.FirstOrDefaultAsync();
        if (settings == null)
        {
            settings = new Settings
            {
                CompanyName = updatedSettings.CompanyName ?? "Your Company Name",
                CompanyLogoUrl = updatedSettings.CompanyLogoUrl ?? string.Empty,
                ManagerName = updatedSettings.ManagerName ?? string.Empty,
                CompanyAddress = updatedSettings.CompanyAddress ?? string.Empty,
                CompanyPhone = updatedSettings.CompanyPhone ?? string.Empty,
                CompanyEmail = updatedSettings.CompanyEmail ?? string.Empty,
                TaxId = updatedSettings.TaxId ?? string.Empty,
                DefaultNotes = updatedSettings.DefaultNotes ?? string.Empty,
                DefaultPaymentTerms = updatedSettings.DefaultPaymentTerms,
                DefaultTaxRate = updatedSettings.DefaultTaxRate,
                // PrimaryColor = updatedSettings.PrimaryColor ?? "#2563eb",
                // SecondaryColor = updatedSettings.SecondaryColor ?? "#7c3aed",
                // AccentColor = updatedSettings.AccentColor ?? "#10b981",
                // NavbarColor = updatedSettings.NavbarColor ?? "#ffffff",
                // SidebarColor = updatedSettings.SidebarColor ?? "#f9fafb",
                // ButtonColor = updatedSettings.ButtonColor ?? "#2563eb",
                // ThemeMode = updatedSettings.ThemeMode ?? "light",
                // UpdatedAt = DateTime.UtcNow
            };
            db.Settings.Add(settings);
        }
        else
        {
            if (!string.IsNullOrEmpty(updatedSettings.CompanyName))
                settings.CompanyName = updatedSettings.CompanyName;
            settings.CompanyLogoUrl = updatedSettings.CompanyLogoUrl ?? string.Empty;
            settings.ManagerName = updatedSettings.ManagerName ?? string.Empty;
            settings.CompanyAddress = updatedSettings.CompanyAddress ?? string.Empty;
            settings.CompanyPhone = updatedSettings.CompanyPhone ?? string.Empty;
            settings.CompanyEmail = updatedSettings.CompanyEmail ?? string.Empty;
            settings.TaxId = updatedSettings.TaxId ?? string.Empty;
            settings.DefaultNotes = updatedSettings.DefaultNotes ?? string.Empty;
            settings.DefaultPaymentTerms = updatedSettings.DefaultPaymentTerms;
            settings.DefaultTaxRate = updatedSettings.DefaultTaxRate;
            
            // if (!string.IsNullOrEmpty(updatedSettings.PrimaryColor))
            //     settings.PrimaryColor = updatedSettings.PrimaryColor;
            // if (!string.IsNullOrEmpty(updatedSettings.SecondaryColor))
            //     settings.SecondaryColor = updatedSettings.SecondaryColor;
            // if (!string.IsNullOrEmpty(updatedSettings.AccentColor))
            //     settings.AccentColor = updatedSettings.AccentColor;
            // if (!string.IsNullOrEmpty(updatedSettings.NavbarColor))
            //     settings.NavbarColor = updatedSettings.NavbarColor;
            // if (!string.IsNullOrEmpty(updatedSettings.SidebarColor))
            //     settings.SidebarColor = updatedSettings.SidebarColor;
            // if (!string.IsNullOrEmpty(updatedSettings.ButtonColor))
            //     settings.ButtonColor = updatedSettings.ButtonColor;
            // if (!string.IsNullOrEmpty(updatedSettings.ThemeMode))
            //     settings.ThemeMode = updatedSettings.ThemeMode;
            
            settings.UpdatedAt = DateTime.UtcNow;
        }
        
        await db.SaveChangesAsync();
        
        // Reload to get all fields
        var savedSettings = await db.Settings.FirstOrDefaultAsync();
        return Results.Ok(savedSettings);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error updating settings: {ex.Message}", statusCode: 500);
    }
})
.WithName("UpdateSettings")
.WithTags("Settings")
.Produces<Settings>();

// ========== FILE UPLOAD ENDPOINTS ==========
app.MapPost("/upload/logo", async (HttpRequest request, AppDbContext db, HttpContext context) =>
{
    try
    {
        // Check if user is admin
        if (!RequireAdmin(context, out var user))
        {
            return Results.Forbid();
        }
        
        if (!request.HasFormContentType)
            return Results.BadRequest("Expected form data");
        
        var form = await request.ReadFormAsync();
        var file = form.Files["file"];
        
        if (file == null || file.Length == 0)
            return Results.BadRequest("No file uploaded");
        
        var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".gif", ".svg", ".webp" };
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowedExtensions.Contains(extension))
            return Results.BadRequest("Invalid file type. Allowed: jpg, jpeg, png, gif, svg, webp");
        
        if (file.Length > 5 * 1024 * 1024)
            return Results.BadRequest("File size exceeds 5MB limit");
        
        // Create uploads directory if it doesn't exist
        var uploadsDir = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "logos");
        if (!Directory.Exists(uploadsDir))
            Directory.CreateDirectory(uploadsDir);
        
        // Generate unique filename
        var fileName = $"{Guid.NewGuid()}{extension}";
        var filePath = Path.Combine(uploadsDir, fileName);
        
        // Save file
        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }
        
        // Return relative URL
        var logoUrl = $"/uploads/logos/{fileName}";
        
        return Results.Ok(new { url = logoUrl });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error uploading logo: {ex.Message}", statusCode: 500);
    }
})
.WithName("UploadLogo")
.WithTags("Upload");

// ========== USER MANAGEMENT ENDPOINTS (Admin only, company-only) ==========
app.MapGet("/users", async (AppDbContext db, HttpContext context) =>
{
    try
    {
        // Check if user is admin
        if (!RequireAdmin(context, out var adminUser))
        {
            return Results.Forbid();
        }
        
        // Only return users from the same company as the admin
        if (adminUser == null)
            return Results.Unauthorized();
            
        var adminCompany = adminUser.Company;
        if (string.IsNullOrEmpty(adminCompany))
        {
            adminCompany = User.ExtractCompanyFromEmail(adminUser.Email);
        }
        
        var companyUsers = await db.Users
            .Where(u => u.Company == adminCompany && u.IsActive)
            .Select(u => new
            {
                id = u.Id,
                username = u.Username,
                email = u.Email,
                role = u.Role,
                fullName = u.FullName,
                company = u.Company,
                isActive = u.IsActive,
                createdAt = u.CreatedAt,
                lastLoginAt = u.LastLoginAt
            })
            .ToListAsync();
        
        return Results.Ok(companyUsers);
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error loading users: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetUsers")
.WithTags("Users")
.Produces<List<object>>();

app.MapGet("/users/{id}", async (int id, AppDbContext db, HttpContext context) =>
{
    try
    {
        // Check if user is admin
        if (!RequireAdmin(context, out var adminUser))
        {
            return Results.Forbid();
        }
        
        if (adminUser == null)
            return Results.Unauthorized();
            
        var adminCompany = adminUser.Company;
        if (string.IsNullOrEmpty(adminCompany))
        {
            adminCompany = User.ExtractCompanyFromEmail(adminUser.Email);
        }
        
        var user = await db.Users
            .FirstOrDefaultAsync(u => u.Id == id && u.Company == adminCompany);
        
        if (user == null)
            return Results.NotFound("User not found or not in your company");
        
        return Results.Ok(new
        {
            id = user.Id,
            username = user.Username,
            email = user.Email,
            role = user.Role,
            fullName = user.FullName,
            company = user.Company,
            isActive = user.IsActive,
            createdAt = user.CreatedAt,
            lastLoginAt = user.LastLoginAt
        });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error loading user: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetUser")
.WithTags("Users")
.Produces<object>();

app.MapPost("/users", async (CreateUserRequest request, AppDbContext db, HttpContext context) =>
{
    try
    {
        // Check if user is admin
        if (!RequireAdmin(context, out var adminUser))
        {
            return Results.Forbid();
        }
        
        // Validate input
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
            return Results.BadRequest("Username, email, and password are required");
        
        // Extract company from email
        var company = User.ExtractCompanyFromEmail(request.Email);
        
        // Ensure user belongs to admin's company
        if (adminUser == null)
            return Results.Unauthorized();
            
        var adminCompany = adminUser.Company;
        if (string.IsNullOrEmpty(adminCompany))
        {
            adminCompany = User.ExtractCompanyFromEmail(adminUser.Email);
        }
        
        if (company != adminCompany)
        {
            return Results.BadRequest($"User email must belong to {adminCompany} company");
        }
        
        // Check if username or email already exists in this company
        var existingUser = await db.Users
            .FirstOrDefaultAsync(u => (u.Username == request.Username || u.Email == request.Email) && u.Company == adminCompany);
        
        if (existingUser != null)
            return Results.BadRequest("Username or email already exists");
        
        var newUser = new User
        {
            Username = request.Username,
            Email = request.Email,
            PasswordHash = request.Password, // In production, hash this properly
            Role = request.Role ?? "Staff",
            FullName = request.FullName ?? string.Empty,
            Company = company,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            LastLoginAt = DateTime.UtcNow
        };
        
        db.Users.Add(newUser);
        await db.SaveChangesAsync();
        
        return Results.Created($"/users/{newUser.Id}", new
        {
            id = newUser.Id,
            username = newUser.Username,
            email = newUser.Email,
            role = newUser.Role,
            fullName = newUser.FullName,
            company = newUser.Company
        });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error creating user: {ex.Message}", statusCode: 500);
    }
})
.WithName("CreateUser")
.WithTags("Users")
.Accepts<CreateUserRequest>("application/json")
.Produces<object>(201);

app.MapPut("/users/{id}", async (int id, UpdateUserRequest request, AppDbContext db, HttpContext context) =>
{
    try
    {
        // Check if user is admin
        if (!RequireAdmin(context, out var adminUser))
        {
            return Results.Forbid();
        }
        
        if (adminUser == null)
            return Results.Unauthorized();
            
        var adminCompany = adminUser.Company;
        if (string.IsNullOrEmpty(adminCompany))
        {
            adminCompany = User.ExtractCompanyFromEmail(adminUser.Email);
        }
        
        var user = await db.Users
            .FirstOrDefaultAsync(u => u.Id == id && u.Company == adminCompany);
        
        if (user == null)
            return Results.NotFound("User not found or not in your company");
        
        // Update fields
        if (!string.IsNullOrWhiteSpace(request.Username))
            user.Username = request.Username;
        
        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            var newCompany = User.ExtractCompanyFromEmail(request.Email);
            if (newCompany != adminUser.Company)
            {
                return Results.BadRequest($"Email must belong to {adminUser.Company} company");
            }
            user.Email = request.Email;
            user.Company = newCompany;
        }
        
        if (!string.IsNullOrWhiteSpace(request.Password))
            user.PasswordHash = request.Password; // In production, hash this properly
        
        if (!string.IsNullOrWhiteSpace(request.FullName))
            user.FullName = request.FullName;
        
        if (!string.IsNullOrWhiteSpace(request.Role))
            user.Role = request.Role;
        
        if (request.IsActive.HasValue)
            user.IsActive = request.IsActive.Value;
        
        await db.SaveChangesAsync();
        
        return Results.Ok(new
        {
            id = user.Id,
            username = user.Username,
            email = user.Email,
            role = user.Role,
            fullName = user.FullName,
            company = user.Company,
            isActive = user.IsActive
        });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error updating user: {ex.Message}", statusCode: 500);
    }
})
.WithName("UpdateUser")
.WithTags("Users")
.Accepts<UpdateUserRequest>("application/json")
.Produces<object>();

app.MapDelete("/users/{id}", async (int id, AppDbContext db, HttpContext context) =>
{
    try
    {
        // Check if user is admin
        if (!RequireAdmin(context, out var adminUser))
        {
            return Results.Forbid();
        }
        
        if (adminUser == null)
            return Results.Unauthorized();
            
        var adminCompany = adminUser.Company;
        if (string.IsNullOrEmpty(adminCompany))
        {
            adminCompany = User.ExtractCompanyFromEmail(adminUser.Email);
        }
        
        var user = await db.Users
            .FirstOrDefaultAsync(u => u.Id == id && u.Company == adminCompany);
        
        if (user == null)
            return Results.NotFound("User not found or not in your company");
        
        // Don't allow deleting yourself
        if (user.Id == adminUser.Id)
            return Results.BadRequest("Cannot delete your own account");
        
        // Soft delete - set IsActive to false
        user.IsActive = false;
        await db.SaveChangesAsync();
        
        return Results.NoContent();
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error deleting user: {ex.Message}", statusCode: 500);
    }
})
.WithName("DeleteUser")
.WithTags("Users");

// ========== HEALTH CHECK ENDPOINT ==========
app.MapGet("/health", async (AppDbContext db) =>
{
    try
    {
        var canConnect = await db.Database.CanConnectAsync();
        var connectionString = db.Database.GetConnectionString();
        
        // Try to query a simple table to see if tables exist
        bool tablesExist = false;
        string tableError = "";
        try
        {
            await db.Customers.CountAsync();
            tablesExist = true;
        }
        catch (Exception ex)
        {
            tableError = ex.Message;
        }
        
        return Results.Ok(new
        {
            status = canConnect ? "healthy" : "unhealthy",
            databaseConnected = canConnect,
            tablesExist = tablesExist,
            connectionString = connectionString?.Replace("Password=.*;", "Password=***;"),
            error = tableError
        });
    }
    catch (Exception ex)
    {
        return Results.Problem(
            $"Health check failed: {ex.Message}",
            statusCode: 500
        );
    }
})
.WithName("HealthCheck")
.WithTags("Health");

// ========== DASHBOARD ENDPOINTS ==========
app.MapGet("/dashboard/stats", async (AppDbContext db) =>
{
    try
    {
        // Check if database is accessible
        if (!await db.Database.CanConnectAsync())
        {
            return Results.Problem(
                "Database connection failed. Please check your SQL Server connection.",
                statusCode: 503
            );
        }

        // Check if tables exist by trying to query them
        try
        {
            var _ = await db.Customers.CountAsync();
        }
        catch (Exception ex)
        {
            return Results.Problem(
                $"Database tables do not exist. Error: {ex.Message}. Please restart the backend to create tables automatically.",
                statusCode: 503
            );
        }

        // Use try-catch for each query in case tables don't exist
        int totalInvoices = 0;
        int totalCustomers = 0;
        decimal totalRevenue = 0;
        List<Invoice> recentInvoices = new();

        try
        {
            totalInvoices = await db.Invoices.CountAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Warning: Could not count invoices: {ex.Message}");
        }

        try
        {
            totalCustomers = await db.Customers.CountAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Warning: Could not count customers: {ex.Message}");
        }

        try
        {
            totalRevenue = await db.Invoices
                .Where(i => i.Status == "Paid")
                .SumAsync(i => (decimal?)i.Total) ?? 0;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Warning: Could not calculate revenue: {ex.Message}");
        }

        try
        {
            recentInvoices = await db.Invoices
                .Include(i => i.Customer)
                .OrderByDescending(i => i.InvoiceDate)
                .Take(5)
                .ToListAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Warning: Could not load recent invoices: {ex.Message}");
            Console.WriteLine($"Stack trace: {ex.StackTrace}");
        }

        // Map to DTO to avoid circular references
        var recentInvoicesDto = recentInvoices.Select(i => new
        {
            id = i.Id,
            invoiceNumber = i.InvoiceNumber,
            customerId = i.CustomerId,
            customer = i.Customer != null ? new
            {
                id = i.Customer.Id,
                name = i.Customer.Name,
                email = i.Customer.Email
            } : null,
            invoiceDate = i.InvoiceDate,
            dueDate = i.DueDate,
            subTotal = i.SubTotal,
            taxRate = i.TaxRate,
            taxAmount = i.TaxAmount,
            total = i.Total,
            status = i.Status,
            notes = i.Notes,
            createdAt = i.CreatedAt
        }).ToList();

        return Results.Ok(new
        {
            totalInvoices,
            totalCustomers,
            totalRevenue,
            recentInvoices = recentInvoicesDto
        });
    }
    catch (Exception ex)
    {
        // Log the error for debugging
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
        {
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        }
        
        return Results.Problem(
            $"Error loading dashboard data: {ex.Message}. Check backend console for details.",
            statusCode: 500
        );
    }
})
.WithName("GetDashboardStats")
.WithTags("Dashboard");

// ========== INVOICE DUPLICATE ENDPOINT ==========
app.MapPost("/invoices/{id}/duplicate", async (int id, AppDbContext db) =>
{
    try
    {
        var originalInvoice = await db.Invoices
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == id);
        
        if (originalInvoice == null)
            return Results.NotFound();
        
        // Create duplicate
        var duplicate = new Invoice
        {
            InvoiceNumber = string.Empty, // Will be auto-generated
            CustomerId = originalInvoice.CustomerId,
            InvoiceDate = DateTime.UtcNow,
            DueDate = DateTime.UtcNow.AddDays(30),
            TaxRate = originalInvoice.TaxRate,
            Status = "Draft",
            Notes = originalInvoice.Notes,
            Items = originalInvoice.Items.Select(item => new InvoiceItem
            {
                Description = item.Description,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice,
                Total = item.Total
            }).ToList()
        };
        
        // Calculate totals
        duplicate.SubTotal = duplicate.Items.Sum(item => item.Total);
        duplicate.TaxAmount = duplicate.SubTotal * (duplicate.TaxRate / 100);
        duplicate.Total = duplicate.SubTotal + duplicate.TaxAmount;
        duplicate.CreatedAt = DateTime.UtcNow;
        
        // Generate invoice number
        var count = await db.Invoices.CountAsync();
        duplicate.InvoiceNumber = $"INV-{(count + 1):D6}";
        
        db.Invoices.Add(duplicate);
        await db.SaveChangesAsync();
        
        // Reload with related data
        var createdInvoice = await db.Invoices
            .Include(i => i.Customer)
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == duplicate.Id);
        
        return Results.Created($"/invoices/{duplicate.Id}", createdInvoice);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error duplicating invoice: {ex.Message}", statusCode: 500);
    }
})
.WithName("DuplicateInvoice")
.WithTags("Invoices")
.Produces<Invoice>(201);

// ========== PRODUCTS ENDPOINTS ==========
app.MapGet("/products", async (AppDbContext db) =>
{
    try
    {
        var products = await db.Products
            .OrderBy(p => p.Name)
            .ToListAsync();
        return Results.Ok(products);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error loading products: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetProducts")
.WithTags("Products")
.Produces<List<Product>>();

app.MapGet("/products/{id}", async (int id, AppDbContext db) =>
{
    try
    {
        var product = await db.Products.FindAsync(id);
        if (product == null)
            return Results.NotFound();
        return Results.Ok(product);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error loading product: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetProduct")
.WithTags("Products")
.Produces<Product>();

app.MapPost("/products", async (Product product, AppDbContext db) =>
{
    try
    {
        if (string.IsNullOrWhiteSpace(product.Name))
            return Results.BadRequest("Product name is required");
        
        if (product.Price < 0)
            return Results.BadRequest("Price cannot be negative");
        
        product.CreatedAt = DateTime.UtcNow;
        product.UpdatedAt = DateTime.UtcNow;
        
        var initialQuantity = product.Quantity;
        if (initialQuantity > 0 && product.Cost > 0)
        {
            var purchaseAmount = initialQuantity * product.Cost;
            var expense = new Expense
            {
                Description = $"Product Purchase: {product.Name} (Qty: {initialQuantity})",
                Amount = purchaseAmount,
                Category = "Product Purchase",
                ExpenseDate = DateTime.UtcNow,
                PaymentMethod = "Cash",
                Notes = $"Initial purchase of {initialQuantity} units of {product.Name} at ${product.Cost:F2} per unit (Total: ${purchaseAmount:F2})",
                CreatedAt = DateTime.UtcNow
            };
            db.Expenses.Add(expense);
            Console.WriteLine($"💰 Created expense for initial product purchase: {product.Name} - {initialQuantity} units × ${product.Cost:F2} = ${purchaseAmount:F2}");
        }
        
        db.Products.Add(product);
        await db.SaveChangesAsync();
        return Results.Created($"/products/{product.Id}", product);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error creating product: {ex.Message}", statusCode: 500);
    }
})
.WithName("CreateProduct")
.WithTags("Products")
.Accepts<Product>("application/json")
.Produces<Product>(201);

app.MapPut("/products/{id}", async (int id, Product updatedProduct, AppDbContext db) =>
{
    try
    {
        var product = await db.Products.FindAsync(id);
        if (product == null)
            return Results.NotFound();
        
        if (string.IsNullOrWhiteSpace(updatedProduct.Name))
            return Results.BadRequest("Product name is required");
        
        if (updatedProduct.Price < 0)
            return Results.BadRequest("Price cannot be negative");
        
        // Track old quantity and cost to detect purchases/sales
        var oldQuantity = product.Quantity;
        var oldCost = product.Cost;
        var newQuantity = updatedProduct.Quantity;
        var newCost = updatedProduct.Cost;
        var quantityChange = newQuantity - oldQuantity;
        var costChanged = oldCost != newCost;
        
        // Update product fields
        product.Name = updatedProduct.Name;
        product.Description = updatedProduct.Description;
        product.SKU = updatedProduct.SKU;
        product.Price = updatedProduct.Price;
        product.Cost = updatedProduct.Cost;
        product.Category = updatedProduct.Category;
        product.Unit = updatedProduct.Unit;
        product.IsActive = updatedProduct.IsActive;
        product.Quantity = updatedProduct.Quantity;
        product.LowStockThreshold = updatedProduct.LowStockThreshold;
        product.UpdatedAt = DateTime.UtcNow;
        
        // If quantity increased (purchase), create an expense for the purchase
        // Expense = Quantity Increase × Cost (quantity doesn't decrease in expense calculation)
        if (quantityChange > 0 && product.Cost > 0)
        {
            var purchaseAmount = quantityChange * product.Cost;
            var expense = new Expense
            {
                Description = $"Product Purchase: {product.Name} (Qty: +{quantityChange})",
                Amount = purchaseAmount,
                Category = "Product Purchase",
                ExpenseDate = DateTime.UtcNow,
                PaymentMethod = "Cash",
                Notes = $"Purchased {quantityChange} units of {product.Name} at ${product.Cost:F2} per unit (Total: ${purchaseAmount:F2})",
                CreatedAt = DateTime.UtcNow
            };
            db.Expenses.Add(expense);
            Console.WriteLine($"💰 Created expense for product purchase: {product.Name} - +{quantityChange} units × ${product.Cost:F2} = ${purchaseAmount:F2}");
        }
        
        await db.SaveChangesAsync();
        return Results.Ok(product);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error updating product: {ex.Message}", statusCode: 500);
    }
})
.WithName("UpdateProduct")
.WithTags("Products")
.Produces<Product>();

app.MapDelete("/products/{id}", async (int id, AppDbContext db) =>
{
    try
    {
        var product = await db.Products.FindAsync(id);
        if (product == null)
            return Results.NotFound();
        
        db.Products.Remove(product);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error deleting product: {ex.Message}", statusCode: 500);
    }
})
.WithName("DeleteProduct")
.WithTags("Products");

// ========== EXPENSES ENDPOINTS ==========
app.MapGet("/expenses", async (string? startDate, string? endDate, AppDbContext db) =>
{
    try
    {
        var query = db.Expenses.AsQueryable();

        if (!string.IsNullOrEmpty(startDate) && DateTime.TryParse(startDate, out var start))
            query = query.Where(e => e.ExpenseDate >= start);

        if (!string.IsNullOrEmpty(endDate) && DateTime.TryParse(endDate, out var end))
            query = query.Where(e => e.ExpenseDate <= end);

        var expenses = await query.OrderByDescending(e => e.ExpenseDate).ToListAsync();
        return Results.Ok(expenses);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error loading expenses: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetExpenses")
.WithTags("Expenses");
app.MapReportEndpoints();
// .Produces<List<Expense>>()

app.MapGet("/expenses/{id}", async (int id, AppDbContext db) =>
{
    try
    {
        var expense = await db.Expenses.FindAsync(id);
        if (expense == null)
            return Results.NotFound();
        return Results.Ok(expense);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error loading expense: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetExpense")
.WithTags("Expenses")
.Produces<Expense>();

app.MapPost("/expenses", async (Expense expense, AppDbContext db) =>
{
    try
    {
        if (string.IsNullOrWhiteSpace(expense.Description))
            return Results.BadRequest("Description is required");
        
        if (expense.Amount <= 0)
            return Results.BadRequest("Amount must be greater than 0");
        
        expense.CreatedAt = DateTime.UtcNow;
        db.Expenses.Add(expense);
        await db.SaveChangesAsync();
        return Results.Created($"/expenses/{expense.Id}", expense);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error creating expense: {ex.Message}", statusCode: 500);
    }
})
.WithName("CreateExpense")
.WithTags("Expenses")
.Accepts<Expense>("application/json")
.Produces<Expense>(201);

app.MapPut("/expenses/{id}", async (int id, Expense updatedExpense, AppDbContext db) =>
{
    try
    {
        var expense = await db.Expenses.FindAsync(id);
        if (expense == null)
            return Results.NotFound();
        
        if (string.IsNullOrWhiteSpace(updatedExpense.Description))
            return Results.BadRequest("Description is required");
        
        if (updatedExpense.Amount <= 0)
            return Results.BadRequest("Amount must be greater than 0");
        
        expense.Description = updatedExpense.Description;
        expense.Amount = updatedExpense.Amount;
        expense.Category = updatedExpense.Category;
        expense.ExpenseDate = updatedExpense.ExpenseDate;
        expense.PaymentMethod = updatedExpense.PaymentMethod;
        expense.ReceiptUrl = updatedExpense.ReceiptUrl;
        expense.Notes = updatedExpense.Notes;
        
        await db.SaveChangesAsync();
        return Results.Ok(expense);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error updating expense: {ex.Message}", statusCode: 500);
    }
})
.WithName("UpdateExpense")
.WithTags("Expenses")
.Produces<Expense>();

app.MapDelete("/expenses/{id}", async (int id, AppDbContext db) =>
{
    try
    {
        var expense = await db.Expenses.FindAsync(id);
        if (expense == null)
            return Results.NotFound();
        
        db.Expenses.Remove(expense);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error deleting expense: {ex.Message}", statusCode: 500);
    }
})
.WithName("DeleteExpense")
.WithTags("Expenses");

// Reports endpoints are now in Endpoints/ReportEndpoints.cs

// Wage summary endpoint
app.MapGet("/staff-profiles/summary", async (AppDbContext db, HttpContext context) =>
{
    try
    {
        if (!RequireAuth(context, out var user) || user == null)
        {
            return Results.Unauthorized();
        }
        
        var profilesQuery = db.StaffProfiles
            .Include(sp => sp.User)
            .AsQueryable();
        
        // If staff, only show their own profile
        if (user.Role == "Staff")
        {
            profilesQuery = profilesQuery.Where(sp => sp.UserId == user.Id);
        }
        // If admin, filter by active users
        else if (user.Role == "Admin")
        {
            profilesQuery = profilesQuery.Where(sp => sp.User != null && sp.User.IsActive);
        }
        
        var profiles = await profilesQuery.ToListAsync();
        
        var totalWages = profiles.Sum(sp => sp.Wage);
        var totalBonuses = profiles.Sum(sp => sp.Bonuses);
        var activeProfilesCount = profiles.Count(sp => sp.Wage > 0);
        var averageWage = activeProfilesCount > 0 ? totalWages / activeProfilesCount : 0m;
        
        return Results.Ok(new
        {
            totalStaff = profiles.Count,
            totalWages,
            totalBonuses,
            averageWage
        });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error getting wage summary: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetWageSummary")
.WithTags("Staff Profiles");

// ========== STAFF PROFILES ENDPOINTS ==========
app.MapGet("/staff-profiles", async (AppDbContext db, HttpContext context) =>
{
    try
    {
        if (!RequireAuth(context, out var user) || user == null)
        {
            return Results.Unauthorized();
        }
        
        // Filter by company for admins
        var adminCompany = user.Company ?? string.Empty;
        if (string.IsNullOrEmpty(adminCompany) && !string.IsNullOrEmpty(user.Email))
        {
            adminCompany = User.ExtractCompanyFromEmail(user.Email);
        }
        
        var profilesQuery = db.StaffProfiles
            .Include(sp => sp.User)
            .AsQueryable();
        
        // If staff, only show their own profile
        if (user.Role == "Staff")
        {
            profilesQuery = profilesQuery.Where(sp => sp.UserId == user.Id);
        }
        // If admin, filter by active users first
        else if (user.Role == "Admin")
        {
            profilesQuery = profilesQuery.Where(sp => sp.User != null && sp.User.IsActive);
        }
        
        var profiles = await profilesQuery
            .OrderBy(sp => sp.LastName)
            .ThenBy(sp => sp.FirstName)
            .ToListAsync();
        
        // For admins, filter by company in memory (since we need to extract from email if Company is empty)
        if (user.Role == "Admin" && !string.IsNullOrEmpty(adminCompany))
        {
            profiles = profiles.Where(sp => 
            {
                if (sp.User == null) return false;
                var userCompany = sp.User.Company;
                if (string.IsNullOrEmpty(userCompany))
                {
                    userCompany = User.ExtractCompanyFromEmail(sp.User.Email);
                }
                return userCompany == adminCompany;
            }).ToList();
        }
        
        Console.WriteLine($"Returning {profiles.Count} staff profiles for user {user.Id} ({user.Role})");
        return Results.Ok(profiles);
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error loading staff profiles: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetStaffProfiles")
.WithTags("StaffProfiles");

app.MapGet("/staff-profiles/{id}", async (int id, AppDbContext db, HttpContext context) =>
{
    try
    {
        if (!RequireAuth(context, out var user))
        {
            return Results.Unauthorized();
        }
        
        var adminCompany = user?.Company ?? string.Empty;
        if (string.IsNullOrEmpty(adminCompany) && !string.IsNullOrEmpty(user?.Email))
        {
            adminCompany = User.ExtractCompanyFromEmail(user.Email);
        }
        
        var profile = await db.StaffProfiles
            .Include(sp => sp.User)
            .FirstOrDefaultAsync(sp => sp.Id == id);
        
        if (profile == null)
        {
            profile = await db.StaffProfiles
                .Include(sp => sp.User)
                .FirstOrDefaultAsync(sp => sp.UserId == id);
        }
        
        if (profile != null)
        {
            // Check if user exists and is active
            if (profile.User == null || !profile.User.IsActive)
            {
                if (user != null && user.Role == "Staff" && profile.UserId == user.Id)
                {
                    return Results.Ok(profile);
                }
                return Results.NotFound(new { message = "User associated with this profile is not found or inactive" });
            }
            
            // Admin can only view profiles from their company
            if (user != null && user.Role == "Admin" && !string.IsNullOrEmpty(adminCompany) && profile.User != null)
            {
                var profileCompany = profile.User.Company;
                if (string.IsNullOrEmpty(profileCompany))
                {
                    profileCompany = User.ExtractCompanyFromEmail(profile.User.Email);
                }
                
                if (profileCompany != adminCompany)
                {
                    return Results.Forbid();
                }
            }
            // Staff can only view their own profile
            else if (user != null && user.Role == "Staff" && profile.UserId != user.Id)
            {
                return Results.Forbid();
            }
            
            return Results.Ok(profile);
        }
        
        // If still not found, return user info so frontend can create profile
        var userData = await db.Users.FindAsync(id);
        if (userData == null || !userData.IsActive)
            return Results.NotFound();
        
        // Check access permissions
        if (user != null && user.Role == "Admin" && !string.IsNullOrEmpty(adminCompany))
        {
            var userCompany = userData.Company;
            if (string.IsNullOrEmpty(userCompany))
            {
                userCompany = User.ExtractCompanyFromEmail(userData.Email);
            }
            
            if (userCompany != adminCompany)
            {
                return Results.Forbid();
            }
        }
        else if (user != null && user.Role == "Staff" && userData.Id != user.Id)
        {
            return Results.Forbid();
        }
        
        return Results.Ok(new { user = userData, profile = (StaffProfile?)null });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error loading staff profile: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetStaffProfile")
.WithTags("StaffProfiles");

app.MapPost("/staff-profiles", async (UpdateStaffProfileRequest request, AppDbContext db, HttpContext context) =>
{
    try
    {
        if (!RequireAuth(context, out var currentUser))
        {
            return Results.Unauthorized();
        }
        
        if (currentUser == null)
            return Results.Unauthorized();
        
        // Log request for debugging
        // Console.WriteLine($"Creating staff profile - UserId: {request.UserId}, FirstName: {request.FirstName}, LastName: {request.LastName}, Email: {request.Email}, Position: {request.Position}");
        // Console.WriteLine($"   BirthDate: {request.BirthDate}, HireDate: {request.HireDate}, Wage: {request.Wage}, Bonuses: {request.Bonuses}");
        // Console.WriteLine($"   WorkingHoursPerWeek: {request.WorkingHoursPerWeek}, CurrentUser: {currentUser.Id} ({currentUser.Role})");
        
        if (string.IsNullOrWhiteSpace(request.FirstName))
            return Results.BadRequest(new { message = "First name is required" });
        if (string.IsNullOrWhiteSpace(request.LastName))
            return Results.BadRequest(new { message = "Last name is required" });
        if (string.IsNullOrWhiteSpace(request.Email))
            return Results.BadRequest(new { message = "Email is required" });
        if (string.IsNullOrWhiteSpace(request.Position))
            return Results.BadRequest(new { message = "Position is required" });
        
        int userId;
        if (request.UserId.HasValue && currentUser.Role == "Admin")
        {
            userId = request.UserId.Value;
            
            // Validate user exists and check company permissions
            var userExists = await db.Users.FindAsync(userId);
            if (userExists == null || !userExists.IsActive)
                return Results.BadRequest(new { message = "User not found or inactive" });
            
            // Check company permissions for admin
            var adminCompany = currentUser.Company;
            if (string.IsNullOrEmpty(adminCompany))
            {
                adminCompany = User.ExtractCompanyFromEmail(currentUser.Email);
            }
            
            var userCompany = userExists.Company;
            if (string.IsNullOrEmpty(userCompany))
            {
                userCompany = User.ExtractCompanyFromEmail(userExists.Email);
            }
            
            if (userCompany != adminCompany)
            {
                return Results.Forbid();
            }
        }
        else
        {
            userId = currentUser.Id;
            
            // Validate user exists
            var userExists = await db.Users.FindAsync(userId);
            if (userExists == null || !userExists.IsActive)
                return Results.BadRequest(new { message = "User not found or inactive" });
        }
        
        // Check if profile already exists for this user
        var existingProfile = await db.StaffProfiles
            .FirstOrDefaultAsync(sp => sp.UserId == userId);
        if (existingProfile != null)
            return Results.BadRequest(new { message = "Profile already exists for this user" });
        
        DateTime? birthDate = null;
        if (request.BirthDate.HasValue)
        {
            birthDate = request.BirthDate.Value;
        }
        
        DateTime? hireDate = null;
        if (request.HireDate.HasValue)
        {
            hireDate = request.HireDate.Value;
        }
        
        var profile = new StaffProfile
        {
            UserId = userId,
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Email = request.Email.Trim(),
            BirthDate = birthDate,
            Address = (request.Address ?? string.Empty).Trim(),
            City = (request.City ?? string.Empty).Trim(),
            Country = (request.Country ?? string.Empty).Trim(),
            IdNumber = (request.IdNumber ?? string.Empty).Trim(),
            BankAccountNumber = (request.BankAccountNumber ?? string.Empty).Trim(),
            BankName = (request.BankName ?? string.Empty).Trim(),
            Wage = request.Wage ?? 0,
            Bonuses = request.Bonuses ?? 0,
            Position = request.Position.Trim(),
            WorkingHoursPerWeek = request.WorkingHoursPerWeek ?? 40,
            HireDate = hireDate,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        
        Console.WriteLine($"💾 Attempting to save profile - UserId: {profile.UserId}, FirstName: {profile.FirstName}, LastName: {profile.LastName}");
        
        db.StaffProfiles.Add(profile);
        await db.SaveChangesAsync();
        
        var createdProfile = await db.StaffProfiles
            .Include(sp => sp.User)
            .FirstOrDefaultAsync(sp => sp.Id == profile.Id);
        
        Console.WriteLine($"✅ Staff profile created successfully - ID: {profile.Id}, UserId: {profile.UserId}");
        return Results.Created($"/staff-profiles/{profile.Id}", createdProfile);
    }
    catch (DbUpdateException dbEx)
    {
        if (dbEx.InnerException != null)
        {
            Console.WriteLine($"Inner exception: {dbEx.InnerException.Message}");
            var innerMsg = dbEx.InnerException.Message;
            
            // Check for common database errors
            if (innerMsg.Contains("UNIQUE KEY") || innerMsg.Contains("duplicate key"))
            {
                return Results.BadRequest(new { message = "A profile already exists for this user" });
            }
            if (innerMsg.Contains("FOREIGN KEY") || innerMsg.Contains("The INSERT statement conflicted with the FOREIGN KEY constraint"))
            {
                return Results.BadRequest(new { message = "Invalid user ID. The user does not exist." });
            }
            if (innerMsg.Contains("NOT NULL") || innerMsg.Contains("Cannot insert the value NULL"))
            {
                return Results.BadRequest(new { message = "Required field is missing. Please check all required fields are filled." });
            }
            
            return Results.BadRequest(new { message = $"Database error: {innerMsg}" });
        }
        return Results.Problem($"Database error: {dbEx.Message}", statusCode: 500);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
        {
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
            Console.WriteLine($"Inner stack trace: {ex.InnerException.StackTrace}");
        }
        return Results.Problem($"Error creating staff profile: {ex.Message}", statusCode: 500);
    }
})
.WithName("CreateStaffProfile")
.WithTags("StaffProfiles")
.Accepts<UpdateStaffProfileRequest>("application/json")
.Produces<StaffProfile>(201);

app.MapPut("/staff-profiles/{id}", async (int id, UpdateStaffProfileRequest request, AppDbContext db, HttpContext context) =>
{
    try
    {
        if (!RequireAuth(context, out var currentUser))
        {
            return Results.Unauthorized();
        }
        
        if (currentUser == null)
            return Results.Unauthorized();
        
        var profile = await db.StaffProfiles.FindAsync(id);
        if (profile == null)
            return Results.NotFound(new { message = "Staff profile not found" });
        
        // Check permissions: Admin can edit any profile, Staff can only edit their own
        if (currentUser.Role != "Admin" && profile.UserId != currentUser.Id)
        {
            return Results.Forbid();
        }
        
        // Validate required fields
        if (string.IsNullOrWhiteSpace(request.FirstName))
            return Results.BadRequest(new { message = "First name is required" });
        if (string.IsNullOrWhiteSpace(request.LastName))
            return Results.BadRequest(new { message = "Last name is required" });
        if (string.IsNullOrWhiteSpace(request.Email))
            return Results.BadRequest(new { message = "Email is required" });
        if (string.IsNullOrWhiteSpace(request.Position))
            return Results.BadRequest(new { message = "Position is required" });
        
        // Update profile fields
        if (request.UserId.HasValue && currentUser.Role == "Admin")
        {
            // Only admin can change userId
            var userExists = await db.Users.FindAsync(request.UserId.Value);
            if (userExists == null)
                return Results.BadRequest(new { message = "User not found" });
            profile.UserId = request.UserId.Value;
        }
        
        profile.FirstName = request.FirstName;
        profile.LastName = request.LastName;
        profile.Email = request.Email;
        profile.BirthDate = request.BirthDate;
        profile.Address = request.Address ?? string.Empty;
        profile.City = request.City ?? string.Empty;
        profile.Country = request.Country ?? string.Empty;
        profile.IdNumber = request.IdNumber ?? string.Empty;
        profile.BankAccountNumber = request.BankAccountNumber ?? string.Empty;
        profile.BankName = request.BankName ?? string.Empty;
        profile.Position = request.Position;
        profile.WorkingHoursPerWeek = request.WorkingHoursPerWeek ?? 40;
        profile.HireDate = request.HireDate;
        
        // Staff cannot edit wage or bonuses (only admin can)
        if (currentUser.Role == "Admin")
        {
            if (request.Wage.HasValue)
            {
                profile.Wage = request.Wage.Value;
            }
            if (request.Bonuses.HasValue)
            {
                profile.Bonuses = request.Bonuses.Value;
            }
        }
        // If staff tries to change wage or bonuses, it's ignored (keeps existing values)
        
        profile.UpdatedAt = DateTime.UtcNow;
        
        await db.SaveChangesAsync();
        
        var savedProfile = await db.StaffProfiles
            .Include(sp => sp.User)
            .FirstOrDefaultAsync(sp => sp.Id == profile.Id);
        
        return Results.Ok(savedProfile);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
        {
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        }
        return Results.Problem($"Error updating staff profile: {ex.Message}", statusCode: 500);
    }
})
.WithName("UpdateStaffProfile")
.WithTags("StaffProfiles")
.Accepts<UpdateStaffProfileRequest>("application/json")
.Produces<StaffProfile>(200);

app.MapDelete("/staff-profiles/{id}", async (int id, AppDbContext db, HttpContext context) =>
{
    try
    {
        if (!RequireAuth(context, out var user))
        {
            return Results.Unauthorized();
        }
        
        var profile = await db.StaffProfiles.FindAsync(id);
        if (profile == null)
            return Results.NotFound();
        
        db.StaffProfiles.Remove(profile);
        await db.SaveChangesAsync();
        
        return Results.NoContent();
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error deleting staff profile: {ex.Message}", statusCode: 500);
    }
})
.WithName("DeleteStaffProfile")
.WithTags("StaffProfiles");

// ==================== QUOTES ENDPOINTS ====================
app.MapGet("/quotes", async (AppDbContext db) =>
{
    try
    {
        var quotes = await db.Invoices
            .Where(i => i.Type == "Quote" || i.Type == "Estimate")
            .Include(i => i.Customer)
            .Include(i => i.CreatedBy)
            .Include(i => i.Items)
            .OrderByDescending(i => i.InvoiceDate)
            .ToListAsync();
        return Results.Ok(quotes);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error loading quotes: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetQuotes")
.WithTags("Quotes")
.Produces<List<Invoice>>();

app.MapGet("/quotes/{id}", async (int id, AppDbContext db) =>
{
    try
    {
        var quote = await db.Invoices
            .Where(i => i.Id == id && (i.Type == "Quote" || i.Type == "Estimate"))
            .Include(i => i.Customer)
            .Include(i => i.CreatedBy)
            .Include(i => i.Items)
            .FirstOrDefaultAsync();
        
        if (quote == null)
            return Results.NotFound();
        
        return Results.Ok(quote);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error loading quote: {ex.Message}", statusCode: 500);
    }
})
.WithName("GetQuote")
.WithTags("Quotes")
.Produces<Invoice>();

app.MapPost("/quotes", async (Invoice quote, AppDbContext db, HttpContext context) =>
{
    try
    {
        // Get current user for tracking creator
        var currentUser = GetCurrentUser(context);
        
        // Set type to Quote
        quote.Type = "Quote";
        quote.Status = "Draft";
        
        // Validation
        if (quote.CustomerId <= 0)
            return Results.BadRequest("Customer is required");
        
        if (quote.Items == null || quote.Items.Count == 0)
            return Results.BadRequest("At least one quote item is required");
        
        // Validate customer exists
        var customer = await db.Customers.FindAsync(quote.CustomerId);
        if (customer == null)
            return Results.BadRequest("Customer not found");
        
        // Validate items
        foreach (var item in quote.Items)
        {
            if (string.IsNullOrWhiteSpace(item.Description))
                return Results.BadRequest("Item description is required");
            if (item.Quantity <= 0)
                return Results.BadRequest("Item quantity must be greater than 0");
            if (item.UnitPrice < 0)
                return Results.BadRequest("Item unit price cannot be negative");
        }
        
        // Calculate totals with discounts (same logic as invoice)
        foreach (var item in quote.Items)
        {
            var itemSubtotal = item.Quantity * item.UnitPrice;
            var itemDiscount = 0m;
            
            if (item.DiscountPercent > 0)
            {
                itemDiscount = itemSubtotal * (item.DiscountPercent / 100);
            }
            else if (item.DiscountAmount > 0)
            {
                itemDiscount = item.DiscountAmount;
            }
            
            item.Total = itemSubtotal - itemDiscount;
        }
        
        quote.SubTotal = quote.Items.Sum(item => item.Total);
        
        var invoiceDiscount = 0m;
        if (quote.DiscountPercent > 0)
        {
            invoiceDiscount = quote.SubTotal * (quote.DiscountPercent / 100);
        }
        else if (quote.DiscountAmount > 0)
        {
            invoiceDiscount = quote.DiscountAmount;
        }
        
        var subtotalAfterDiscount = quote.SubTotal - invoiceDiscount;
        quote.TaxAmount = subtotalAfterDiscount * (quote.TaxRate / 100);
        quote.Total = subtotalAfterDiscount + quote.TaxAmount;
        quote.CreatedAt = DateTime.UtcNow;
        
        // Set creator if user is authenticated
        if (currentUser != null)
        {
            quote.CreatedByUserId = currentUser.Id;
        }
        
        // Generate quote number
        if (string.IsNullOrEmpty(quote.InvoiceNumber))
        {
            var count = await db.Invoices.CountAsync(i => i.Type == "Quote" || i.Type == "Estimate");
            quote.InvoiceNumber = $"QUO-{(count + 1):D6}";
        }
        
        db.Invoices.Add(quote);
        await db.SaveChangesAsync();
        
        var createdQuote = await db.Invoices
            .Include(i => i.Customer)
            .Include(i => i.CreatedBy)
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == quote.Id);
        
        return Results.Created($"/quotes/{quote.Id}", createdQuote);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error creating quote: {ex.Message}", statusCode: 500);
    }
})
.WithName("CreateQuote")
.WithTags("Quotes")
.Accepts<Invoice>("application/json")
.Produces<Invoice>(201);

app.MapPost("/quotes/{id}/convert", async (int id, AppDbContext db, HttpContext context) =>
{
    try
    {
        // Get current user for tracking creator
        var currentUser = GetCurrentUser(context);
        
        var quote = await db.Invoices
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == id && (i.Type == "Quote" || i.Type == "Estimate"));
        
        if (quote == null)
            return Results.NotFound("Quote not found");
        
        // Create invoice from quote
        var invoice = new Invoice
        {
            InvoiceNumber = string.Empty, // Will be auto-generated
            CustomerId = quote.CustomerId,
            InvoiceDate = DateTime.UtcNow,
            DueDate = DateTime.UtcNow.AddDays(30),
            TaxRate = quote.TaxRate,
            DiscountAmount = quote.DiscountAmount,
            DiscountPercent = quote.DiscountPercent,
            Status = "Draft",
            Type = "Invoice",
            Notes = quote.Notes,
            Items = quote.Items.Select(item => new InvoiceItem
            {
                Description = item.Description,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice,
                DiscountAmount = item.DiscountAmount,
                DiscountPercent = item.DiscountPercent,
                Total = item.Total
            }).ToList()
        };
        
        // Calculate totals
        invoice.SubTotal = invoice.Items.Sum(item => item.Total);
        var invoiceDiscount = 0m;
        if (invoice.DiscountPercent > 0)
        {
            invoiceDiscount = invoice.SubTotal * (invoice.DiscountPercent / 100);
        }
        else if (invoice.DiscountAmount > 0)
        {
            invoiceDiscount = invoice.DiscountAmount;
        }
        var subtotalAfterDiscount = invoice.SubTotal - invoiceDiscount;
        invoice.TaxAmount = subtotalAfterDiscount * (invoice.TaxRate / 100);
        invoice.Total = subtotalAfterDiscount + invoice.TaxAmount;
        invoice.CreatedAt = DateTime.UtcNow;
        
        if (currentUser != null)
        {
            invoice.CreatedByUserId = currentUser.Id;
        }
        else if (quote.CreatedByUserId.HasValue)
        {
            invoice.CreatedByUserId = quote.CreatedByUserId;
        }
        
        // Generate invoice number
        var count = await db.Invoices.CountAsync(i => i.Type == "Invoice");
        invoice.InvoiceNumber = $"INV-{(count + 1):D6}";
        
        db.Invoices.Add(invoice);
        await db.SaveChangesAsync();
        
        var createdInvoice = await db.Invoices
            .Include(i => i.Customer)
            .Include(i => i.CreatedBy)
            .Include(i => i.Items)
            .FirstOrDefaultAsync(i => i.Id == invoice.Id);
        
        return Results.Created($"/invoices/{invoice.Id}", createdInvoice);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Stack trace: {ex.StackTrace}");
        if (ex.InnerException != null)
            Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
        return Results.Problem($"Error converting quote: {ex.Message}", statusCode: 500);
    }
})
.WithName("ConvertQuoteToInvoice")
.WithTags("Quotes")
.Produces<Invoice>(201);

app.Run();
