import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect } from "react";
import { LayoutDashboard, Package, Wrench, Boxes, Truck, ShoppingBag, Users, KeyRound, Settings, FileText, Waves } from "lucide-react";

const items: { to: any; label: string; icon: any; exact?: boolean }[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/services", label: "Services", icon: Wrench },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/orders", label: "Client orders", icon: ShoppingBag },
  { to: "/admin/suppliers", label: "Suppliers", icon: Truck },
  { to: "/admin/purchase-orders", label: "Purchase orders", icon: FileText },
  { to: "/admin/clients", label: "Clients", icon: Users },
  { to: "/admin/codes", label: "Verification codes", icon: KeyRound },
  { to: "/admin/settings", label: "Settings", icon: Settings },
] as const;

export function AdminLayout() {
  const { isAdmin, loading, user } = useAuth();
  const nav = useNavigate();
  useEffect(() => {
    if (loading) return;
    if (!user) nav({ to: "/login" });
    else if (!isAdmin) nav({ to: "/" });
  }, [user, isAdmin, loading, nav]);

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-soft">
      <div className="grid md:grid-cols-[260px_1fr]">
        <aside className="bg-card border-r border-border md:min-h-screen p-4">
          <Link to="/" className="flex items-center gap-2 font-display font-bold text-lg mb-6">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-hero text-primary-foreground"><Waves className="w-5 h-5" /></span>
            Finewater
          </Link>
          <nav className="space-y-1">
            {items.map(i => (
              <Link key={i.to} to={i.to} activeOptions={i.exact ? { exact: true } : undefined}
                activeProps={{ className: "bg-primary text-primary-foreground" }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium hover:bg-muted transition">
                <i.icon className="w-4 h-4" /> {i.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="p-6 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}