import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/settings")({ component: AdminSettings });

const blank = { company_name: "", contact_email: "", contact_phone: "", address: "", tax_rate: 0, currency: "USD" };

function AdminSettings() {
  const qc = useQueryClient();
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  const { data: settings } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => (await supabase.from("settings").select("*").single()).data,
  });

  useEffect(() => {
    if (settings) setForm({
      company_name: settings.company_name ?? "",
      contact_email: settings.contact_email ?? "",
      contact_phone: settings.contact_phone ?? "",
      address: settings.address ?? "",
      tax_rate: settings.tax_rate ?? 0,
      currency: settings.currency ?? "USD",
    });
  }, [settings]);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("settings").upsert({ id: 1, ...form });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["admin-settings"] });
  };

  return (
    <div>
      <h1 className="text-3xl font-display font-bold">Settings</h1>
      <p className="text-sm text-muted-foreground mt-1">Company and store configuration.</p>
      <div className="mt-6 rounded-2xl bg-card border border-border p-6 max-w-lg space-y-4">
        <div>
          <Label>Company name</Label>
          <Input value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} />
        </div>
        <div>
          <Label>Contact email</Label>
          <Input type="email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} />
        </div>
        <div>
          <Label>Contact phone</Label>
          <Input value={form.contact_phone} onChange={e => setForm({ ...form, contact_phone: e.target.value })} />
        </div>
        <div>
          <Label>Address</Label>
          <Input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
        </div>
        <div>
          <Label>Tax rate (%)</Label>
          <Input type="number" min={0} max={100} step={0.01} value={form.tax_rate} onChange={e => setForm({ ...form, tax_rate: Number(e.target.value) })} />
        </div>
        <div>
          <Label>Currency</Label>
          <Select value={form.currency} onValueChange={v => setForm({ ...form, currency: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="MXN">MXN</SelectItem>
              <SelectItem value="EUR">EUR</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={save} disabled={saving} className="bg-hero text-primary-foreground border-0 shadow-pool">
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </div>
  );
}
