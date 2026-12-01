using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace ProductService.Services;

public interface ICloudinaryService
{
    Task<string> UploadImageAsync(IFormFile file, string? cloudNameOverride, CancellationToken ct);
}

public class CloudinaryService : ICloudinaryService
{
    private readonly HttpClient _http;
    private readonly IWebHostEnvironment _env;
    private readonly string _cloudName;
    private readonly string _apiKey;
    private readonly string _apiSecret;

    public CloudinaryService(HttpClient http, IConfiguration config, IWebHostEnvironment env)
    {
        _http = http;
        _env = env;
        var section = config.GetSection("Cloudinary");
        _cloudName = section["CloudName"] ?? string.Empty;
        _apiKey = section["ApiKey"] ?? string.Empty;
        _apiSecret = section["ApiSecret"] ?? string.Empty;
    }

    public async Task<string> UploadImageAsync(IFormFile file, string? cloudNameOverride, CancellationToken ct)
    {
        var cloudName = string.IsNullOrWhiteSpace(cloudNameOverride) ? _cloudName : cloudNameOverride.Trim();

        // If CloudName is configured, upload directly to Cloudinary using signed upload
        if (!string.IsNullOrWhiteSpace(cloudName) && !string.IsNullOrWhiteSpace(_apiKey) && !string.IsNullOrWhiteSpace(_apiSecret))
        {
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
            var toSign = $"folder=ecommerce_products&timestamp={timestamp}{_apiSecret}";
            var signatureBytes = SHA1.HashData(Encoding.UTF8.GetBytes(toSign));
            var signature = Convert.ToHexString(signatureBytes).ToLowerInvariant();

            using var form = new MultipartFormDataContent();
            await using var stream = file.OpenReadStream();
            var fileContent = new StreamContent(stream);
            fileContent.Headers.ContentType = new MediaTypeHeaderValue(file.ContentType);

            form.Add(fileContent, "file", file.FileName);
            form.Add(new StringContent(_apiKey), "api_key");
            form.Add(new StringContent(timestamp), "timestamp");
            form.Add(new StringContent("ecommerce_products"), "folder");
            form.Add(new StringContent(signature), "signature");

            var url = $"https://api.cloudinary.com/v1_1/{cloudName}/image/upload";
            var res = await _http.PostAsync(url, form, ct);
            var body = await res.Content.ReadAsStringAsync(ct);

            if (!res.IsSuccessStatusCode)
                throw new InvalidOperationException($"Cloudinary upload failed ({res.StatusCode}): {body}");

            using var doc = JsonDocument.Parse(body);
            return doc.RootElement.GetProperty("secure_url").GetString()
                   ?? throw new InvalidOperationException("Cloudinary response missing secure_url");
        }

        // Local fallback when CloudName is not yet set: save to wwwroot/uploads
        var uploadsDir = Path.Combine(_env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot"), "uploads");
        Directory.CreateDirectory(uploadsDir);
        var ext = Path.GetExtension(file.FileName);
        var fileName = $"{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(uploadsDir, fileName);

        await using (var fs = File.Create(fullPath))
        {
            await file.CopyToAsync(fs, ct);
        }

        return $"/api/uploads/{fileName}";
    }
}
