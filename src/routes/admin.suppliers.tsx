import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";

export const Route = createFileRoute("/admin/suppliers")({ component: AdminSuppliers });

const blank = { name: "", contact_person: "", email: "", phone: "", address: "", country: "", lead_time_days: 0, payment_terms: "", notes: "" };

function AdminSuppliers() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>(blank);

  const { data: suppliers = [] } = useQuery({
    queryKey: ["admin-suppliers"],
    queryFn: async () => (await supabase.from("suppliers").select("*").order("name")).data ?? [],
  });

  const openCreate = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (s: any) => {
    setEditing(s);
    setForm({
      name: s.name,
      contact_person: s.contact_person ?? "",
      email: s.email ?? "",
      phone: s.phone ?? "",
      address: s.address ?? "",
      country: s.country ?? "",
      lead_time_days: s.lead_time_days ?? 0,
      payment_terms: s.payment_terms ?? "",
      notes: s.notes ?? "",
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name) return toast.error("Name required");
    const { error } = editing
      ? await supabase.from("suppliers").update(form).eq("id", editing.id)
      : await supabase.from("suppliers").insert(form);
    if (error) return toast.error(error.message);
    toast.success(editing ? "Supplier updated" : "Supplier created");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-suppliers"] });
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this supplier?")) return;
    await supabase.from("suppliers").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-suppliers"] });
  };

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-display font-bold">Suppliers</h1>
          <p className="text-sm text-muted-foreground mt-1">Vendors and suppliers for products and materials.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate} className="bg-hero text-primary-foreground border-0 shadow-pool">
              <Plus className="w-4 h-4 mr-1" /> New supplier
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit supplier" : "New supplier"}</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Name *</Label>
                <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label>Contact person</Label>
                <Input value={form.contact_person} onChange={e => setForm({ ...form, contact_person: e.target.value })} />
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <Label>Phone</Label>
                <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <Label>Country</Label>
                <Input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} />
              </div>
              <div>
                <Label>Lead time (days)</Label>
                <Input type="number" min={0} value={form.lead_time_days} onChange={e => setForm({ ...form, lead_time_days: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Payment terms</Label>
                <Input value={form.payment_terms} onChange={e => setForm({ ...form, payment_terms: e.target.value })} placeholder="e.g. Net 30" />
              </div>
              <div className="col-span-2">
                <Label>Address</Label>
                <Input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="col-span-2">
                <Label>Notes</Label>
                <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <Button onClick={save} className="mt-4">Save</Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-6 rounded-2xl bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Email</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Country</th>
              <th className="p-3">Lead time</th>
              <th className="p-3">Payment terms</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s: any) => (
              <tr key={s.id} className="border-t border-border">
                <td className="p-3 font-medium">{s.name}</td>
                <td className="p-3 text-muted-foreground">{s.contact_person ?? "—"}</td>
                <td className="p-3 text-muted-foreground">{s.email ?? "—"}</td>
                <td className="p-3 text-muted-foreground">{s.phone ?? "—"}</td>
                <td className="p-3">{s.country ?? "—"}</td>
                <td className="p-3">{s.lead_time_days ? `${s.lead_time_days}d` : "—"}</td>
                <td className="p-3 text-muted-foreground">{s.payment_terms ?? "—"}</td>
                <td className="p-3 text-right">
                  <div className="flex gap-1 justify-end">
                    <Button size="icon" variant="ghost" onClick={() => openEdit(s)}><Pencil className="w-4 h-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(s.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {suppliers.length === 0 && (
              <tr><td colSpan={8} className="p-10 text-center text-muted-foreground">No suppliers yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
