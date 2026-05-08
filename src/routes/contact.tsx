import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Mail, Phone, MapPin } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact — Finewater" }, { name: "description", content: "Get in touch with the Finewater team." }] }),
  component: Contact,
});

function Contact() {
  const [submitting, setSubmitting] = useState(false);
  return (
    <SiteLayout>
      <section className="container mx-auto px-4 py-12 grid md:grid-cols-2 gap-10">
        <div>
          <h1 className="text-4xl font-display font-bold">Get in touch</h1>
          <p className="text-muted-foreground mt-3">Tell us what you need — products, service, or a verification code to start ordering.</p>
          <ul className="mt-8 space-y-4 text-sm">
            <li className="flex items-center gap-3"><Mail className="w-4 h-4 text-primary" /> hello@finewater.example</li>
            <li className="flex items-center gap-3"><Phone className="w-4 h-4 text-primary" /> +1 (555) 010-0010</li>
            <li className="flex items-center gap-3"><MapPin className="w-4 h-4 text-primary" /> 123 Pool Street, USA</li>
          </ul>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSubmitting(true); setTimeout(() => { setSubmitting(false); toast.success("Thanks — we'll get back within 1 business day."); (e.target as HTMLFormElement).reset(); }, 500); }} className="rounded-3xl bg-card border border-border p-6 shadow-card space-y-4">
          <Input required name="name" placeholder="Your name" className="h-11 rounded-xl" />
          <Input required type="email" name="email" placeholder="Email" className="h-11 rounded-xl" />
          <Input name="phone" placeholder="Phone (optional)" className="h-11 rounded-xl" />
          <Textarea required name="message" placeholder="How can we help?" rows={5} className="rounded-xl" />
          <Button type="submit" disabled={submitting} className="w-full bg-hero text-primary-foreground border-0 shadow-pool rounded-xl h-11">{submitting ? "Sending…" : "Send message"}</Button>
        </form>
      </section>
    </SiteLayout>
  );
}