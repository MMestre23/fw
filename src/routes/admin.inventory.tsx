import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { SlidersHorizontal } from "lucide-react";

export const Route = createFileRoute("/admin/inventory")({ component: AdminInventory });

function AdminInventory() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [adjustTarget, setAdjustTarget] = useState<any>(null);
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("adjustment");

  const { data: products = [] } = useQuery({
    queryKey: ["inventory-stock"],
    queryFn: async () =>
      (await supabase.from("products").select("id,sku,name,stock,reorder_level,category").order("name")).data ?? [],
  });

  const { data: movements = [] } = useQuery({
    queryKey: ["inventory-movements"],
    queryFn: async () =>
      (await supabase
        .from("stock_movements")
        .select("*, product:products(name,sku)")
        .order("created_at", { ascending: false })
        .limit(100)
      ).data ?? [],
  });

  const openAdjust = (p: any) => { setAdjustTarget(p); setDelta(0); setReason("adjustment"); };

  const applyAdjust = async () => {
    if (!adjustTarget || delta === 0) return toast.error("Enter a non-zero delta");
    const newStock = Math.max(0, adjustTarget.stock + delta);
    const { error } = await supabase.from("products").update({ stock: newStock }).eq("id", adjustTarget.id);
    if (error) return toast.error(error.message);
    await supabase.from("stock_movements").insert({
      product_id: adjustTarget.id,
      delta,
      reason,
      ref_type: "manual",
      created_by: user?.id ?? null,
    });
    toast.success("Stock adjusted");
    setAdjustTarget(null);
    qc.invalidateQueries({ queryKey: ["inventory-stock"] });
    qc.invalidateQueries({ queryKey: ["inventory-movements"] });
  };

  return (
    <div>
      <h1 className="text-3xl font-display font-bold">Inventory</h1>
      <p className="text-sm text-muted-foreground mt-1">Stock levels, adjustments, and movement history.</p>

      <Tabs defaultValue="stock" className="mt-6">
        <TabsList>
          <TabsTrigger value="stock">Stock levels</TabsTrigger>
          <TabsTrigger value="log">Movement log</TabsTrigger>
        </TabsList>

        <TabsContent value="stock">
          <div className="mt-4 rounded-2xl bg-card border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Reorder at</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {products.map((p: any) => {
                  const low = p.reorder_level != null && p.stock <= p.reorder_level;
                  return (
                    <tr key={p.id} className={`border-t border-border${low ? " bg-red-50" : ""}`}>
                      <td className="p-3 font-mono text-xs">{p.sku}</td>
                      <td className="p-3 font-medium">{p.name}</td>
                      <td className="p-3 text-muted-foreground">{p.category ?? "—"}</td>
                      <td className={`p-3 font-semibold${low ? " text-red-600" : ""}`}>{p.stock}</td>
                      <td className="p-3 text-muted-foreground">{p.reorder_level ?? "—"}</td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => openAdjust(p)}>
                          <SlidersHorizontal className="w-4 h-4 mr-1" /> Adjust
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {products.length === 0 && (
                  <tr><td colSpan={6} className="p-10 text-center text-muted-foreground">No products found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="log">
          <div className="mt-4 rounded-2xl bg-card border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Delta</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Ref</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m: any) => (
                  <tr key={m.id} className="border-t border-border">
                    <td className="p-3 text-muted-foreground">{new Date(m.created_at).toLocaleString()}</td>
                    <td className="p-3">
                      <div className="font-medium">{(m.product as any)?.name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground font-mono">{(m.product as any)?.sku}</div>
                    </td>
                    <td className={`p-3 font-semibold${m.delta > 0 ? " text-green-600" : " text-red-600"}`}>
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </td>
                    <td className="p-3">{m.reason}</td>
                    <td className="p-3 text-muted-foreground text-xs">
                      {m.ref_type}{m.ref_id ? ` · ${String(m.ref_id).slice(0, 8)}` : ""}
                    </td>
                  </tr>
                ))}
                {movements.length === 0 && (
                  <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">No movements yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!adjustTarget} onOpenChange={v => !v && setAdjustTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust stock — {adjustTarget?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Current stock: <span className="font-semibold text-foreground">{adjustTarget?.stock}</span>
          </p>
          <div className="space-y-3 mt-2">
            <div>
              <Label>Delta (+ to add, − to subtract)</Label>
              <Input
                type="number"
                value={delta}
                onChange={e => setDelta(Number(e.target.value))}
                placeholder="e.g. 10 or -5"
              />
            </div>
            <div>
              <Label>Reason</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="adjustment">Adjustment</SelectItem>
                  <SelectItem value="inventory_count">Inventory count</SelectItem>
                  <SelectItem value="write_off">Write-off</SelectItem>
                  <SelectItem value="return">Return</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {delta !== 0 && (
              <p className="text-sm text-muted-foreground">
                New stock will be:{" "}
                <span className="font-semibold text-foreground">
                  {Math.max(0, (adjustTarget?.stock ?? 0) + delta)}
                </span>
              </p>
            )}
          </div>
          <Button onClick={applyAdjust} className="mt-4">Apply adjustment</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
