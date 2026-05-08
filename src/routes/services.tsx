import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { fmtMoney } from "@/lib/utils-fmt";
import { Wrench, Clock, Sparkles } from "lucide-react";

export const Route = createFileRoute("/services")({
  head: () => ({ meta: [{ title: "Services — Finewater" }, { name: "description", content: "Pool maintenance, installation, and repair services." }] }),
  component: Services,
});

function Services() {
  const { data: services = [] } = useQuery({
    queryKey: ["services"],
    queryFn: async () => (await supabase.from("services").select("*").eq("status","active").order("name")).data ?? [],
  });

  return (
    <SiteLayout>
      <section className="container mx-auto px-4 py-12">
        <div className="max-w-2xl">
          <h1 className="text-4xl md:text-5xl font-display font-bold">Pro pool service</h1>
          <p className="mt-3 text-lg text-muted-foreground">From weekly cleanings to full equipment installations — our team has you covered.</p>
        </div>
        {services.length === 0 ? (
          <div className="mt-10 text-center py-16 rounded-3xl bg-soft border border-dashed border-border">
            <Sparkles className="w-10 h-10 text-primary/50 mx-auto mb-2" />
            <p className="text-muted-foreground">Services will appear here once added.</p>
          </div>
        ) : (
          <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map(s => (
              <Card key={s.id} className="rounded-2xl border-border hover:shadow-pool transition">
                <CardContent className="p-6">
                  <div className="w-11 h-11 rounded-xl bg-accent grid place-items-center mb-4"><Wrench className="w-5 h-5" /></div>
                  <div className="text-xs text-muted-foreground">{s.category}</div>
                  <h3 className="font-display font-semibold text-lg mt-1">{s.name}</h3>
                  <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{s.description}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="font-display font-bold text-xl">{fmtMoney(s.price, s.currency)}</div>
                    {s.duration_min && <div className="text-xs text-muted-foreground inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {s.duration_min} min</div>}
                  </div>
                  <Button asChild className="w-full mt-4 rounded-xl"><Link to="/contact">Request booking</Link></Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </SiteLayout>
  );
}