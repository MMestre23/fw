import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Fragment, useState } from "react";
import { toast } from "sonner";
import { fmtMoney } from "@/lib/utils-fmt";
import { useAuth } from "@/lib/auth";
import { Plus, ChevronDown, ChevronRight, Trash2 } from "lucide-react";

export const Route = createFileRoute("/admin/purchase-orders")({ component: AdminPurchaseOrders });

type POStatus = "draft" | "ordered" | "received" | "cancelled";

const statusClass = (s: string) =>
  s === "received"  ? "bg-green-100 text-green-700" :
  s === "ordered"   ? "bg-blue-100 text-blue-700"  :
  s === "cancelled" ? "bg-red-100 text-red-700"    :
                      "bg-muted text-muted-foreground";

const isTerminal = (s: string) => s === "received" || s === "cancelled";

function genPONumber() {
  const d = new Date();
  const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
  return `PO-${ym}-${Math.floor(Math.random() * 900 + 100)}`;
}

type LineItem = { product_id: string | null; product_name: string; quantity: number; unit_cost: number };
const blankLine = (): LineItem => ({ product_id: null, product_name: "", quantity: 1, unit_cost: 0 });

function AdminPurchaseOrders() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [form, setForm] = useState({ supplier_id: "", po_number: genPONumber(), expected_at: "", notes: "" });
  const [lines, setLines] = useState<LineItem[]>([blankLine()]);

  const { data: pos = [] } = useQuery({
    queryKey: ["admin-pos"],
    queryFn: async () =>
      (await supabase
        .from("purchase_orders")
        .select("*, supplier:suppliers(name), items:po_items(*, product:products(name,sku))")
        .order("created_at", { ascending: false })
      ).data ?? [],
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["admin-suppliers"],
    queryFn: async () => (await supabase.from("suppliers").select("id,name").order("name")).data ?? [],
  });

  const { data: products = [] } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => (await supabase.from("products").select("id,name,sku,cost").order("name")).data ?? [],
  });

  const toggleExpand = (id: string) =>
    setExpanded(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });

  const formTotal = lines.reduce((sum, l) => sum + l.quantity * l.unit_cost, 0);

  const updateLine = (idx: number, patch: Partial<LineItem>) =>
    setLines(prev => prev.map((l, i) => i === idx ? { ...l, ...patch } : l));

  const pickProduct = (idx: number, productId: string) => {
    const p = (products as any[]).find(p => p.id === productId);
    updateLine(idx, { product_id: productId, product_name: p?.name ?? "", unit_cost: p?.cost ?? 0 });
  };

  const openCreate = () => {
    setForm({ supplier_id: "", po_number: genPONumber(), expected_at: "", notes: "" });
    setLines([blankLine()]);
    setOpen(true);
  };

  const create = async () => {
    if (!form.po_number) return toast.error("PO number required");
    const validLines = lines.filter(l => l.product_name && l.quantity > 0);
    if (validLines.length === 0) return toast.error("Add at least one item");

    const { data: po, error } = await supabase.from("purchase_orders").insert({
      po_number: form.po_number,
      supplier_id: form.supplier_id || null,
      expected_at: form.expected_at || null,
      notes: form.notes || null,
      status: "draft",
      total: formTotal,
      created_by: user?.id ?? null,
    }).select().single();
    if (error) return toast.error(error.message);

    const { error: ie } = await supabase.from("po_items").insert(
      validLines.map(l => ({ po_id: po.id, product_id: l.product_id, product_name: l.product_name, quantity: l.quantity, unit_cost: l.unit_cost }))
    );
    if (ie) return toast.error(ie.message);

    toast.success("Purchase order created");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-pos"] });
  };

  const updateStatus = async (po: any, status: POStatus) => {
    if (status === "received") {
      for (const item of (po.items ?? [])) {
        if (!item.product_id) continue;
        const { data: p } = await supabase.from("products").select("stock").eq("id", item.product_id).single();
        if (p) await supabase.from("products").update({ stock: p.stock + item.quantity }).eq("id", item.product_id);
        await supabase.from("stock_movements").insert({
          product_id: item.product_id,
          delta: item.quantity,
          reason: "purchase_order_received",
          ref_type: "po",
          ref_id: po.id,
          created_by: user?.id ?? null,
        });
      }
      await supabase.from("purchase_orders").update({ status, received_at: new Date().toISOString() }).eq("id", po.id);
      qc.invalidateQueries({ queryKey: ["inventory-stock"] });
      qc.invalidateQueries({ queryKey: ["inventory-movements"] });
    } else {
      await supabase.from("purchase_orders").update({ status }).eq("id", po.id);
    }
    toast.success("Status updated");
    qc.invalidateQueries({ queryKey: ["admin-pos"] });
  };

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-display font-bold">Purchase orders</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage supplier orders and receive stock.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate} className="bg-hero text-primary-foreground border-0 shadow-pool">
              <Plus className="w-4 h-4 mr-1" /> New PO
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>New purchase order</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>PO number *</Label>
                <Input value={form.po_number} onChange={e => setForm({ ...form, po_number: e.target.value })} />
              </div>
              <div>
                <Label>Supplier</Label>
                <Select value={form.supplier_id} onValueChange={v => setForm({ ...form, supplier_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select supplier" /></SelectTrigger>
                  <SelectContent>
                    {(suppliers as any[]).map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Expected date</Label>
                <Input type="date" value={form.expected_at} onChange={e => setForm({ ...form, expected_at: e.target.value })} />
              </div>
              <div>
                <Label>Notes</Label>
                <Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <Label>Line items</Label>
                <Button size="sm" variant="outline" onClick={() => setLines(prev => [...prev, blankLine()])}>
                  <Plus className="w-3 h-3 mr-1" /> Add row
                </Button>
              </div>
              <div className="space-y-2">
                {lines.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_80px_96px_32px] gap-2 items-end">
                    <div>
                      {idx === 0 && <Label className="text-xs text-muted-foreground mb-1 block">Product</Label>}
                      <Select value={line.product_id ?? ""} onValueChange={v => pickProduct(idx, v)}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Pick from catalog" /></SelectTrigger>
                        <SelectContent>
                          {(products as any[]).map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Input
                        className="h-7 text-xs mt-1"
                        placeholder="Or type product name"
                        value={line.product_name}
                        onChange={e => updateLine(idx, { product_name: e.target.value, product_id: null })}
                      />
                    </div>
                    <div>
                      {idx === 0 && <Label className="text-xs text-muted-foreground mb-1 block">Qty</Label>}
                      <Input className="h-8 text-xs" type="number" min={1} value={line.quantity} onChange={e => updateLine(idx, { quantity: Number(e.target.value) })} />
                    </div>
                    <div>
                      {idx === 0 && <Label className="text-xs text-muted-foreground mb-1 block">Unit cost</Label>}
                      <Input className="h-8 text-xs" type="number" min={0} step={0.01} value={line.unit_cost} onChange={e => updateLine(idx, { unit_cost: Number(e.target.value) })} />
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => setLines(prev => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-3 text-sm font-semibold text-right">Total: {fmtMoney(formTotal)}</div>
            </div>
            <Button onClick={create} className="mt-4">Create purchase order</Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-6 rounded-2xl bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="p-3 w-10"></th>
              <th className="p-3">PO Number</th>
              <th className="p-3">Supplier</th>
              <th className="p-3">Status</th>
              <th className="p-3">Total</th>
              <th className="p-3">Expected</th>
              <th className="p-3">Created</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {(pos as any[]).map(po => (
              <Fragment key={po.id}>
                <tr className="border-t border-border">
                  <td className="p-3">
                    <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => toggleExpand(po.id)}>
                      {expanded.has(po.id)
                        ? <ChevronDown className="w-3 h-3" />
                        : <ChevronRight className="w-3 h-3" />}
                    </Button>
                  </td>
                  <td className="p-3 font-mono font-medium">{po.po_number}</td>
                  <td className="p-3 text-muted-foreground">{(po.supplier as any)?.name ?? "—"}</td>
                  <td className="p-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusClass(po.status)}`}>{po.status}</span>
                  </td>
                  <td className="p-3">{fmtMoney(po.total)}</td>
                  <td className="p-3 text-muted-foreground">{po.expected_at ? new Date(po.expected_at).toLocaleDateString() : "—"}</td>
                  <td className="p-3 text-muted-foreground">{new Date(po.created_at).toLocaleDateString()}</td>
                  <td className="p-3 text-right">
                    {!isTerminal(po.status) && (
                      <Select value={po.status} onValueChange={v => updateStatus(po, v as POStatus)}>
                        <SelectTrigger className="w-32 h-7 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="ordered">Ordered</SelectItem>
                          {po.status === "ordered" && <SelectItem value="received">Received</SelectItem>}
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </td>
                </tr>
                {expanded.has(po.id) && (
                  <tr className="border-t border-border bg-muted/20">
                    <td></td>
                    <td colSpan={7} className="px-4 pb-4 pt-2">
                      <table className="w-full text-xs">
                        <thead className="text-muted-foreground">
                          <tr>
                            <th className="text-left py-1 pr-4">Product</th>
                            <th className="text-left py-1 pr-4">SKU</th>
                            <th className="text-right py-1 pr-4">Qty</th>
                            <th className="text-right py-1 pr-4">Unit cost</th>
                            <th className="text-right py-1">Line total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {((po.items ?? []) as any[]).map((it: any) => (
                            <tr key={it.id} className="border-t border-border/50">
                              <td className="py-1 pr-4 font-medium">{it.product_name}</td>
                              <td className="py-1 pr-4 font-mono text-muted-foreground">{(it.product as any)?.sku ?? "—"}</td>
                              <td className="py-1 pr-4 text-right">{it.quantity}</td>
                              <td className="py-1 pr-4 text-right">{fmtMoney(it.unit_cost)}</td>
                              <td className="py-1 text-right font-semibold">{fmtMoney(it.quantity * it.unit_cost)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {po.notes && (
                        <p className="mt-2 text-xs text-muted-foreground">Notes: {po.notes}</p>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {pos.length === 0 && (
              <tr><td colSpan={8} className="p-10 text-center text-muted-foreground">No purchase orders yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
