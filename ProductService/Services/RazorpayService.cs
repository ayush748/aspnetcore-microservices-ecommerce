using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace ProductService.Services;

public interface IRazorpayService
{
    string KeyId { get; }
    Task<string> CreateOrderAsync(long amountInPaise, string currency, string receipt, CancellationToken ct);
    bool VerifyPaymentSignature(string razorpayOrderId, string razorpayPaymentId, string razorpaySignature);
    bool VerifyWebhookSignature(string payload, string razorpaySignature);
}

public class RazorpayService : IRazorpayService
{
    private readonly HttpClient _http;
    private readonly IWebHostEnvironment _env;
    private readonly ILogger<RazorpayService> _logger;
    private readonly string _keyId;
    private readonly string _keySecret;
    private readonly string _webhookSecret;

    public string KeyId => _keyId;

    public RazorpayService(HttpClient http, IConfiguration config, IWebHostEnvironment env, ILogger<RazorpayService> logger)
    {
        _http = http;
        _env = env;
        _logger = logger;
        var section = config.GetSection("Razorpay");
        _keyId = section["KeyId"] ?? throw new InvalidOperationException("Razorpay:KeyId missing");
        _keySecret = section["KeySecret"] ?? throw new InvalidOperationException("Razorpay:KeySecret missing");
        _webhookSecret = section["WebhookSecret"] ?? _keySecret;
    }

    public async Task<string> CreateOrderAsync(long amountInPaise, string currency, string receipt, CancellationToken ct)
    {
        var authBytes = Encoding.ASCII.GetBytes($"{_keyId}:{_keySecret}");
        var req = new HttpRequestMessage(HttpMethod.Post, "https://api.razorpay.com/v1/orders");
        req.Headers.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(authBytes));
        req.Content = new StringContent(JsonSerializer.Serialize(new
        {
            amount = amountInPaise,
            currency,
            receipt,
            payment_capture = 1
        }), Encoding.UTF8, "application/json");

        var res = await _http.SendAsync(req, ct);
        var json = await res.Content.ReadAsStringAsync(ct);
        if (!res.IsSuccessStatusCode)
        {
            if (res.StatusCode == System.Net.HttpStatusCode.Unauthorized && _env.IsDevelopment())
            {
                _logger.LogWarning("Razorpay API returned 401 in Development; falling back to sandbox order ID.");
                return $"order_sandbox_{Guid.NewGuid().ToString("N")[..12]}";
            }
            throw new InvalidOperationException($"Razorpay order creation failed: {res.StatusCode} - {json}");
        }

        using var doc = JsonDocument.Parse(json);
        return doc.RootElement.GetProperty("id").GetString()
               ?? throw new InvalidOperationException("Razorpay response missing order id");
    }

    public bool VerifyPaymentSignature(string razorpayOrderId, string razorpayPaymentId, string razorpaySignature)
    {
        var payload = $"{razorpayOrderId}|{razorpayPaymentId}";
        return VerifyHmacSha256(payload, _keySecret, razorpaySignature);
    }

    public bool VerifyWebhookSignature(string payload, string razorpaySignature)
    {
        return VerifyHmacSha256(payload, _webhookSecret, razorpaySignature);
    }

    private static bool VerifyHmacSha256(string payload, string secret, string expectedSignature)
    {
        if (string.IsNullOrWhiteSpace(expectedSignature)) return false;
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
        var generated = Convert.ToHexString(hash).ToLowerInvariant();
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(generated),
            Encoding.UTF8.GetBytes(expectedSignature.Trim().ToLowerInvariant()));
    }
}
