using InvoiceProject.Data;
using InvoiceProject.Models;
using Microsoft.EntityFrameworkCore;

namespace InvoiceProject.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this WebApplication app, Dictionary<string, User> sessions, Func<HttpContext, User?> getCurrentUser)
    {
        app.MapPost("/auth/login", async (LoginRequest request, AppDbContext db, HttpContext context) =>
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
                    return Results.BadRequest("Username and password are required");

                var user = await db.Users
                    .FirstOrDefaultAsync(u => u.Username == request.Username && u.IsActive);

                if (user == null || user.PasswordHash != request.Password) 
                    return Results.Unauthorized();

                // create session
                var sessionId = Guid.NewGuid().ToString();
                sessions[sessionId] = user;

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
                Console.WriteLine($"Login error: {ex.Message}");
                return Results.Problem($"Login failed: {ex.Message}", statusCode: 500);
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
                Console.WriteLine($"Logout error: {ex.Message}");
                return Results.Problem($"Logout failed: {ex.Message}", statusCode: 500);
            }
        })
        .WithName("Logout")
        .WithTags("Auth");

        app.MapGet("/auth/me", (HttpContext context) =>
        {
            try
            {
                var user = getCurrentUser(context);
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
                Console.WriteLine($"Get current user error: {ex.Message}");
                return Results.Problem($"Failed to get user: {ex.Message}", statusCode: 500);
            }
        })
        .WithName("GetCurrentUser")
        .WithTags("Auth");
    }
}



