using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductService.Models;

public class Order
{
    public int Id { get; set; }
    [Required, MaxLength(40)]
    public string OrderNumber { get; set; } = string.Empty;

    public int CustomerId { get; set; }
    [Required, MaxLength(100)]
    public string CustomerName { get; set; } = string.Empty;
    [Required, MaxLength(200)]
    public string CustomerEmail { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string ShippingFullName { get; set; } = string.Empty;
    [Required, MaxLength(30)]
    public string ShippingPhone { get; set; } = string.Empty;
    [Required, MaxLength(300)]
    public string ShippingAddressLine { get; set; } = string.Empty;
    [Required, MaxLength(100)]
    public string ShippingCity { get; set; } = string.Empty;
    [Required, MaxLength(100)]
    public string ShippingState { get; set; } = string.Empty;
    [Required, MaxLength(20)]
    public string ShippingPostalCode { get; set; } = string.Empty;
    [Required, MaxLength(80)]
    public string ShippingCountry { get; set; } = "India";

    [Column(TypeName = "decimal(18,2)")]
    public decimal SubTotal { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal ShippingFee { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal CommissionAmount { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal TotalAmount { get; set; }

    [Required, MaxLength(10)]
    public string Currency { get; set; } = "INR";

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Pending"; // Pending, Paid, Packed, Shipped, OutForDelivery, Delivered, Cancelled

    [MaxLength(100)]
    public string? RazorpayOrderId { get; set; }
    [MaxLength(100)]
    public string? RazorpayPaymentId { get; set; }
    [MaxLength(200)]
    public string? RazorpaySignature { get; set; }

    [MaxLength(100)]
    public string? TrackingNumber { get; set; }
    public DateTime? EstimatedDelivery { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<OrderItem> Items { get; set; } = new();
}

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public int ProductId { get; set; }
    [Required, MaxLength(150)]
    public string ProductName { get; set; } = string.Empty;
    public int SellerId { get; set; }
    [MaxLength(120)]
    public string SellerName { get; set; } = string.Empty;

    [Column(TypeName = "decimal(18,2)")]
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal LineTotal { get; set; }

    [Column(TypeName = "decimal(5,2)")]
    public decimal CommissionRate { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal CommissionAmount { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal SellerPayout { get; set; }

    [Required, MaxLength(30)]
    public string FulfillmentStatus { get; set; } = "Pending";
}

public class ReturnRequest
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order? Order { get; set; }
    public int OrderItemId { get; set; }
    public OrderItem? OrderItem { get; set; }
    public int CustomerId { get; set; }
    [Required, MaxLength(100)]
    public string CustomerName { get; set; } = string.Empty;
    [Required, MaxLength(500)]
    public string Reason { get; set; } = string.Empty;
    [Required, MaxLength(30)]
    public string Status { get; set; } = "Requested"; // Requested, Approved, Rejected, Refunded
    [MaxLength(500)]
    public string? AdminNote { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PlatformSetting
{
    public int Id { get; set; }
    [Required, MaxLength(80)]
    public string Key { get; set; } = string.Empty;
    [Required, MaxLength(200)]
    public string Value { get; set; } = string.Empty;
}
