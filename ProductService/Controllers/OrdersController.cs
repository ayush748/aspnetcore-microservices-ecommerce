using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;
using ProductService.Services;
using Shared.Contracts.Orders;

namespace ProductService.Controllers;

[ApiController]
[Route("orders")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly ProductDbContext _db;
    private readonly IRazorpayService _razorpay;
    private readonly IUserClient _userClient;

    public OrdersController(ProductDbContext db, IRazorpayService razorpay, IUserClient userClient)
    {
        _db = db;
        _razorpay = razorpay;
        _userClient = userClient;
    }

    [HttpPost("checkout")]
    public async Task<ActionResult<CreateOrderResponse>> Checkout([FromBody] CreateOrderRequest req, CancellationToken ct)
    {
        if (req.Items is null || req.Items.Count == 0)
            return BadRequest("Cart cannot be empty.");

        if (string.IsNullOrWhiteSpace(req.ShippingAddress.FullName) ||
            string.IsNullOrWhiteSpace(req.ShippingAddress.AddressLine) ||
            string.IsNullOrWhiteSpace(req.ShippingAddress.City) ||
            string.IsNullOrWhiteSpace(req.ShippingAddress.PostalCode))
        {
            return BadRequest("Complete shipping address is required.");
        }

        var customerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
        var customerName = User.FindFirstValue("name") ?? req.ShippingAddress.FullName;
        var customerEmail = User.FindFirstValue(ClaimTypes.Email) ?? "customer@ecommerce.com";

        var setting = await _db.PlatformSettings.AsNoTracking()
            .FirstOrDefaultAsync(s => s.Key == "CommissionRatePercent", ct);
        var commissionRate = setting is not null && decimal.TryParse(setting.Value, out var r) ? r : 10m;

        var productIds = req.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products
            .Where(p => productIds.Contains(p.Id) && p.IsActive)
            .ToDictionaryAsync(p => p.Id, ct);

        var orderItems = new List<OrderItem>();
        decimal subTotal = 0m;
        decimal totalCommission = 0m;

        foreach (var item in req.Items)
        {
            if (item.Quantity <= 0) return BadRequest("Quantity must be greater than zero.");
            if (!products.TryGetValue(item.ProductId, out var product))
                return BadRequest($"Product #{item.ProductId} not found.");
            if (product.Quantity < item.Quantity)
                return BadRequest($"Insufficient stock for {product.Name}. Available: {product.Quantity}.");

            var lineTotal = product.Price * item.Quantity;
            var comm = Math.Round(lineTotal * (commissionRate / 100m), 2);
            var payout = lineTotal - comm;

            string sellerName = $"Seller #{product.CreatedByUserId}";
            try
            {
                var seller = await _userClient.GetUserAsync(product.CreatedByUserId, ct);
                if (seller is not null) sellerName = seller.StoreName ?? seller.Name;
            }
            catch { }

            orderItems.Add(new OrderItem
            {
                ProductId = product.Id,
                ProductName = product.Name,
                SellerId = product.CreatedByUserId,
                SellerName = sellerName,
                UnitPrice = product.Price,
                Quantity = item.Quantity,
                LineTotal = lineTotal,
                CommissionRate = commissionRate,
                CommissionAmount = comm,
                SellerPayout = payout,
                FulfillmentStatus = "Pending"
            });

            subTotal += lineTotal;
            totalCommission += comm;
        }

        var shippingFee = subTotal >= 999m ? 0m : 49m;
        var totalAmount = subTotal + shippingFee;
        var amountInPaise = (long)Math.Round(totalAmount * 100m);
        var orderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";

        var razorpayOrderId = await _razorpay.CreateOrderAsync(amountInPaise, "INR", orderNumber, ct);

        var order = new Order
        {
            OrderNumber = orderNumber,
            CustomerId = customerId,
            CustomerName = customerName,
            CustomerEmail = customerEmail,
            ShippingFullName = req.ShippingAddress.FullName.Trim(),
            ShippingPhone = req.ShippingAddress.Phone.Trim(),
            ShippingAddressLine = req.ShippingAddress.AddressLine.Trim(),
            ShippingCity = req.ShippingAddress.City.Trim(),
            ShippingState = req.ShippingAddress.State.Trim(),
            ShippingPostalCode = req.ShippingAddress.PostalCode.Trim(),
            ShippingCountry = req.ShippingAddress.Country.Trim(),
            SubTotal = subTotal,
            ShippingFee = shippingFee,
            CommissionAmount = totalCommission,
            TotalAmount = totalAmount,
            Currency = "INR",
            Status = "Pending",
            RazorpayOrderId = razorpayOrderId,
            EstimatedDelivery = DateTime.UtcNow.AddDays(3),
            Items = orderItems
        };

        _db.Orders.Add(order);
        await _db.SaveChangesAsync(ct);

        return Ok(new CreateOrderResponse(
            order.Id,
            order.OrderNumber,
            razorpayOrderId,
            _razorpay.KeyId,
            amountInPaise,
            "INR",
            totalAmount
        ));
    }

    [HttpGet("my")]
    public async Task<ActionResult<IEnumerable<OrderDto>>> GetMyOrders(CancellationToken ct)
    {
        var customerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
        var orders = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.CustomerId == customerId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);
        return Ok(orders.Select(ToDto));
    }

    [HttpGet("seller")]
    [Authorize(Roles = "Seller,Admin")]
    public async Task<ActionResult<IEnumerable<OrderDto>>> GetSellerOrders(CancellationToken ct)
    {
        var sellerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
        var orders = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.Items.Any(i => i.SellerId == sellerId))
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);

        return Ok(orders.Select(o =>
        {
            var dto = ToDto(o);
            return dto with { Items = dto.Items.Where(i => i.SellerId == sellerId).ToList() };
        }));
    }

    [HttpGet("seller/analytics")]
    [Authorize(Roles = "Seller,Admin")]
    public async Task<ActionResult<SellerAnalyticsDto>> GetSellerAnalytics(CancellationToken ct)
    {
        var sellerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
        var paidStatuses = new[] { "Paid", "Packed", "Shipped", "OutForDelivery", "Delivered" };

        var sellerItems = await _db.OrderItems.AsNoTracking()
            .Include(i => i.Order)
            .Where(i => i.SellerId == sellerId && i.Order != null && paidStatuses.Contains(i.Order.Status))
            .ToListAsync(ct);

        var myProducts = await _db.Products.AsNoTracking()
            .Where(p => p.CreatedByUserId == sellerId)
            .ToListAsync(ct);

        return Ok(new SellerAnalyticsDto(
            GrossRevenue: sellerItems.Sum(i => i.LineTotal),
            TotalCommission: sellerItems.Sum(i => i.CommissionAmount),
            NetPayout: sellerItems.Sum(i => i.SellerPayout),
            TotalOrders: sellerItems.Select(i => i.OrderId).Distinct().Count(),
            TotalUnitsSold: sellerItems.Sum(i => i.Quantity),
            ActiveProducts: myProducts.Count(p => p.IsActive),
            LowStockProducts: myProducts.Count(p => p.Quantity <= 10)
        ));
    }

    [HttpPut("{id:int}/status")]
    [Authorize(Roles = "Seller,Admin")]
    public async Task<ActionResult<OrderDto>> UpdateStatus(int id, [FromBody] UpdateOrderStatusRequest req, CancellationToken ct)
    {
        var validStatuses = new[] { "Pending", "Paid", "Packed", "Shipped", "OutForDelivery", "Delivered", "Cancelled" };
        if (!validStatuses.Contains(req.Status))
            return BadRequest("Invalid order status.");

        var order = await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id, ct);
        if (order is null) return NotFound();

        if (!User.IsInRole("Admin"))
        {
            var sellerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
            if (!order.Items.Any(i => i.SellerId == sellerId)) return Forbid();
        }

        order.Status = req.Status;
        if (!string.IsNullOrWhiteSpace(req.TrackingNumber))
            order.TrackingNumber = req.TrackingNumber.Trim();
        else if (string.IsNullOrWhiteSpace(order.TrackingNumber) && req.Status is "Shipped" or "OutForDelivery")
            order.TrackingNumber = $"TRK-{order.Id:D6}-{Random.Shared.Next(1000, 9999)}";

        order.UpdatedAt = DateTime.UtcNow;
        foreach (var item in order.Items)
            item.FulfillmentStatus = req.Status;

        await _db.SaveChangesAsync(ct);
        return Ok(ToDto(order));
    }

    [HttpPost("{id:int}/return")]
    public async Task<ActionResult<ReturnRequestDto>> RequestReturn(int id, [FromBody] ReturnRequestCreateDto dto, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(dto.Reason))
            return BadRequest("Return reason is required.");

        var customerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
        var order = await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id && o.CustomerId == customerId, ct);
        if (order is null) return NotFound("Order not found.");

        var item = order.Items.FirstOrDefault(i => i.Id == dto.OrderItemId);
        if (item is null) return BadRequest("Order item not found.");

        var rr = new ReturnRequest
        {
            OrderId = order.Id,
            OrderItemId = item.Id,
            CustomerId = customerId,
            CustomerName = order.CustomerName,
            Reason = dto.Reason.Trim(),
            Status = "Requested"
        };

        _db.ReturnRequests.Add(rr);
        await _db.SaveChangesAsync(ct);

        return Ok(new ReturnRequestDto(
            rr.Id, rr.OrderId, order.OrderNumber, rr.OrderItemId, item.ProductName,
            rr.CustomerId, rr.CustomerName, rr.Reason, rr.Status, rr.AdminNote, rr.CreatedAt));
    }

    [HttpGet("returns")]
    public async Task<ActionResult<IEnumerable<ReturnRequestDto>>> GetReturns(CancellationToken ct)
    {
        var query = _db.ReturnRequests.AsNoTracking()
            .Include(r => r.Order)
            .Include(r => r.OrderItem)
            .AsQueryable();

        if (!User.IsInRole("Admin"))
        {
            var customerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : 0;
            query = query.Where(r => r.CustomerId == customerId);
        }

        var list = await query.OrderByDescending(r => r.CreatedAt).ToListAsync(ct);
        return Ok(list.Select(r => new ReturnRequestDto(
            r.Id, r.OrderId, r.Order?.OrderNumber ?? "", r.OrderItemId,
            r.OrderItem?.ProductName ?? "", r.CustomerId, r.CustomerName,
            r.Reason, r.Status, r.AdminNote, r.CreatedAt)));
    }

    [HttpPut("returns/{returnId:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ResolveReturn(int returnId, [FromBody] ResolveReturnDto dto, CancellationToken ct)
    {
        var valid = new[] { "Requested", "Approved", "Rejected", "Refunded" };
        if (!valid.Contains(dto.Status)) return BadRequest("Invalid return status.");

        var rr = await _db.ReturnRequests.FindAsync(new object?[] { returnId }, ct);
        if (rr is null) return NotFound();

        rr.Status = dto.Status;
        rr.AdminNote = dto.AdminNote?.Trim();
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    public static OrderDto ToDto(Order o) => new(
        o.Id, o.OrderNumber, o.CustomerId, o.CustomerName, o.CustomerEmail,
        o.Status, o.SubTotal, o.ShippingFee, o.CommissionAmount, o.TotalAmount, o.Currency,
        o.RazorpayOrderId, o.RazorpayPaymentId, o.TrackingNumber, o.EstimatedDelivery,
        new ShippingAddressDto(
            o.ShippingFullName, o.ShippingPhone, o.ShippingAddressLine,
            o.ShippingCity, o.ShippingState, o.ShippingPostalCode, o.ShippingCountry),
        o.Items.Select(i => new OrderItemDto(
            i.Id, i.ProductId, i.ProductName, i.SellerId, i.SellerName,
            i.UnitPrice, i.Quantity, i.LineTotal, i.CommissionAmount, i.SellerPayout, i.FulfillmentStatus)).ToList(),
        o.CreatedAt
    );
}
