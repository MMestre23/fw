import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmtMoney } from "@/lib/utils-fmt";
import { toast } from "sonner";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout — Finewater" }] }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { user, isClient, loading } = useAuth();
  const { items, subtotal, clear, reload } = useCart();
  const nav = useNavigate();
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState("bank_transfer");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) nav({ to: "/login" });
    else if (!isClient) nav({ to: "/account" });
  }, [user, isClient, loading, nav]);

  const place = async () => {
    if (!user) return;
    if (items.length === 0) { toast.error("Your cart is empty"); return; }
    setPlacing(true);
    const orderNumber = `FW-${Date.now().toString().slice(-8)}`;
    const total = subtotal;
    const { data: order, error } = await supabase.from("orders").insert({
      order_number: orderNumber,
      user_id: user.id,
      shipping_address: address,
      notes,
      payment_method: method,
      subtotal,
      total,
    }).select().single();
    if (error || !order) { setPlacing(false); toast.error(error?.message ?? "Could not place order"); return; }
    const itemsPayload = items.map(i => ({
      order_id: order.id,
      product_id: i.product_id,
      product_name: i.product?.name ?? "",
      sku: i.product?.sku,
      quantity: i.quantity,
      unit_price: i.product?.price ?? 0,
    }));
    await supabase.from("order_items").insert(itemsPayload);
    await clear();
    await reload();
    setPlacing(false);
    toast.success("Order placed!");
    nav({ to: "/account/orders" });
  };

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-10 max-w-4xl grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <h1 className="text-3xl font-display font-bold">Checkout</h1>
          <div className="rounded-2xl bg-card border border-border p-6 space-y-4">
            <div><Label>Shipping address</Label><Textarea value={address} onChange={e => setAddress(e.target.value)} rows={3} className="mt-1 rounded-xl" required /></div>
            <div><Label>Order notes (optional)</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="mt-1 rounded-xl" /></div>
            <div>
              <Label>Payment method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger className="mt-1 h-11 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank transfer</SelectItem>
                  <SelectItem value="cash">Cash on delivery</SelectItem>
                  <SelectItem value="on_account">On account</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="rounded-2xl bg-card border border-border p-6 h-fit shadow-card">
          <h3 className="font-display font-semibold text-lg">Your order</h3>
          <div className="mt-3 space-y-2 text-sm">
            {items.map(i => (
              <div key={i.id} className="flex justify-between"><span className="line-clamp-1">{i.quantity}× {i.product?.name}</span><span>{fmtMoney((i.product?.price ?? 0) * i.quantity)}</span></div>
            ))}
          </div>
          <div className="border-t border-border mt-4 pt-4 flex justify-between font-display font-bold"><span>Total</span><span>{fmtMoney(subtotal)}</span></div>
          <Button onClick={place} disabled={placing || !address} className="w-full mt-6 bg-hero text-primary-foreground border-0 shadow-pool rounded-xl">{placing ? "Placing…" : "Place order"}</Button>
        </div>
      </div>
    </SiteLayout>
  );
}