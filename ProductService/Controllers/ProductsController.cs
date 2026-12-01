using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;
using ProductService.Services;
using Shared.Contracts.Products;
using Shared.Contracts.Users;

namespace ProductService.Controllers;

[ApiController]
[Route("products")]
public class ProductsController : ControllerBase
{
    private readonly ProductDbContext _db;
    private readonly IUserClient _userClient;
    private readonly ICloudinaryService _cloudinary;

    public ProductsController(ProductDbContext db, IUserClient userClient, ICloudinaryService cloudinary)
    {
        _db = db;
        _userClient = userClient;
        _cloudinary = cloudinary;
    }

    [HttpPost("upload-image")]
    [Authorize(Roles = "Seller,Admin")]
    public async Task<ActionResult<object>> UploadImage(
        IFormFile file,
        [FromForm] string? cloudName,
        CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            return BadRequest("No image file uploaded.");
        if (!file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
            return BadRequest("Only image files are allowed.");
        if (file.Length > 10 * 1024 * 1024)
            return BadRequest("Image must be 10MB or smaller.");

        var imageUrl = await _cloudinary.UploadImageAsync(file, cloudName, ct);
        return Ok(new { imageUrl });
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<ProductDto>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] decimal? minPrice,
        [FromQuery] decimal? maxPrice,
        [FromQuery] double? minRating,
        [FromQuery] bool? inStock,
        [FromQuery] int? sellerId,
        [FromQuery] string? sort,
        CancellationToken ct)
    {
        var query = _db.Products.AsNoTracking().Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(p =>
                p.Name.ToLower().Contains(term) ||
                p.Brand.ToLower().Contains(term) ||
                p.Category.ToLower().Contains(term) ||
                p.Description.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(category) && !category.Equals("All", StringComparison.OrdinalIgnoreCase))
            query = query.Where(p => p.Category == category);

        if (minPrice.HasValue) query = query.Where(p => p.Price >= minPrice.Value);
        if (maxPrice.HasValue) query = query.Where(p => p.Price <= maxPrice.Value);
        if (minRating.HasValue) query = query.Where(p => p.AverageRating >= minRating.Value);
        if (inStock == true) query = query.Where(p => p.Quantity > 0);
        if (sellerId.HasValue) query = query.Where(p => p.CreatedByUserId == sellerId.Value);

        query = sort switch
        {
            "price_asc" => query.OrderBy(p => p.Price),
            "price_desc" => query.OrderByDescending(p => p.Price),
            "rating" => query.OrderByDescending(p => p.AverageRating),
            "newest" => query.OrderByDescending(p => p.CreatedAt),
            _ => query.OrderByDescending(p => p.AverageRating).ThenBy(p => p.Id)
        };

        var data = await query.ToListAsync(ct);
        var result = new List<ProductDto>(data.Count);
        foreach (var p in data)
        {
            UserBriefDto? creator = null;
            try { creator = await _userClient.GetUserAsync(p.CreatedByUserId, ct); } catch { }
            result.Add(ToDto(p, creator));
        }
        return Ok(result);
    }

    [HttpGet("categories")]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<string>>> GetCategories(CancellationToken ct)
    {
        var categories = await _db.Products.AsNoTracking()
            .Where(p => p.IsActive)
            .Select(p => p.Category)
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync(ct);
        return Ok(categories);
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<ActionResult<ProductDto>> GetById(int id, CancellationToken ct)
    {
        var p = await _db.Products.FindAsync(new object?[] { id }, ct);
        if (p is null) return NotFound();
        UserBriefDto? creator = null;
        try { creator = await _userClient.GetUserAsync(p.CreatedByUserId, ct); } catch { }
        return Ok(ToDto(p, creator));
    }

    [HttpGet("{id:int}/recommendations")]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<ProductDto>>> GetRecommendations(int id, CancellationToken ct)
    {
        var current = await _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct);
        var query = _db.Products.AsNoTracking().Where(p => p.IsActive && p.Id != id && p.Quantity > 0);

        if (current is not null)
        {
            var sameCat = await query.Where(p => p.Category == current.Category)
                .OrderByDescending(p => p.AverageRating)
                .Take(4)
                .ToListAsync(ct);
            if (sameCat.Count >= 4)
                return Ok(sameCat.Select(p => ToDto(p, null)));

            var others = await query.Where(p => p.Category != current.Category)
                .OrderByDescending(p => p.AverageRating)
                .Take(4 - sameCat.Count)
                .ToListAsync(ct);
            return Ok(sameCat.Concat(others).Select(p => ToDto(p, null)));
        }

        var top = await query.OrderByDescending(p => p.AverageRating).Take(4).ToListAsync(ct);
        return Ok(top.Select(p => ToDto(p, null)));
    }

