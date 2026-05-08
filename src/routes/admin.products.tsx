import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { fmtMoney } from "@/lib/utils-fmt";
import { Trash2, Upload, Plus } from "lucide-react";

export const Route = createFileRoute("/admin/products")({ component: AdminProducts });

function AdminProducts() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ sku: "", name: "", category: "", price: 0, cost: 0, stock: 0, currency: "USD" });

  const { data: products = [] } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => (await supabase.from("products").select("*").order("created_at",{ascending:false})).data ?? [],
  });

  const importExcel = async (file: File) => {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf);
    const ws = wb.Sheets["Products"] ?? wb.Sheets[wb.SheetNames[0]];
    const rows: any[] = XLSX.utils.sheet_to_json(ws, { defval: null });
    const map = (r: any) => ({
      sku: r.SKU ?? r.sku, name: r.Name ?? r.name,
      category: r.Category, subcategory: r.Subcategory, brand: r.Brand,
      description: r.Description, price: Number(r.Price ?? 0), cost: Number(r.Cost ?? 0),
      currency: r.Currency ?? "USD", stock: Number(r.Stock ?? 0),
      reorder_level: Number(r["Reorder Level"] ?? 0), unit: r.Unit,
      size_volume: r["Size/Volume"], chemical_type: r["Chemical Type"],
      compatibility: r.Compatibility, image_url: r["Image URL"],
      status: (r.Status ?? "active"), tags: r.Tags,
    });
    const payload = rows.filter(r => (r.SKU ?? r.sku) && (r.Name ?? r.name)).map(map);
    if (payload.length === 0) { toast.error("No valid product rows found"); return; }
    const { error } = await supabase.from("products").upsert(payload, { onConflict: "sku" });
    if (error) toast.error(error.message);
    else { toast.success(`Imported ${payload.length} products`); qc.invalidateQueries({ queryKey: ["admin-products"] }); }
  };

  const create = async () => {
    if (!form.sku || !form.name) return toast.error("SKU and name required");
    const { error } = await supabase.from("products").insert(form);
    if (error) toast.error(error.message);
    else { toast.success("Product created"); setOpen(false); qc.invalidateQueries({ queryKey: ["admin-products"] }); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    await supabase.from("products").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl font-display font-bold">Products</h1>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden onChange={e => e.target.files?.[0] && importExcel(e.target.files[0])} />
          <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload className="w-4 h-4 mr-1" /> Import Excel</Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-hero text-primary-foreground border-0 shadow-pool"><Plus className="w-4 h-4 mr-1" /> New product</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New product</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                {["sku","name","category","brand","unit","currency"].map(k => (
                  <div key={k}><Label className="capitalize">{k}</Label><Input value={form[k] ?? ""} onChange={e => setForm({...form, [k]: e.target.value})} /></div>
                ))}
                {["price","cost","stock","reorder_level"].map(k => (
                  <div key={k}><Label className="capitalize">{k.replace("_"," ")}</Label><Input type="number" value={form[k] ?? 0} onChange={e => setForm({...form, [k]: Number(e.target.value)})} /></div>
                ))}
                <div className="col-span-2"><Label>Image URL</Label><Input value={form.image_url ?? ""} onChange={e => setForm({...form, image_url: e.target.value})} /></div>
              </div>
              <Button onClick={create} className="mt-4">Create</Button>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mt-1">Use the Finewater Excel template — header row must match. Imports upsert by SKU.</p>

      <div className="mt-6 rounded-2xl bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr><th className="p-3">SKU</th><th className="p-3">Name</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id} className="border-t border-border">
                <td className="p-3 font-mono text-xs">{p.sku}</td>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3 text-muted-foreground">{p.category}</td>
                <td className="p-3">{fmtMoney(p.price, p.currency)}</td>
                <td className="p-3">{p.stock}</td>
                <td className="p-3 text-right"><Button size="icon" variant="ghost" onClick={() => remove(p.id)}><Trash2 className="w-4 h-4" /></Button></td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-muted-foreground">No products yet. Import the Excel template or create one.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}