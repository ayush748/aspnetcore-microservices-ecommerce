namespace Shared.Contracts.Users;

public record UserCreateDto(string Name, string Email);
public record UserUpdateDto(string Name, string Email);
public record UserDto(int Id, string Name, string Email, string Role = "Customer", string? StoreName = null, bool IsSellerApproved = false, string? Phone = null, string? DefaultAddress = null);
public record UserBriefDto(int Id, string Name, string Email, string? StoreName = null);

public record TokenRequest(string Name, string Email);
public record TokenResponse(string access_token, long expires_in);

public record RegisterRequest(string Name, string Email, string Password, string Role = "Customer", string? StoreName = null);
public record LoginRequest(string Email, string Password);
public record AuthResponse(string AccessToken, long ExpiresIn, UserDto User);
public record UpdateProfileRequest(string Name, string? Phone, string? DefaultAddress, string? StoreName);
public record SellerApprovalDto(bool IsApproved);
public record UpdateRoleDto(string Role);
