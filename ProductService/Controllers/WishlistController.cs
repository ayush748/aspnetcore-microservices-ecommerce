using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;
using Shared.Contracts.Products;

namespace ProductService.Controllers;

[ApiController]
[Route("wishlist")]
[Authorize]
public class WishlistController : ControllerBase
{
    private readonly ProductDbContext _db;
    public WishlistController(ProductDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<WishlistItemDto>>> GetMyWishlist(CancellationToken ct)
    {
        var userId = GetUserId();
        var items = await _db.WishlistItems.AsNoTracking()
            .Include(w => w.Product)
            .Where(w => w.UserId == userId && w.Product != null)
            .OrderByDescending(w => w.CreatedAt)
            .Select(w => new WishlistItemDto(
                w.Id,
                w.ProductId,
                new ProductDto(
                    w.Product!.Id, w.Product.Name, w.Product.Price, w.Product.Quantity,
                    w.Product.CreatedByUserId, null, w.Product.Category, w.Product.Brand,
                    w.Product.Description, w.Product.ImageUrl, w.Product.AverageRating,
                    w.Product.ReviewCount, w.Product.IsActive),
                w.CreatedAt))
            .ToListAsync(ct);
        return Ok(items);
    }

    [HttpPost("{productId:int}")]
    public async Task<IActionResult> Add(int productId, CancellationToken ct)
    {
        var userId = GetUserId();
        var exists = await _db.WishlistItems.AnyAsync(w => w.UserId == userId && w.ProductId == productId, ct);
        if (exists) return Ok();

        var productExists = await _db.Products.AnyAsync(p => p.Id == productId, ct);
        if (!productExists) return NotFound("Product not found.");

        _db.WishlistItems.Add(new WishlistItem { UserId = userId, ProductId = productId });
        await _db.SaveChangesAsync(ct);
        return Ok();
    }

    [HttpDelete("{productId:int}")]
    public async Task<IActionResult> Remove(int productId, CancellationToken ct)
    {
        var userId = GetUserId();
        var item = await _db.WishlistItems.FirstOrDefaultAsync(w => w.UserId == userId && w.ProductId == productId, ct);
        if (item is null) return NotFound();
        _db.WishlistItems.Remove(item);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private int GetUserId() => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;
}
