using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Services;
using Shared.Contracts.Orders;

namespace ProductService.Controllers;

[ApiController]
[Route("payments")]
public class PaymentsController : ControllerBase
{
    private readonly ProductDbContext _db;
    private readonly IRazorpayService _razorpay;
    private readonly IWebHostEnvironment _env;
    private readonly ILogger<PaymentsController> _logger;

    public PaymentsController(ProductDbContext db, IRazorpayService razorpay, IWebHostEnvironment env, ILogger<PaymentsController> logger)
    {
        _db = db;
        _razorpay = razorpay;
        _env = env;
        _logger = logger;
    }

    [HttpPost("verify")]
    [Authorize]
    public async Task<ActionResult<OrderDto>> Verify([FromBody] VerifyPaymentRequest req, CancellationToken ct)
    {
        var customerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
        var order = await _db.Orders.Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == req.OrderId && o.CustomerId == customerId, ct);

        if (order is null) return NotFound("Order not found.");
        if (order.RazorpayOrderId != req.RazorpayOrderId)
            return BadRequest("Razorpay Order ID mismatch.");

        var isSandbox = _env.IsDevelopment() && req.RazorpayOrderId.StartsWith("order_sandbox_", StringComparison.Ordinal) && req.RazorpaySignature == "sandbox_verified";
        var isValid = isSandbox || _razorpay.VerifyPaymentSignature(req.RazorpayOrderId, req.RazorpayPaymentId, req.RazorpaySignature);
        if (!isValid)
            return BadRequest("Invalid Razorpay payment signature.");

        if (order.Status == "Pending")
        {
            await MarkOrderPaidAndDeductStockAsync(order, req.RazorpayPaymentId, req.RazorpaySignature, ct);
        }

        return Ok(OrdersController.ToDto(order));
    }

    [HttpPost("webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> Webhook(CancellationToken ct)
    {
        using var reader = new StreamReader(Request.Body);
        var payload = await reader.ReadToEndAsync(ct);
        var signature = Request.Headers["X-Razorpay-Signature"].ToString();

        if (!_razorpay.VerifyWebhookSignature(payload, signature))
        {
            _logger.LogWarning("Rejected Razorpay webhook with invalid signature.");
            return Unauthorized("Invalid webhook signature.");
        }

        using var doc = JsonDocument.Parse(payload);
        var evt = doc.RootElement.GetProperty("event").GetString();

        if (evt is "payment.captured" or "order.paid")
        {
            var paymentEntity = doc.RootElement.GetProperty("payload").GetProperty("payment").GetProperty("entity");
            var razorpayOrderId = paymentEntity.GetProperty("order_id").GetString();
            var razorpayPaymentId = paymentEntity.GetProperty("id").GetString();

            if (!string.IsNullOrWhiteSpace(razorpayOrderId))
            {
                var order = await _db.Orders.Include(o => o.Items)
                    .FirstOrDefaultAsync(o => o.RazorpayOrderId == razorpayOrderId, ct);

                if (order is not null && order.Status == "Pending")
                {
                    await MarkOrderPaidAndDeductStockAsync(order, razorpayPaymentId ?? "webhook", signature, ct);
                }
            }
        }
        else if (evt == "payment.failed")
        {
            var paymentEntity = doc.RootElement.GetProperty("payload").GetProperty("payment").GetProperty("entity");
            var razorpayOrderId = paymentEntity.GetProperty("order_id").GetString();
            if (!string.IsNullOrWhiteSpace(razorpayOrderId))
            {
                var order = await _db.Orders.FirstOrDefaultAsync(o => o.RazorpayOrderId == razorpayOrderId, ct);
                if (order is not null && order.Status == "Pending")
                {
                    order.Status = "Cancelled";
                    order.UpdatedAt = DateTime.UtcNow;
                    await _db.SaveChangesAsync(ct);
                }
            }
        }

        return Ok(new { received = true });
    }

    private async Task MarkOrderPaidAndDeductStockAsync(
        Models.Order order,
        string paymentId,
        string signature,
        CancellationToken ct)
    {
        order.Status = "Paid";
        order.RazorpayPaymentId = paymentId;
        order.RazorpaySignature = signature;
        order.TrackingNumber ??= $"TRK-{order.Id:D6}-{Random.Shared.Next(1000, 9999)}";
        order.UpdatedAt = DateTime.UtcNow;

        foreach (var item in order.Items)
        {
            item.FulfillmentStatus = "Paid";
            var product = await _db.Products.FindAsync(new object?[] { item.ProductId }, ct);
            if (product is not null)
            {
                product.Quantity = Math.Max(0, product.Quantity - item.Quantity);
            }
        }

        await _db.SaveChangesAsync(ct);
    }
}
