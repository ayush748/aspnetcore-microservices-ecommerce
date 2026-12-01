using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;

namespace UserService.Models;

public class User : IdentityUser<int>
{
    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? StoreName { get; set; }

    public bool IsSellerApproved { get; set; } = false;

    [MaxLength(500)]
    public string? DefaultAddress { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
