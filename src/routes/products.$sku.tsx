import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fmtMoney } from "@/lib/utils-fmt";
import { useCart } from "@/lib/cart";
import { Waves, ShoppingCart, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/products/$sku")({
  component: ProductPage,
});

function ProductPage() {
  const { sku } = useParams({ from: "/products/$sku" });
  const { add } = useCart();
  const { data: product, isLoading } = useQuery({
    queryKey: ["product", sku],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("*").eq("sku", sku).maybeSingle();
      return data;
    },
  });

  if (isLoading) return <SiteLayout><div className="container mx-auto px-4 py-16">Loading…</div></SiteLayout>;
  if (!product) return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-display font-bold">Product not found</h1>
        <Button asChild className="mt-6"><Link to="/catalog">Back to catalog</Link></Button>
      </div>
    </SiteLayout>
  );

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-10">
        <Link to="/catalog" className="text-sm text-muted-foreground inline-flex items-center gap-1 hover:text-foreground"><ArrowLeft className="w-4 h-4" /> Catalog</Link>
        <div className="mt-6 grid md:grid-cols-2 gap-10">
          <div className="aspect-square rounded-3xl bg-soft grid place-items-center overflow-hidden">
            {product.image_url ? <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" /> : <Waves className="w-32 h-32 text-primary/40" />}
          </div>
          <div>
            <div className="text-sm text-muted-foreground">{product.category}{product.subcategory ? ` · ${product.subcategory}` : ""}</div>
            <h1 className="text-3xl md:text-4xl font-display font-bold mt-1">{product.name}</h1>
            <div className="mt-3 flex items-center gap-3">
              <div className="text-3xl font-display font-bold">{fmtMoney(product.price, product.currency)}</div>
              {product.stock > 0 ? <Badge variant="secondary">{product.stock} in stock</Badge> : <Badge variant="destructive">Out of stock</Badge>}
            </div>
            <p className="mt-5 text-muted-foreground">{product.description}</p>

            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              {product.brand && <div><dt className="text-muted-foreground">Brand</dt><dd className="font-medium">{product.brand}</dd></div>}
              {product.size_volume && <div><dt className="text-muted-foreground">Size</dt><dd className="font-medium">{product.size_volume}</dd></div>}
              {product.chemical_type && <div><dt className="text-muted-foreground">Type</dt><dd className="font-medium">{product.chemical_type}</dd></div>}
              {product.unit && <div><dt className="text-muted-foreground">Unit</dt><dd className="font-medium">{product.unit}</dd></div>}
              <div><dt className="text-muted-foreground">SKU</dt><dd className="font-medium">{product.sku}</dd></div>
            </dl>

            <Button onClick={() => add(product.id, 1)} disabled={product.stock <= 0} size="lg" className="mt-8 bg-hero text-primary-foreground border-0 shadow-pool rounded-xl h-12 px-6">
              <ShoppingCart className="w-4 h-4 mr-2" /> Add to cart
            </Button>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}