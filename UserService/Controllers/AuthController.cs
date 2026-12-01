using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Shared.Contracts.Users;
using UserService.Models;
using UserService.Services;

namespace UserService.Controllers;

[ApiController]
[Route("auth")]
public class AuthController : ControllerBase
{
    private readonly UserManager<User> _userManager;
    private readonly RoleManager<IdentityRole<int>> _roleManager;
    private readonly IJwtTokenService _jwtService;

    public AuthController(
        UserManager<User> userManager,
        RoleManager<IdentityRole<int>> roleManager,
        IJwtTokenService jwtService)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _jwtService = jwtService;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name) || string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest("Name, Email, and Password are required.");

        var normalizedRole = req.Role?.Trim().Equals("Seller", StringComparison.OrdinalIgnoreCase) == true
            ? "Seller"
            : "Customer";

        var existing = await _userManager.FindByEmailAsync(req.Email);
        if (existing is not null)
            return Conflict("An account with this email already exists.");

        var user = new User
        {
            UserName = req.Email.Trim().ToLowerInvariant(),
            Email = req.Email.Trim().ToLowerInvariant(),
            Name = req.Name.Trim(),
            StoreName = normalizedRole == "Seller" ? (req.StoreName?.Trim() ?? $"{req.Name.Trim()}'s Store") : null,
            IsSellerApproved = normalizedRole == "Seller", // Auto-approve in demo; Admin can toggle anytime
            EmailConfirmed = true
        };

        var createResult = await _userManager.CreateAsync(user, req.Password);
        if (!createResult.Succeeded)
            return BadRequest(string.Join("; ", createResult.Errors.Select(e => e.Description)));

        if (!await _roleManager.RoleExistsAsync(normalizedRole))
            await _roleManager.CreateAsync(new IdentityRole<int>(normalizedRole));

        await _userManager.AddToRoleAsync(user, normalizedRole);

        var roles = await _userManager.GetRolesAsync(user);
        var (token, expiresIn) = _jwtService.GenerateToken(user, roles);

        return Ok(new AuthResponse(token, expiresIn, ToDto(user, roles.FirstOrDefault() ?? normalizedRole)));
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest("Email and Password are required.");

        var user = await _userManager.FindByEmailAsync(req.Email.Trim().ToLowerInvariant());
        if (user is null || !await _userManager.CheckPasswordAsync(user, req.Password))
            return Unauthorized("Invalid email or password.");

        var roles = await _userManager.GetRolesAsync(user);
        var (token, expiresIn) = _jwtService.GenerateToken(user, roles);

        return Ok(new AuthResponse(token, expiresIn, ToDto(user, roles.FirstOrDefault() ?? "Customer")));
    }

    // Preserved legacy endpoint for backwards compatibility
    [HttpPost("token")]
    [AllowAnonymous]
    public async Task<ActionResult<TokenResponse>> Token([FromBody] TokenRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name) || string.IsNullOrWhiteSpace(req.Email))
            return BadRequest("Name & Email required");

        var user = await _userManager.Users
            .FirstOrDefaultAsync(u => u.Email == req.Email && u.Name == req.Name);
        if (user is null)
            return Unauthorized("Invalid credentials.");

        var roles = await _userManager.GetRolesAsync(user);
        var (token, expiresIn) = _jwtService.GenerateToken(user, roles);
        return Ok(new TokenResponse(token, expiresIn));
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserDto>> Me()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Unauthorized();

        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return NotFound();

        var roles = await _userManager.GetRolesAsync(user);
        return Ok(ToDto(user, roles.FirstOrDefault() ?? "Customer"));
    }

    [HttpPut("me")]
    [Authorize]
    public async Task<ActionResult<UserDto>> UpdateMe([FromBody] UpdateProfileRequest req)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Unauthorized();

        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return NotFound();

        if (!string.IsNullOrWhiteSpace(req.Name)) user.Name = req.Name.Trim();
        user.PhoneNumber = req.Phone?.Trim();
        user.DefaultAddress = req.DefaultAddress?.Trim();
        if (!string.IsNullOrWhiteSpace(req.StoreName)) user.StoreName = req.StoreName.Trim();

        await _userManager.UpdateAsync(user);
        var roles = await _userManager.GetRolesAsync(user);
        return Ok(ToDto(user, roles.FirstOrDefault() ?? "Customer"));
    }

    private static UserDto ToDto(User u, string role) =>
        new(u.Id, u.Name, u.Email ?? string.Empty, role, u.StoreName, u.IsSellerApproved, u.PhoneNumber, u.DefaultAddress);
}
