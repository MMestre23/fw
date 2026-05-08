import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fmtMoney } from "@/lib/utils-fmt";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/account/orders")({
  component: MyOrders,
});

function MyOrders() {
  const { user } = useAuth();
  const { data: orders = [] } = useQuery({
    enabled: !!user,
    queryKey: ["my-orders", user?.id],
    queryFn: async () => (await supabase.from("orders").select("*, order_items(*)").eq("user_id", user!.id).order("created_at", { ascending: false })).data ?? [],
  });

  return (
    <div className="mt-6 space-y-3">
      {orders.length === 0 && <div className="rounded-2xl bg-soft border border-dashed border-border p-10 text-center text-muted-foreground">No orders yet. <Link to="/catalog" className="text-primary font-medium">Start shopping</Link></div>}
      {orders.map((o: any) => (
        <div key={o.id} className="rounded-2xl bg-card border border-border p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold">Order {o.order_number}</div>
              <div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</div>
            </div>
            <Badge>{o.status}</Badge>
            <div className="font-display font-bold">{fmtMoney(o.total, o.currency)}</div>
          </div>
          <ul className="mt-3 text-sm text-muted-foreground space-y-1">
            {o.order_items?.map((it: any) => (
              <li key={it.id}>{it.quantity}× {it.product_name} — {fmtMoney(it.unit_price * it.quantity)}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}