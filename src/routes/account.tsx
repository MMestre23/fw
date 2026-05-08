import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "Account — Finewater" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user, isClient, loading, refreshRoles } = useAuth();
  const nav = useNavigate();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && !user) nav({ to: "/login" }); }, [user, loading, nav]);

  const redeem = async () => {
    if (!code) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("redeem_verification_code", { _code: code });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (data) { toast.success("Verified! You can now place orders."); setCode(""); await refreshRoles(); }
    else toast.error("Invalid or expired code");
  };

  if (!user) return null;

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-10 max-w-4xl">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-display font-bold">Account</h1>
            <p className="text-muted-foreground">{user.email}</p>
          </div>
          <Badge variant={isClient ? "secondary" : "outline"}>{isClient ? "Verified client" : "Pending verification"}</Badge>
        </div>

        <div className="mt-6 flex gap-2">
          <Button asChild variant="outline"><Link to="/account">Overview</Link></Button>
          <Button asChild variant="outline"><Link to="/account/orders">My orders</Link></Button>
        </div>

        <Outlet />

        {!isClient && (
          <div className="mt-8 rounded-2xl bg-card border border-border p-6 shadow-card">
            <h3 className="font-display font-semibold text-lg">Enter verification code</h3>
            <p className="text-sm text-muted-foreground mt-1">Get one from your Finewater rep to unlock ordering.</p>
            <div className="mt-4 flex gap-2 max-w-md">
              <Input value={code} onChange={e => setCode(e.target.value)} placeholder="Code" className="h-11 rounded-xl" />
              <Button onClick={redeem} disabled={busy} className="bg-hero text-primary-foreground border-0 shadow-pool rounded-xl">Redeem</Button>
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}