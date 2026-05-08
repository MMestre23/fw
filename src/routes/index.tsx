import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fmtMoney } from "@/lib/utils-fmt";
import { motion } from "framer-motion";
import { Droplets, Sparkles, Truck, ShieldCheck, Waves, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Finewater — Crystal-clear pools, made simple" },
      { name: "description", content: "Pool chemicals, equipment, and pro service. Trusted by homeowners and operators." },
      { property: "og:title", content: "Finewater — Crystal-clear pools" },
      { property: "og:description", content: "Shop pool chemicals & equipment, book pro service." },
    ],
  }),
  component: Home,
});

function Home() {
  const { data: featured } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("id,sku,name,price,image_url,category,currency").eq("status", "active").order("created_at", { ascending: false }).limit(8);
      return data ?? [];
    },
  });

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-soft" />
        <div className="absolute -top-32 -right-20 w-[500px] h-[500px] rounded-full bg-hero opacity-40 blur-3xl" />
        <div className="container mx-auto px-4 pt-16 pb-24 relative grid md:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card border border-border text-xs font-medium text-muted-foreground">
              <Sparkles className="w-3.5 h-3.5 text-primary" /> New season — fresh stock arriving weekly
            </div>
            <h1 className="mt-5 text-4xl md:text-6xl font-bold tracking-tight font-display">
              Crystal-clear pools, <span className="bg-clip-text text-transparent bg-hero">made simple.</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-md">
              Shop pro-grade chemicals, equipment, and accessories. Book Finewater service in a tap.
            </p>
            <div className="mt-8 flex gap-3 flex-wrap">
              <Button asChild size="lg" className="bg-hero text-primary-foreground border-0 shadow-pool h-12 px-6 rounded-xl">
                <Link to="/catalog">Shop catalog <ArrowRight className="w-4 h-4 ml-1" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-6 rounded-xl">
                <Link to="/services">Book a service</Link>
              </Button>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }} className="relative">
            <div className="aspect-square rounded-3xl bg-hero shadow-pool grid place-items-center text-primary-foreground">
              <Waves className="w-40 h-40 opacity-90" />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-card rounded-2xl shadow-card p-4 flex items-center gap-3 border border-border">
              <div className="w-10 h-10 rounded-xl bg-accent grid place-items-center"><Droplets className="w-5 h-5" /></div>
              <div>
                <div className="text-xs text-muted-foreground">Tested & approved</div>
                <div className="font-semibold text-sm">Pool-pro grade</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* WHY */}
      <section className="container mx-auto px-4 py-16 grid md:grid-cols-3 gap-6">
        {[
          { icon: ShieldCheck, title: "Verified clients only at checkout", desc: "We keep the catalog public. To order, get a verification code from our team." },
          { icon: Truck, title: "Fast local delivery", desc: "Most orders ship within 24 hours. Free delivery on big-ticket equipment." },
          { icon: Sparkles, title: "Backed by experts", desc: "Decades of pool chemistry experience — ask us anything." },
        ].map((f, i) => (
          <Card key={i} className="border-border rounded-2xl">
            <CardContent className="p-6">
              <div className="w-11 h-11 rounded-xl bg-accent grid place-items-center mb-4"><f.icon className="w-5 h-5" /></div>
              <h3 className="font-display font-semibold text-lg">{f.title}</h3>
              <p className="text-sm text-muted-foreground mt-2">{f.desc}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* FEATURED */}
      <section className="container mx-auto px-4 pb-20">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-3xl font-display font-bold">Fresh in stock</h2>
            <p className="text-muted-foreground">Hand-picked best sellers</p>
          </div>
          <Button asChild variant="ghost"><Link to="/catalog">View all <ArrowRight className="w-4 h-4 ml-1" /></Link></Button>
        </div>
        {featured && featured.length === 0 ? (
          <div className="text-center py-16 rounded-3xl bg-soft border border-dashed border-border">
            <p className="text-muted-foreground">Catalog will appear here once products are imported.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {(featured ?? []).map(p => (
              <Link key={p.id} to="/products/$sku" params={{ sku: p.sku }} className="group">
                <Card className="overflow-hidden rounded-2xl hover:shadow-pool transition border-border">
                  <div className="aspect-square bg-soft grid place-items-center overflow-hidden">
                    {p.image_url
                      ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                      : <Waves className="w-16 h-16 text-primary/40" />}
                  </div>
                  <CardContent className="p-4">
                    <div className="text-xs text-muted-foreground">{p.category}</div>
                    <div className="font-semibold line-clamp-1">{p.name}</div>
                    <div className="mt-1 font-display font-bold">{fmtMoney(p.price, p.currency)}</div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 pb-24">
        <div className="rounded-3xl bg-hero text-primary-foreground p-10 md:p-14 shadow-pool grid md:grid-cols-2 gap-6 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-display font-bold">Ready to dive in?</h2>
            <p className="mt-3 opacity-90 max-w-md">Create an account and get verified to unlock client pricing and ordering.</p>
          </div>
          <div className="flex md:justify-end gap-3">
            <Button asChild size="lg" variant="secondary" className="rounded-xl"><Link to="/signup">Sign up</Link></Button>
            <Button asChild size="lg" variant="outline" className="rounded-xl bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"><Link to="/contact">Talk to us</Link></Button>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}