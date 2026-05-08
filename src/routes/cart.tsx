import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { fmtMoney } from "@/lib/utils-fmt";
import { Trash2, Minus, Plus, Waves } from "lucide-react";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Cart — Finewater" }] }),
  component: CartPage,
});

function CartPage() {
  const { items, subtotal, update, remove } = useCart();
  const { user, isClient } = useAuth();
  const nav = useNavigate();

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-10 max-w-4xl">
        <h1 className="text-3xl font-display font-bold">Your cart</h1>
        {items.length === 0 ? (
          <div className="mt-8 text-center py-16 rounded-3xl bg-soft border border-dashed border-border">
            <Waves className="w-10 h-10 text-primary/50 mx-auto mb-2" />
            <p className="text-muted-foreground">Your cart is empty.</p>
            <Button asChild className="mt-4"><Link to="/catalog">Browse catalog</Link></Button>
          </div>
        ) : (
          <div className="mt-8 grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-3">
              {items.map(it => (
                <div key={it.id} className="flex items-center gap-4 p-4 rounded-2xl bg-card border border-border">
                  <div className="w-16 h-16 rounded-xl bg-soft grid place-items-center overflow-hidden">
                    {it.product?.image_url ? <img src={it.product.image_url} alt={it.product?.name} className="w-full h-full object-cover" /> : <Waves className="w-6 h-6 text-primary/40" />}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold">{it.product?.name}</div>
                    <div className="text-sm text-muted-foreground">{fmtMoney(it.product?.price ?? 0, it.product?.currency)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="icon" variant="outline" onClick={() => update(it.id, it.quantity - 1)}><Minus className="w-3 h-3" /></Button>
                    <span className="w-6 text-center">{it.quantity}</span>
                    <Button size="icon" variant="outline" onClick={() => update(it.id, it.quantity + 1)}><Plus className="w-3 h-3" /></Button>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => remove(it.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-card border border-border p-6 h-fit shadow-card">
              <h3 className="font-display font-semibold text-lg">Summary</h3>
              <div className="mt-4 flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>{fmtMoney(subtotal)}</span></div>
              <div className="mt-2 text-xs text-muted-foreground">Shipping & tax calculated at checkout.</div>
              {!user ? (
                <Button asChild className="w-full mt-6 rounded-xl"><Link to="/login">Sign in to checkout</Link></Button>
              ) : !isClient ? (
                <div className="mt-6 text-sm rounded-xl bg-accent/40 p-3 border border-border">Your account isn't verified yet. <Link to="/account" className="font-medium text-primary">Add a code</Link> to unlock checkout.</div>
              ) : (
                <Button onClick={() => nav({ to: "/checkout" })} className="w-full mt-6 bg-hero text-primary-foreground border-0 shadow-pool rounded-xl">Checkout</Button>
              )}
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}