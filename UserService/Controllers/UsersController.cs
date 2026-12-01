using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Shared.Contracts.Users;
using UserService.Models;

namespace UserService.Controllers;

[ApiController]
[Route("users")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly UserManager<User> _userManager;
    private readonly RoleManager<IdentityRole<int>> _roleManager;

    public UsersController(UserManager<User> userManager, RoleManager<IdentityRole<int>> roleManager)
    {
        _userManager = userManager;
        _roleManager = roleManager;
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<UserDto>>> GetAll()
    {
        var users = await _userManager.Users.OrderBy(u => u.Id).ToListAsync();
        var list = new List<UserDto>(users.Count);
        foreach (var u in users)
        {
            var roles = await _userManager.GetRolesAsync(u);
            list.Add(new UserDto(
                u.Id, u.Name, u.Email ?? string.Empty,
                roles.FirstOrDefault() ?? "Customer",
                u.StoreName, u.IsSellerApproved, u.PhoneNumber, u.DefaultAddress));
        }
        return Ok(list);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<UserBriefDto>> GetById(int id)
    {
        var u = await _userManager.FindByIdAsync(id.ToString());
        return u is null ? NotFound() : Ok(new UserBriefDto(u.Id, u.Name, u.Email ?? string.Empty, u.StoreName));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<UserDto>> Create(UserCreateDto dto)
    {
        var u = new User
        {
            UserName = dto.Email.Trim().ToLowerInvariant(),
            Email = dto.Email.Trim().ToLowerInvariant(),
            Name = dto.Name.Trim(),
            EmailConfirmed = true
        };
        var result = await _userManager.CreateAsync(u, "User@123");
        if (!result.Succeeded)
            return BadRequest(string.Join("; ", result.Errors.Select(e => e.Description)));

        await _userManager.AddToRoleAsync(u, "Customer");
        return CreatedAtAction(nameof(GetById), new { id = u.Id }, new UserDto(u.Id, u.Name, u.Email ?? string.Empty, "Customer"));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, UserUpdateDto dto)
    {
        var u = await _userManager.FindByIdAsync(id.ToString());
        if (u is null) return NotFound();
        u.Name = dto.Name.Trim();
        u.Email = dto.Email.Trim().ToLowerInvariant();
        u.UserName = u.Email;
        await _userManager.UpdateAsync(u);
        return NoContent();
    }

    [HttpPut("{id:int}/approve-seller")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ApproveSeller(int id, [FromBody] SellerApprovalDto dto)
    {
        var u = await _userManager.FindByIdAsync(id.ToString());
        if (u is null) return NotFound();
        u.IsSellerApproved = dto.IsApproved;
        if (dto.IsApproved && string.IsNullOrWhiteSpace(u.StoreName))
            u.StoreName = $"{u.Name}'s Store";
        await _userManager.UpdateAsync(u);
        return NoContent();
    }

    [HttpPut("{id:int}/role")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateRole(int id, [FromBody] UpdateRoleDto dto)
    {
        var validRoles = new[] { "Customer", "Seller", "Admin" };
        if (!validRoles.Contains(dto.Role))
            return BadRequest("Role must be Customer, Seller, or Admin.");

        var u = await _userManager.FindByIdAsync(id.ToString());
        if (u is null) return NotFound();

        if (!await _roleManager.RoleExistsAsync(dto.Role))
            await _roleManager.CreateAsync(new IdentityRole<int>(dto.Role));

        var currentRoles = await _userManager.GetRolesAsync(u);
        await _userManager.RemoveFromRolesAsync(u, currentRoles);
        await _userManager.AddToRoleAsync(u, dto.Role);

        if (dto.Role == "Seller")
        {
            u.IsSellerApproved = true;
            u.StoreName ??= $"{u.Name}'s Store";
            await _userManager.UpdateAsync(u);
        }

        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var u = await _userManager.FindByIdAsync(id.ToString());
        if (u is null) return NotFound();
        await _userManager.DeleteAsync(u);
        return NoContent();
    }
}
