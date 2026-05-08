import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export type CartItem = {
  id: string;
  product_id: string;
  quantity: number;
  product?: { id: string; sku: string; name: string; price: number; image_url: string | null; stock: number; currency: string };
};

type CartCtx = {
  items: CartItem[];
  count: number;
  subtotal: number;
  loading: boolean;
  add: (productId: string, qty?: number) => Promise<void>;
  update: (id: string, qty: number) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  reload: () => Promise<void>;
};

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isClient } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    if (!user) { setItems([]); return; }
    setLoading(true);
    const { data } = await supabase
      .from("cart_items")
      .select("id, product_id, quantity, product:products(id, sku, name, price, image_url, stock, currency)")
      .eq("user_id", user.id);
    setItems((data ?? []) as unknown as CartItem[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { reload(); }, [reload]);

  const add = async (productId: string, qty = 1) => {
    if (!user) { toast.error("Please sign in to add to cart"); return; }
    if (!isClient) { toast.error("Your account needs verification before ordering."); return; }
    const existing = items.find(i => i.product_id === productId);
    if (existing) {
      await supabase.from("cart_items").update({ quantity: existing.quantity + qty }).eq("id", existing.id);
    } else {
      await supabase.from("cart_items").insert({ user_id: user.id, product_id: productId, quantity: qty });
    }
    await reload();
    toast.success("Added to cart");
  };
  const update = async (id: string, qty: number) => {
    if (qty < 1) return remove(id);
    await supabase.from("cart_items").update({ quantity: qty }).eq("id", id);
    await reload();
  };
  const remove = async (id: string) => {
    await supabase.from("cart_items").delete().eq("id", id);
    await reload();
  };
  const clear = async () => {
    if (!user) return;
    await supabase.from("cart_items").delete().eq("user_id", user.id);
    await reload();
  };

  const count = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + i.quantity * Number(i.product?.price ?? 0), 0);

  return <Ctx.Provider value={{ items, count, subtotal, loading, add, update, remove, clear, reload }}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be inside CartProvider");
  return v;
}