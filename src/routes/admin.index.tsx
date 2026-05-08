import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingBag, Package, AlertTriangle, Users } from "lucide-react";
import { fmtMoney } from "@/lib/utils-fmt";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { data } = useQuery({
    queryKey: ["admin-kpis"],
    queryFn: async () => {
      const [orders, products, lowStock, pending] = await Promise.all([
        supabase.from("orders").select("total,created_at"),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("products").select("id,name,stock,reorder_level").lte("stock", 10).order("stock", { ascending: true }).limit(5),
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "pending"),
      ]);
      const today = new Date(); today.setHours(0,0,0,0);
      const todays = (orders.data ?? []).filter(o => new Date(o.created_at) >= today);
      return {
        revenue: (orders.data ?? []).reduce((s,o) => s + Number(o.total), 0),
        ordersToday: todays.length,
        productsCount: products.count ?? 0,
        lowStock: lowStock.data ?? [],
        pending: pending.count ?? 0,
      };
    },
  });

  const kpis = [
    { label: "Revenue (all-time)", value: fmtMoney(data?.revenue ?? 0), icon: ShoppingBag },
    { label: "Orders today", value: data?.ordersToday ?? 0, icon: ShoppingBag },
    { label: "Products", value: data?.productsCount ?? 0, icon: Package },
    { label: "Pending verifications", value: data?.pending ?? 0, icon: Users },
  ];

  return (
    <div>
      <h1 className="text-3xl font-display font-bold">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k, i) => (
          <Card key={i} className="rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">{k.label}</div>
                <k.icon className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="mt-2 text-2xl font-display font-bold">{k.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="mt-6 rounded-2xl">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-3"><AlertTriangle className="w-4 h-4 text-amber-500" /><h3 className="font-semibold">Low stock</h3></div>
          {(data?.lowStock ?? []).length === 0 ? <div className="text-sm text-muted-foreground">All good — no low-stock items.</div> :
            <ul className="text-sm divide-y divide-border">
              {data!.lowStock.map(p => (
                <li key={p.id} className="py-2 flex justify-between"><span>{p.name}</span><span className="text-muted-foreground">{p.stock} left (reorder ≤ {p.reorder_level})</span></li>
              ))}
            </ul>
          }
        </CardContent>
      </Card>
    </div>
  );
}