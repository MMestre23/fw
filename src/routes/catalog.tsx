import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useMemo, useState } from "react";
import { fmtMoney } from "@/lib/utils-fmt";
import { Search, Waves } from "lucide-react";

export const Route = createFileRoute("/catalog")({
  head: () => ({ meta: [{ title: "Catalog — Finewater" }, { name: "description", content: "Browse all Finewater pool products." }] }),
  component: Catalog,
});

function Catalog() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("");
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("*").eq("status","active").order("name");
      return data ?? [];
    },
  });
  const categories = useMemo(() => Array.from(new Set(products.map(p => p.category).filter(Boolean))) as string[], [products]);
  const filtered = products.filter(p => (!cat || p.category === cat) && (!q || (p.name + " " + p.description + " " + p.sku).toLowerCase().includes(q.toLowerCase())));

  return (
    <SiteLayout>
      <section className="container mx-auto px-4 py-10">
        <h1 className="text-4xl font-display font-bold">Catalog</h1>
        <p className="text-muted-foreground mt-1">{filtered.length} products</p>

        <div className="mt-6 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search products…" value={q} onChange={e => setQ(e.target.value)} className="pl-9 h-11 rounded-xl" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => setCat("")} className={`px-3 py-1.5 rounded-full text-sm border transition ${!cat ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:bg-muted"}`}>All</button>
          {categories.map(c => (
            <button key={c} onClick={() => setCat(c)} className={`px-3 py-1.5 rounded-full text-sm border transition ${cat === c ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:bg-muted"}`}>{c}</button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-10 text-center py-16 rounded-3xl bg-soft border border-dashed border-border">
            <Waves className="w-10 h-10 text-primary/50 mx-auto mb-2" />
            <p className="text-muted-foreground">No products match your filters.</p>
          </div>
        ) : (
          <div className="mt-6 grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map(p => (
              <Link key={p.id} to="/products/$sku" params={{ sku: p.sku }} className="group">
                <Card className="rounded-2xl overflow-hidden hover:shadow-pool transition border-border">
                  <div className="aspect-square bg-soft grid place-items-center">
                    {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition" /> : <Waves className="w-16 h-16 text-primary/40" />}
                  </div>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{p.category}</span>
                      {p.stock <= 0 && <Badge variant="destructive">Out</Badge>}
                    </div>
                    <div className="font-semibold line-clamp-1">{p.name}</div>
                    <div className="mt-1 font-display font-bold">{fmtMoney(p.price, p.currency)}</div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </SiteLayout>
  );
}