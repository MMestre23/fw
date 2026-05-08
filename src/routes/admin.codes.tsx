import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Copy, Trash2 } from "lucide-react";

export const Route = createFileRoute("/admin/codes")({ component: Codes });

function gen() { return Array.from({length: 8}, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random()*31)]).join(""); }

function Codes() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [code, setCode] = useState(gen());
  const [maxUses, setMaxUses] = useState(1);
  const [note, setNote] = useState("");

  const { data: codes = [] } = useQuery({
    queryKey: ["codes"],
    queryFn: async () => (await supabase.from("verification_codes").select("*").order("created_at",{ascending:false})).data ?? [],
  });

  const create = async () => {
    const { error } = await supabase.from("verification_codes").insert({ code, max_uses: maxUses, note, created_by: user?.id });
    if (error) return toast.error(error.message);
    toast.success("Code created"); setCode(gen()); setNote("");
    qc.invalidateQueries({ queryKey: ["codes"] });
  };
  const del = async (id: string) => { await supabase.from("verification_codes").delete().eq("id", id); qc.invalidateQueries({ queryKey: ["codes"] }); };

  return (
    <div>
      <h1 className="text-3xl font-display font-bold">Verification codes</h1>
      <p className="text-sm text-muted-foreground mt-1">Share these with clients so they can verify their account at signup.</p>
      <div className="mt-6 rounded-2xl bg-card border border-border p-5 grid sm:grid-cols-4 gap-3">
        <div><Label>Code</Label><Input value={code} onChange={e => setCode(e.target.value.toUpperCase())} /></div>
        <div><Label>Max uses</Label><Input type="number" min={1} value={maxUses} onChange={e => setMaxUses(Number(e.target.value))} /></div>
        <div className="sm:col-span-2"><Label>Note</Label><Input value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Acme Pools" /></div>
        <div className="sm:col-span-4"><Button onClick={create} className="bg-hero text-primary-foreground border-0 shadow-pool">Create code</Button></div>
      </div>

      <div className="mt-6 rounded-2xl bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left"><tr><th className="p-3">Code</th><th className="p-3">Uses</th><th className="p-3">Note</th><th className="p-3">Created</th><th></th></tr></thead>
          <tbody>
            {codes.map(c => (
              <tr key={c.id} className="border-t border-border">
                <td className="p-3 font-mono">{c.code}</td>
                <td className="p-3">{c.used_count} / {c.max_uses}</td>
                <td className="p-3 text-muted-foreground">{c.note}</td>
                <td className="p-3 text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</td>
                <td className="p-3 text-right">
                  <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(c.code); toast.success("Copied"); }}><Copy className="w-4 h-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => del(c.id)}><Trash2 className="w-4 h-4" /></Button>
                </td>
              </tr>
            ))}
            {codes.length === 0 && <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">No codes yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}