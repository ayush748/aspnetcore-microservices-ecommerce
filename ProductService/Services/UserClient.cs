using System.Net.Http.Headers;
using System.Net.Http.Json;
using Polly;
using Polly.Extensions.Http;
using Shared.Contracts.Users;

namespace ProductService.Services;

public interface IUserClient
{
    Task<UserBriefDto?> GetUserAsync(int userId, CancellationToken ct);
}

public class UserClient : IUserClient
{
    private readonly HttpClient _http;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public UserClient(HttpClient http, IHttpContextAccessor httpContextAccessor)
    {
        _http = http;
        _httpContextAccessor = httpContextAccessor;
    }

    public async Task<UserBriefDto?> GetUserAsync(int userId, CancellationToken ct)
    {
        var req = new HttpRequestMessage(HttpMethod.Get, $"/users/{userId}");
        var authHeader = _httpContextAccessor.HttpContext?.Request.Headers.Authorization.ToString();
        if (!string.IsNullOrWhiteSpace(authHeader) && AuthenticationHeaderValue.TryParse(authHeader, out var parsed))
        {
            req.Headers.Authorization = parsed;
        }

        var res = await _http.SendAsync(req, ct);
        if (!res.IsSuccessStatusCode) return null;
        return await res.Content.ReadFromJsonAsync<UserBriefDto>(cancellationToken: ct);
    }

    public static IAsyncPolicy<HttpResponseMessage> GetRetryPolicy() =>
        HttpPolicyExtensions
            .HandleTransientHttpError()
            .OrResult(msg => (int)msg.StatusCode == 429)
            .WaitAndRetryAsync(3, retry => TimeSpan.FromMilliseconds(200 * (retry + 1)));
}
