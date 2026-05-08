import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Menu, X, Waves } from "lucide-react";
import { useState } from "react";

export function Header() {
  const { user, isAdmin, signOut } = useAuth();
  const { count } = useCart();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const links = [
    { to: "/catalog", label: "Catalog" },
    { to: "/services", label: "Services" },
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact" },
  ] as const;

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/80 border-b border-border">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 font-display font-bold text-lg">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-hero text-primary-foreground shadow-pool">
            <Waves className="w-5 h-5" />
          </span>
          Finewater
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {links.map(l => (
            <Link key={l.to} to={l.to} className="px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition" activeProps={{ className: "text-foreground bg-muted" }}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/cart" className="relative p-2 rounded-lg hover:bg-muted">
            <ShoppingCart className="w-5 h-5" />
            {count > 0 && <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 grid place-items-center rounded-full">{count}</span>}
          </Link>
          {user ? (
            <>
              {isAdmin && <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex"><Link to="/admin">Admin</Link></Button>}
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/account">Account</Link></Button>
              <Button size="sm" variant="outline" onClick={async () => { await signOut(); nav({ to: "/" }); }}>Sign out</Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/login">Sign in</Link></Button>
              <Button asChild size="sm" className="bg-hero text-primary-foreground border-0 shadow-pool"><Link to="/signup">Get verified</Link></Button>
            </>
          )}
          <button className="md:hidden p-2 rounded-lg hover:bg-muted" onClick={() => setOpen(!open)} aria-label="menu">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden border-t border-border bg-background">
          <div className="container mx-auto px-4 py-3 flex flex-col gap-1">
            {links.map(l => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted">{l.label}</Link>
            ))}
            {user && <Link to="/account" onClick={() => setOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted">Account</Link>}
            {isAdmin && <Link to="/admin" onClick={() => setOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted">Admin</Link>}
          </div>
        </div>
      )}
    </header>
  );
}