export default function Footer() {
  return (
    <footer className="mt-16 text-white">
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="w-full py-3.5 bg-[#37475A] hover:bg-[#485769] text-xs font-medium tracking-wide transition cursor-pointer"
      >
        Back to top
      </button>

      <div className="bg-[#232F3E] py-10 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
          <div>
            <h3 className="font-bold text-sm mb-3">Marketplace</h3>
            <ul className="space-y-2 text-slate-300">
              <li>Multi-Vendor Storefront</li>
              <li>Customer Orders &amp; Tracking</li>
              <li>Wishlist &amp; Verified Reviews</li>
              <li>Returns &amp; Refunds</li>
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-3">Backend Architecture</h3>
            <ul className="space-y-2 text-slate-300">
              <li>ASP.NET Core 8 Web API</li>
              <li>Ocelot API Gateway</li>
              <li>ASP.NET Core Identity + JWT</li>
              <li>SQL Server + EF Core</li>
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-3">Payments &amp; Security</h3>
            <ul className="space-y-2 text-slate-300">
              <li>Razorpay Orders API</li>
              <li>HMAC-SHA256 Verification</li>
              <li>Webhook Signature Guard</li>
              <li>Role-Based Authorization</li>
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-3">Frontend Stack</h3>
            <ul className="space-y-2 text-slate-300">
              <li>React 19 + TypeScript</li>
              <li>Tailwind CSS v4</li>
              <li>Axios + Vite Proxy</li>
              <li>Responsive Design</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-[#131921] py-6 px-6 border-t border-slate-800 text-center">
        <div className="flex items-center justify-center gap-1 mb-1">
          <span className="text-lg font-bold text-white">eCommerce</span>
          <span className="text-xs font-semibold text-[#FF9900]">.com</span>
        </div>
        <p className="text-[11px] text-slate-400">
          Multi-Vendor Marketplace • ASP.NET Core 8 • Razorpay • SQL Server • React + TypeScript
        </p>
      </div>
    </footer>
  );
}