    [HttpPost]
    [Authorize(Roles = "Seller,Admin")]
    public async Task<ActionResult<ProductDto>> Create(ProductCreateDto dto, CancellationToken ct)
    {
        var currentUserId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : dto.CreatedByUserId;
        var sellerId = User.IsInRole("Admin") && dto.CreatedByUserId > 0 ? dto.CreatedByUserId : currentUserId;

        var p = new Product
        {
            Name = dto.Name.Trim(),
            Price = dto.Price,
            Quantity = dto.Quantity,
            CreatedByUserId = sellerId,
            Category = string.IsNullOrWhiteSpace(dto.Category) ? "Electronics" : dto.Category.Trim(),
            Brand = string.IsNullOrWhiteSpace(dto.Brand) ? "Generic" : dto.Brand.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            ImageUrl = dto.ImageUrl?.Trim() ?? string.Empty
        };
        _db.Products.Add(p);
        await _db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(GetById), new { id = p.Id }, ToDto(p, null));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Seller,Admin")]
    public async Task<IActionResult> Update(int id, ProductUpdateDto dto, CancellationToken ct)
    {
        var p = await _db.Products.FindAsync(new object?[] { id }, ct);
        if (p is null) return NotFound();

        if (!User.IsInRole("Admin"))
        {
            var currentUserId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
            if (p.CreatedByUserId != currentUserId) return Forbid();
        }

        p.Name = dto.Name.Trim();
        p.Price = dto.Price;
        p.Quantity = dto.Quantity;
        if (!string.IsNullOrWhiteSpace(dto.Category)) p.Category = dto.Category.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Brand)) p.Brand = dto.Brand.Trim();
        if (dto.Description is not null) p.Description = dto.Description.Trim();
        if (dto.ImageUrl is not null) p.ImageUrl = dto.ImageUrl.Trim();
        if (dto.IsActive.HasValue) p.IsActive = dto.IsActive.Value;

        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Seller,Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var p = await _db.Products.FindAsync(new object?[] { id }, ct);
        if (p is null) return NotFound();

        if (!User.IsInRole("Admin"))
        {
            var currentUserId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
            if (p.CreatedByUserId != currentUserId) return Forbid();
        }

        _db.Products.Remove(p);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("{id:int}/reviews")]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<ReviewDto>>> GetReviews(int id, CancellationToken ct)
    {
        var reviews = await _db.ProductReviews.AsNoTracking()
            .Where(r => r.ProductId == id)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReviewDto(r.Id, r.ProductId, r.UserId, r.UserName, r.Rating, r.Comment, r.CreatedAt))
            .ToListAsync(ct);
        return Ok(reviews);
    }

    [HttpPost("{id:int}/reviews")]
    [Authorize]
    public async Task<ActionResult<ReviewDto>> AddReview(int id, [FromBody] ReviewCreateDto dto, CancellationToken ct)
    {
        var product = await _db.Products.FindAsync(new object?[] { id }, ct);
        if (product is null) return NotFound("Product not found.");

        if (dto.Rating < 1 || dto.Rating > 5)
            return BadRequest("Rating must be between 1 and 5.");

        var userId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
        var userName = User.FindFirstValue("name") ?? User.FindFirstValue(ClaimTypes.Email) ?? "Customer";

        var review = new ProductReview
        {
            ProductId = id,
            UserId = userId,
            UserName = userName,
            Rating = dto.Rating,
            Comment = dto.Comment?.Trim() ?? string.Empty
        };

        _db.ProductReviews.Add(review);
        await _db.SaveChangesAsync(ct);

        var stats = await _db.ProductReviews.AsNoTracking()
            .Where(r => r.ProductId == id)
            .GroupBy(r => r.ProductId)
            .Select(g => new { Avg = g.Average(x => x.Rating), Count = g.Count() })
            .FirstOrDefaultAsync(ct);

        if (stats is not null)
        {
            product.AverageRating = Math.Round(stats.Avg, 1);
            product.ReviewCount = stats.Count;
            await _db.SaveChangesAsync(ct);
        }

        return Ok(new ReviewDto(review.Id, review.ProductId, review.UserId, review.UserName, review.Rating, review.Comment, review.CreatedAt));
    }

    private static ProductDto ToDto(Product p, UserBriefDto? creator) =>
        new(p.Id, p.Name, p.Price, p.Quantity, p.CreatedByUserId, creator, p.Category, p.Brand, p.Description, p.ImageUrl, p.AverageRating, p.ReviewCount, p.IsActive);
}
