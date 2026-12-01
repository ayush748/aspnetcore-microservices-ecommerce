using Shared.Contracts.Users;

namespace Shared.Contracts.Products;

public record ProductCreateDto(
    string Name,
    decimal Price,
    int Quantity,
    int CreatedByUserId,
    string Category = "Electronics",
    string Brand = "Generic",
    string Description = "",
    string ImageUrl = ""
);

public record ProductUpdateDto(
    string Name,
    decimal Price,
    int Quantity,
    string? Category = null,
    string? Brand = null,
    string? Description = null,
    string? ImageUrl = null,
    bool? IsActive = null
);

public record ProductDto(
    int Id,
    string Name,
    decimal Price,
    int Quantity,
    int CreatedByUserId,
    UserBriefDto? CreatedBy,
    string Category = "Electronics",
    string Brand = "Generic",
    string Description = "",
    string ImageUrl = "",
    double AverageRating = 0,
    int ReviewCount = 0,
    bool IsActive = true
);

public record ReviewCreateDto(int Rating, string Comment);
public record ReviewDto(int Id, int ProductId, int UserId, string UserName, int Rating, string Comment, DateTime CreatedAt);
public record WishlistItemDto(int Id, int ProductId, ProductDto Product, DateTime CreatedAt);
