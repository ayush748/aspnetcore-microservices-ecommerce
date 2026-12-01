using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using ProductService.Data;
using ProductService.Models;
using ProductService.Services;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((ctx, lc) => lc.ReadFrom.Configuration(ctx.Configuration).WriteTo.Console());

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddHttpContextAccessor();

builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "ProductService", Version = "v1" });
    var jwtScheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Enter: Bearer {token}",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = JwtBearerDefaults.AuthenticationScheme }
    };
    c.AddSecurityDefinition(jwtScheme.Reference.Id, jwtScheme);
    c.AddSecurityRequirement(new OpenApiSecurityRequirement { { jwtScheme, Array.Empty<string>() } });
});

builder.Services.AddDbContext<ProductDbContext>(opts =>
    opts.UseSqlServer(builder.Configuration.GetConnectionString("Default")));

var jwt = builder.Configuration.GetSection("Jwt");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateIssuerSigningKey = true,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,
            RequireSignedTokens = true,
            ValidIssuer = jwt["Issuer"],
            ValidAudience = jwt["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["Key"]!))
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddHttpClient<IUserClient, UserClient>(client =>
{
    client.BaseAddress = new Uri(builder.Configuration["Services:UserServiceBaseUrl"]!);
})
.AddPolicyHandler(UserClient.GetRetryPolicy());

builder.Services.AddHttpClient<IRazorpayService, RazorpayService>();
builder.Services.AddHttpClient<ICloudinaryService, CloudinaryService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ProductDbContext>();
    db.Database.EnsureCreated();

    if (!db.PlatformSettings.Any(s => s.Key == "CommissionRatePercent"))
    {
        db.PlatformSettings.Add(new PlatformSetting { Key = "CommissionRatePercent", Value = "10" });
        db.SaveChanges();
    }

    if (!db.Products.Any())
    {
        db.Products.AddRange(
            new Product
            {
                Name = "Keychron K2 Wireless Mechanical Keyboard",
                Description = "75% compact RGB backlit wireless mechanical keyboard with hot-swappable tactile switches and Mac/Windows support.",
                Category = "Peripherals",
                Brand = "Keychron",
                ImageUrl = "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
                Price = 4999m,
                Quantity = 45,
                CreatedByUserId = 1,
                AverageRating = 4.8,
                ReviewCount = 128
            },
            new Product
            {
                Name = "Logitech MX Master 3S Wireless Mouse",
                Description = "Ultra-fast MagSpeed electromagnetic scrolling, 8K DPI track-on-glass sensor, and quiet clicks.",
                Category = "Accessories",
                Brand = "Logitech",
                ImageUrl = "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80",
                Price = 8499m,
                Quantity = 32,
                CreatedByUserId = 2,
                AverageRating = 4.9,
                ReviewCount = 214
            },
            new Product
            {
                Name = "Sony WH-1000XM5 Noise Cancelling Headphones",
                Description = "Industry-leading ANC with 8 microphones, 30-hour battery life, and multipoint Bluetooth.",
                Category = "Audio",
                Brand = "Sony",
                ImageUrl = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
                Price = 24990m,
                Quantity = 18,
                CreatedByUserId = 1,
                AverageRating = 4.7,
                ReviewCount = 96
            },
            new Product
            {
                Name = "LG UltraGear 27-inch QHD 144Hz Gaming Monitor",
                Description = "2560x1440 IPS display, 1ms GtG response time, HDR10, and NVIDIA G-SYNC compatibility.",
                Category = "Displays",
                Brand = "LG",
                ImageUrl = "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80",
                Price = 22999m,
                Quantity = 12,
                CreatedByUserId = 1,
                AverageRating = 4.6,
                ReviewCount = 64
            },
            new Product
            {
                Name = "Apple MacBook Air M3 13-inch (16GB / 512GB)",
                Description = "Supercharged by the M3 chip with Liquid Retina display, MagSafe 3, and all-day battery life.",
                Category = "Computers",
                Brand = "Apple",
                ImageUrl = "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
                Price = 114900m,
                Quantity = 8,
                CreatedByUserId = 2,
                AverageRating = 4.9,
                ReviewCount = 310
            },
            new Product
            {
                Name = "Anker 7-in-1 USB-C Hub with 100W PD",
                Description = "4K HDMI, 2x USB-A 3.0, SD/microSD card reader, and 100W Power Delivery pass-through charging.",
                Category = "Accessories",
                Brand = "Anker",
                ImageUrl = "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=800&q=80",
                Price = 2499m,
                Quantity = 85,
                CreatedByUserId = 2,
                AverageRating = 4.5,
                ReviewCount = 189
            },
            new Product
            {
                Name = "Samsung T7 Shield 1TB Portable SSD",
                Description = "IP65 water and dust resistant rugged external SSD with up to 1,050 MB/s transfer speeds.",
                Category = "Storage",
                Brand = "Samsung",
                ImageUrl = "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80",
                Price = 8999m,
                Quantity = 27,
                CreatedByUserId = 1,
                AverageRating = 4.8,
                ReviewCount = 142
            },
            new Product
            {
                Name = "Bose QuietComfort Ultra Earbuds",
                Description = "Breakthrough spatial audio, world-class noise cancellation, and custom-tune sound.",
                Category = "Audio",
                Brand = "Bose",
                ImageUrl = "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
                Price = 19999m,
                Quantity = 6,
                CreatedByUserId = 2,
                AverageRating = 4.6,
                ReviewCount = 53
            }
        );
        db.SaveChanges();
    }
}

app.UseStaticFiles();
app.UseSwagger();
app.UseSwaggerUI();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
