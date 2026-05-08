import { Link } from "@tanstack/react-router";
import { Waves } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-soft">
      <div className="container mx-auto px-4 py-12 grid gap-8 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-display font-bold text-lg">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-hero text-primary-foreground"><Waves className="w-5 h-5" /></span>
            Finewater
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Crystal-clear pools made simple. Pro-grade products and service for homes & businesses.</p>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Shop</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/catalog">All products</Link></li>
            <li><Link to="/services">Services</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Company</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/about">About</Link></li>
            <li><Link to="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Account</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/login">Sign in</Link></li>
            <li><Link to="/signup">Get verified</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Finewater. All rights reserved.
      </div>
    </footer>
  );
}