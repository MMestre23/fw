import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — Finewater" }] }),
  component: LoginPage,
});

function LoginPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Welcome back");
    nav({ to: "/account" });
  };

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-16 max-w-md">
        <h1 className="text-3xl font-display font-bold">Sign in</h1>
        <p className="text-muted-foreground mt-1">Welcome back to Finewater.</p>
        <form onSubmit={submit} className="mt-8 space-y-4 bg-card border border-border rounded-2xl p-6 shadow-card">
          <div><Label htmlFor="e">Email</Label><Input id="e" type="email" required value={email} onChange={e => setEmail(e.target.value)} className="mt-1 h-11 rounded-xl" /></div>
          <div><Label htmlFor="p">Password</Label><Input id="p" type="password" required value={password} onChange={e => setPassword(e.target.value)} className="mt-1 h-11 rounded-xl" /></div>
          <Button type="submit" disabled={loading} className="w-full bg-hero text-primary-foreground border-0 shadow-pool rounded-xl h-11">{loading ? "Signing in…" : "Sign in"}</Button>
          <p className="text-sm text-center text-muted-foreground">No account yet? <Link to="/signup" className="text-primary font-medium">Sign up</Link></p>
        </form>
      </div>
    </SiteLayout>
  );
}