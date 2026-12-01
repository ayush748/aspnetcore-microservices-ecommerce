# eCommerce.com — Amazon-Inspired Multi-Vendor Marketplace

A full-stack **Amazon-inspired Multi-Vendor Marketplace** built with **ASP.NET Core 8 Microservices**, **Ocelot API Gateway**, **ASP.NET Core Identity + Role-Based JWT**, **SQL Server + Entity Framework Core**, **Razorpay Payment Gateway**, **Cloudinary Image Upload**, and a **React + TypeScript + Tailwind CSS + Framer Motion** frontend.

---

## Architecture Overview

```mermaid
flowchart LR
    UI["React + TypeScript + Tailwind + Framer Motion\n(http://localhost:5173)"] -->|/api/*| GW["ApiGateway — Ocelot\n(http://localhost:5000)"]
    GW -->|/auth, /users| US["UserService\nASP.NET Core Identity + JWT\n(http://localhost:5002)"]
    GW -->|/products, /wishlist, /orders, /payments, /admin| PS["ProductService\nCatalog, Orders, Razorpay, Cloudinary\n(http://localhost:5001)"]
    US --> UDB[("SQL Server\nUserDb")]
    PS --> PDB[("SQL Server\nProductDb")]
    PS -->|HttpClient + Polly| US
    PS -->|Orders & HMAC-SHA256| RZP["Razorpay API"]
    PS -->|Signed Upload| CLD["Cloudinary API"]
```

---

## Visual Product Showcase

The marketplace seeds real product photography stored in SQL Server (`ProductDb`) and supports **Cloudinary** image uploads from **Seller Central**:

| Mechanical Keyboard | Wireless Mouse | Noise Cancelling Headphones | MacBook Air M3 |
| :---: | :---: | :---: | :---: |
| ![Keychron K2](https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=320&q=80) | ![Logitech MX Master 3S](https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=320&q=80) | ![Sony WH-1000XM5](https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=320&q=80) | ![MacBook Air M3](https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=320&q=80) |
| **₹4,999** • Peripherals | **₹8,499** • Accessories | **₹24,990** • Audio | **₹1,14,900** • Computers |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | ASP.NET Core 8 Web API, C# 12, Clean Architecture, Serilog, Swagger |
| **API Gateway** | Ocelot (`23.3.3`) with JWT Bearer Authentication & Environment Routing |
| **Database** | SQL Server Express (`UserDb` & `ProductDb`), Entity Framework Core `8.0.6` |
| **Auth & Security** | ASP.NET Core Identity, Role-Based JWT (`Customer`, `Seller`, `Admin`) |
| **Payments** | Razorpay Orders API, HMAC-SHA256 Payment Verification & Webhooks |
| **Media** | Cloudinary Signed Image Upload API (with local `wwwroot/uploads` fallback) |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Axios, Lucide, Sonner |

---

## Core Features

### Customer Experience
- **Amazon-Inspired Storefront**: Search bar with category selector, price/rating/stock filters, sorting, and Framer Motion animations.
- **Product Details & Discovery**: Real product images, star ratings, verified customer reviews (`POST /products/{id}/reviews`), and smart recommendations (`GET /products/{id}/recommendations`).
- **Wishlist & Cart**: Persistent SQL Server wishlist (`WishlistController`), slide-over animated Cart Drawer with free-shipping progress bar.
- **Checkout & Razorpay**: Shipping address validation, Razorpay order creation (`POST /orders/checkout`), HMAC-SHA256 signature verification (`POST /payments/verify`), and webhook support (`POST /payments/webhook`).
- **Customer Hub**: 5-stage visual order tracking (`Paid` → `Packed` → `Shipped` → `OutForDelivery` → `Delivered`), return requests, and profile management.

### Seller Central
- **Revenue & Payout Analytics**: Real-time Gross Revenue, Platform Commission deducted, Net Payout, Units Sold, and Low-Stock alerts.
- **Product & Media Management**: Full CRUD for seller products with signed **Cloudinary** file uploads (`POST /products/upload-image`).
- **Order Fulfillment**: View seller-specific order items and update fulfillment/tracking statuses.

### Admin Console
- **Platform Analytics & Commissions**: Track Total GMV, Commission Revenue, Paid Orders, Pending Returns, and configure the platform commission rate (`PUT /admin/commissions`).
- **User & Seller Governance**: Approve/suspend sellers (`PUT /users/{id}/approve-seller`) and manage user roles (`Customer`, `Seller`, `Admin`).
- **Orders & Returns Moderation**: View all marketplace orders and approve/reject/refund customer return requests.

---

## Demo Accounts (Seeded Automatically)

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Customer** | `customer@example.com` | `Customer@123` | Browse, Wishlist, Cart, Checkout, Track Orders, Returns, Reviews |
| **Seller** | `alice@example.com` | `Seller@123` | All Customer features + Seller Central (Inventory, Cloudinary Upload, Payouts) |
| **Admin** | `admin@ecommerce.com` | `Admin@123` | All features + Admin Console (GMV, Commissions, Seller Approvals, Returns) |

---

## Getting Started (Local Development)

### Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 20+](https://nodejs.org/)
- SQL Server / SQL Server Express (`localhost\SQLEXPRESS`)

### 1. Run Backend Microservices
Open three terminals in the repository root:

```powershell
# Terminal 1 — UserService (Port 5002)
$env:ASPNETCORE_ENVIRONMENT="Development"
dotnet run --project .\UserService\UserService.csproj --urls "http://localhost:5002"

# Terminal 2 — ProductService (Port 5001)
$env:ASPNETCORE_ENVIRONMENT="Development"
dotnet run --project .\ProductService\ProductService.csproj --urls "http://localhost:5001"

# Terminal 3 — ApiGateway (Port 5000)
$env:ASPNETCORE_ENVIRONMENT="Development"
dotnet run --project .\ApiGateway\ApiGateway.csproj --urls "http://localhost:5000"
```

### 2. Run React + TypeScript Frontend
```powershell
cd frontend
npm install
npm run dev
```

Visit **http://localhost:5173/** to open the marketplace, or **http://localhost:5000/swagger** for the API Gateway Swagger UI.

---

## Configuration Notes
- **Razorpay**: Configured in `ProductService/appsettings.json` under `Razorpay:KeyId` and `Razorpay:KeySecret`. In `Development`, if Razorpay returns `401` for an inactive test key, `RazorpayService` automatically falls back to sandbox mode so checkout can still be tested end-to-end.
- **Cloudinary**: Configured in `ProductService/appsettings.json` under `Cloudinary:ApiKey`, `Cloudinary:ApiSecret`, and `Cloudinary:CloudName`.
