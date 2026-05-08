import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useState } from "react";
import { toast } from "sonner";
import { fmtMoney } from "@/lib/utils-fmt";
import { Plus, Pencil, Trash2 } from "lucide-react";

export const Route = createFileRoute("/admin/services")({ component: AdminServices });

const blank = { code: "", name: "", category: "", description: "", price: 0, currency: "USD", duration_min: 60, requires_visit: false, status: "active" };

const statusClass = (s: string) =>
  s === "active" ? "bg-green-100 text-green-700" :
  s === "draft"  ? "bg-yellow-100 text-yellow-700" :
                   "bg-muted text-muted-foreground";

function AdminServices() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>(blank);

  const { data: services = [] } = useQuery({
    queryKey: ["admin-services"],
    queryFn: async () => (await supabase.from("services").select("*").order("name")).data ?? [],
  });

  const openCreate = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (s: any) => {
    setEditing(s);
    setForm({ code: s.code, name: s.name, category: s.category ?? "", description: s.description ?? "", price: s.price, currency: s.currency, duration_min: s.duration_min ?? 60, requires_visit: s.requires_visit ?? false, status: s.status });
    setOpen(true);
  };

  const save = async () => {
    if (!form.code || !form.name) return toast.error("Code and name required");
    const { error } = editing
      ? await supabase.from("services").update(form).eq("id", editing.id)
      : await supabase.from("services").insert(form);
    if (error) return toast.error(error.message);
    toast.success(editing ? "Service updated" : "Service created");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-services"] });
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this service?")) return;
    await supabase.from("services").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-services"] });
  };

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-display font-bold">Services</h1>
          <p className="text-sm text-muted-foreground mt-1">Pool maintenance and aquatic services offered.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate} className="bg-hero text-primary-foreground border-0 shadow-pool">
              <Plus className="w-4 h-4 mr-1" /> New service
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit service" : "New service"}</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Code *</Label>
                <Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
              </div>
              <div>
                <Label>Name *</Label>
                <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label>Category</Label>
                <Input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Price</Label>
                <Input type="number" min={0} value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Currency</Label>
                <Input value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} />
              </div>
              <div>
                <Label>Duration (min)</Label>
                <Input type="number" min={0} value={form.duration_min} onChange={e => setForm({ ...form, duration_min: Number(e.target.value) })} />
              </div>
              <div className="flex items-center gap-2 mt-5">
                <Checkbox id="rv" checked={form.requires_visit} onCheckedChange={v => setForm({ ...form, requires_visit: !!v })} />
                <Label htmlFor="rv">Requires site visit</Label>
              </div>
              <div className="col-span-2">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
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
              <th className="p-3">Code</th>
              <th className="p-3">Name</th>
              <th className="p-3">Category</th>
              <th className="p-3">Price</th>
              <th className="p-3">Duration</th>
              <th className="p-3">Visit</th>
              <th className="p-3">Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {services.map((s: any) => (
              <tr key={s.id} className="border-t border-border">
                <td className="p-3 font-mono text-xs">{s.code}</td>
                <td className="p-3 font-medium">{s.name}</td>
                <td className="p-3 text-muted-foreground">{s.category ?? "—"}</td>
                <td className="p-3">{fmtMoney(s.price, s.currency)}</td>
                <td className="p-3">{s.duration_min ? `${s.duration_min} min` : "—"}</td>
                <td className="p-3">{s.requires_visit ? "Yes" : "No"}</td>
                <td className="p-3">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusClass(s.status)}`}>{s.status}</span>
                </td>
                <td className="p-3 text-right">
                  <div className="flex gap-1 justify-end">
                    <Button size="icon" variant="ghost" onClick={() => openEdit(s)}><Pencil className="w-4 h-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(s.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {services.length === 0 && (
              <tr><td colSpan={8} className="p-10 text-center text-muted-foreground">No services yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
