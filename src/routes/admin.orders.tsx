import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { fmtMoney } from "@/lib/utils-fmt";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/orders")({ component: AdminOrders });

const statuses = ["pending","confirmed","packed","shipped","delivered","cancelled"] as const;

function AdminOrders() {
  const qc = useQueryClient();
  const { data: orders = [] } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => (await supabase.from("orders").select("*, order_items(*)").order("created_at",{ascending:false})).data ?? [],
  });

  const updateStatus = async (id: string, status: string, prev: string, items: any[]) => {
    const { error } = await supabase.from("orders").update({ status: status as any }).eq("id", id);
    if (error) return toast.error(error.message);
    // decrement stock when moving to confirmed
    if (status === "confirmed" && prev !== "confirmed") {
      for (const it of items) {
        if (!it.product_id) continue;
        const { data: p } = await supabase.from("products").select("stock").eq("id", it.product_id).single();
        if (p) await supabase.from("products").update({ stock: Math.max(0, p.stock - it.quantity) }).eq("id", it.product_id);
        await supabase.from("stock_movements").insert({ product_id: it.product_id, delta: -it.quantity, reason: "client_order", ref_type: "order", ref_id: id });
      }
    }
    toast.success("Updated");
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  return (
    <div>
      <h1 className="text-3xl font-display font-bold">Client orders</h1>
      <div className="mt-6 space-y-3">
        {orders.map((o: any) => (
          <div key={o.id} className="rounded-2xl bg-card border border-border p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><div className="font-semibold">{o.order_number}</div><div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</div></div>
              <Badge>{o.status}</Badge>
              <div className="font-display font-bold">{fmtMoney(o.total, o.currency)}</div>
              <Select value={o.status} onValueChange={(v) => updateStatus(o.id, v, o.status, o.order_items)}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <ul className="mt-3 text-sm text-muted-foreground space-y-1">
              {o.order_items?.map((it: any) => <li key={it.id}>{it.quantity}× {it.product_name}</li>)}
            </ul>
            {o.shipping_address && <div className="mt-2 text-xs text-muted-foreground">Ship to: {o.shipping_address}</div>}
          </div>
        ))}
        {orders.length === 0 && <div className="rounded-2xl bg-card border border-dashed border-border p-10 text-center text-muted-foreground">No orders yet.</div>}
      </div>
    </div>
  );
}