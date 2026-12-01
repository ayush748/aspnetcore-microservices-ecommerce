namespace Shared.Contracts.Orders;

public record CartItemRequest(int ProductId, int Quantity);

public record ShippingAddressDto(
    string FullName,
    string Phone,
    string AddressLine,
    string City,
    string State,
    string PostalCode,
    string Country = "India"
);

public record CreateOrderRequest(List<CartItemRequest> Items, ShippingAddressDto ShippingAddress);

public record CreateOrderResponse(
    int OrderId,
    string OrderNumber,
    string RazorpayOrderId,
    string RazorpayKeyId,
    long AmountInPaise,
    string Currency,
    decimal TotalAmount
);

public record VerifyPaymentRequest(
    int OrderId,
    string RazorpayOrderId,
    string RazorpayPaymentId,
    string RazorpaySignature
);

public record OrderItemDto(
    int Id,
    int ProductId,
    string ProductName,
    int SellerId,
    string SellerName,
    decimal UnitPrice,
    int Quantity,
    decimal LineTotal,
    decimal CommissionAmount,
    decimal SellerPayout,
    string FulfillmentStatus
);

public record OrderDto(
    int Id,
    string OrderNumber,
    int CustomerId,
    string CustomerName,
    string CustomerEmail,
    string Status,
    decimal SubTotal,
    decimal ShippingFee,
    decimal CommissionAmount,
    decimal TotalAmount,
    string Currency,
    string? RazorpayOrderId,
    string? RazorpayPaymentId,
    string? TrackingNumber,
    DateTime? EstimatedDelivery,
    ShippingAddressDto ShippingAddress,
    List<OrderItemDto> Items,
    DateTime CreatedAt
);

public record UpdateOrderStatusRequest(string Status, string? TrackingNumber = null);

public record ReturnRequestCreateDto(int OrderItemId, string Reason);
public record ReturnRequestDto(
    int Id,
    int OrderId,
    string OrderNumber,
    int OrderItemId,
    string ProductName,
    int CustomerId,
    string CustomerName,
    string Reason,
    string Status,
    string? AdminNote,
    DateTime CreatedAt
);
public record ResolveReturnDto(string Status, string? AdminNote);

public record SellerAnalyticsDto(
    decimal GrossRevenue,
    decimal TotalCommission,
    decimal NetPayout,
    int TotalOrders,
    int TotalUnitsSold,
    int ActiveProducts,
    int LowStockProducts
);

public record AdminAnalyticsDto(
    decimal TotalGmv,
    decimal TotalCommissionRevenue,
    int TotalOrders,
    int PaidOrders,
    int PendingReturns,
    decimal CommissionRatePercent
);

public record CommissionConfigDto(decimal CommissionRatePercent);
