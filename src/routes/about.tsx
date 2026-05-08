import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Droplets, Award, Users } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About — Finewater" }, { name: "description", content: "Who we are and why we do pools right." }] }),
  component: About,
});

function About() {
  return (
    <SiteLayout>
      <section className="container mx-auto px-4 py-16 max-w-3xl">
        <h1 className="text-4xl md:text-5xl font-display font-bold">About Finewater</h1>
        <p className="mt-5 text-lg text-muted-foreground">We're pool people. We supply, service, and stand behind the chemistry, equipment, and accessories that keep water crystal-clear all year.</p>
        <div className="mt-12 grid md:grid-cols-3 gap-5">
          {[
            { icon: Droplets, t: "Water-first", d: "Every product we stock is tested in real pools — not just labs." },
            { icon: Award, t: "Trusted brands", d: "Curated catalog from the names operators rely on." },
            { icon: Users, t: "Real humans", d: "Talk to our team, not a chatbot, when you need advice." },
          ].map((v, i) => (
            <div key={i} className="rounded-2xl border border-border p-6 bg-card">
              <div className="w-11 h-11 rounded-xl bg-accent grid place-items-center mb-3"><v.icon className="w-5 h-5" /></div>
              <h3 className="font-display font-semibold text-lg">{v.t}</h3>
              <p className="text-sm text-muted-foreground mt-2">{v.d}</p>
            </div>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}