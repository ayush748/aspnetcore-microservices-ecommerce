using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;
using Shared.Contracts.Orders;

namespace ProductService.Controllers;

[ApiController]
[Route("admin")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly ProductDbContext _db;
    public AdminController(ProductDbContext db) => _db = db;

    [HttpGet("analytics")]
    public async Task<ActionResult<AdminAnalyticsDto>> GetAnalytics(CancellationToken ct)
    {
        var paidStatuses = new[] { "Paid", "Packed", "Shipped", "OutForDelivery", "Delivered" };
        var orders = await _db.Orders.AsNoTracking().ToListAsync(ct);
        var paidOrders = orders.Where(o => paidStatuses.Contains(o.Status)).ToList();
        var pendingReturns = await _db.ReturnRequests.CountAsync(r => r.Status == "Requested", ct);
        var rate = await GetCommissionRateAsync(ct);

        return Ok(new AdminAnalyticsDto(
            TotalGmv: paidOrders.Sum(o => o.TotalAmount),
            TotalCommissionRevenue: paidOrders.Sum(o => o.CommissionAmount),
            TotalOrders: orders.Count,
            PaidOrders: paidOrders.Count,
            PendingReturns: pendingReturns,
            CommissionRatePercent: rate
        ));
    }

    [HttpGet("orders")]
    public async Task<ActionResult<IEnumerable<OrderDto>>> GetAllOrders(CancellationToken ct)
    {
        var orders = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);
        return Ok(orders.Select(OrdersController.ToDto));
    }

    [HttpGet("commissions")]
    public async Task<ActionResult<CommissionConfigDto>> GetCommission(CancellationToken ct)
        => Ok(new CommissionConfigDto(await GetCommissionRateAsync(ct)));

    [HttpPut("commissions")]
    public async Task<ActionResult<CommissionConfigDto>> UpdateCommission([FromBody] CommissionConfigDto dto, CancellationToken ct)
    {
        if (dto.CommissionRatePercent < 0 || dto.CommissionRatePercent > 50)
            return BadRequest("Commission rate must be between 0% and 50%.");

        var setting = await _db.PlatformSettings.FirstOrDefaultAsync(s => s.Key == "CommissionRatePercent", ct);
        if (setting is null)
        {
            _db.PlatformSettings.Add(new PlatformSetting
            {
                Key = "CommissionRatePercent",
                Value = dto.CommissionRatePercent.ToString("0.##")
            });
        }
        else
        {
            setting.Value = dto.CommissionRatePercent.ToString("0.##");
        }

        await _db.SaveChangesAsync(ct);
        return Ok(dto);
    }

    private async Task<decimal> GetCommissionRateAsync(CancellationToken ct)
    {
        var setting = await _db.PlatformSettings.AsNoTracking()
            .FirstOrDefaultAsync(s => s.Key == "CommissionRatePercent", ct);
        return setting is not null && decimal.TryParse(setting.Value, out var r) ? r : 10m;
    }
}
