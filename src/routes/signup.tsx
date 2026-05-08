import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Get verified — Finewater" }] }),
  component: SignupPage,
});

function SignupPage() {
  const nav = useNavigate();
  const { refreshRoles } = useAuth();
  const [form, setForm] = useState({ email: "", password: "", full_name: "", phone: "", company: "", code: "" });
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: form.full_name, phone: form.phone, company: form.company },
      },
    });
    if (error) { setLoading(false); toast.error(error.message); return; }

    // If a verification code was provided and we're already signed in, redeem it
    if (form.code && data.session) {
      const { data: ok } = await supabase.rpc("redeem_verification_code", { _code: form.code });
      if (ok) { toast.success("Account verified — you can place orders now."); }
      else { toast.warning("Account created, but the verification code wasn't valid. You can redeem one later in your account."); }
      await refreshRoles();
      setLoading(false);
      nav({ to: "/account" });
      return;
    }

    setLoading(false);
    if (!data.session) {
      toast.success("Check your email to confirm your account.");
      nav({ to: "/login" });
    } else {
      toast.success("Account created");
      nav({ to: "/account" });
    }
  };

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-12 max-w-md">
        <h1 className="text-3xl font-display font-bold">Create your account</h1>
        <p className="text-muted-foreground mt-1">Add your verification code now or later to unlock ordering.</p>
        <form onSubmit={submit} className="mt-8 space-y-4 bg-card border border-border rounded-2xl p-6 shadow-card">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Full name</Label><Input required value={form.full_name} onChange={e => set("full_name", e.target.value)} className="mt-1 h-11 rounded-xl" /></div>
            <div><Label>Phone</Label><Input value={form.phone} onChange={e => set("phone", e.target.value)} className="mt-1 h-11 rounded-xl" /></div>
          </div>
          <div><Label>Company (optional)</Label><Input value={form.company} onChange={e => set("company", e.target.value)} className="mt-1 h-11 rounded-xl" /></div>
          <div><Label>Email</Label><Input type="email" required value={form.email} onChange={e => set("email", e.target.value)} className="mt-1 h-11 rounded-xl" /></div>
          <div><Label>Password</Label><Input type="password" required minLength={6} value={form.password} onChange={e => set("password", e.target.value)} className="mt-1 h-11 rounded-xl" /></div>
          <div>
            <Label>Verification code (optional)</Label>
            <Input value={form.code} onChange={e => set("code", e.target.value)} placeholder="From your Finewater rep" className="mt-1 h-11 rounded-xl" />
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-hero text-primary-foreground border-0 shadow-pool rounded-xl h-11">{loading ? "Creating…" : "Create account"}</Button>
          <p className="text-sm text-center text-muted-foreground">Already have an account? <Link to="/login" className="text-primary font-medium">Sign in</Link></p>
        </form>
      </div>
    </SiteLayout>
  );
}