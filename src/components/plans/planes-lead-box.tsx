import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import { SubscribeForm } from "@/components/forms/subscribe-form";
import { FreeTemplateForm } from "@/components/free-template/free-template-form";
import { isFreeTemplateCity, type FreeTemplateCity } from "@/lib/free-template/config";
import { getFreeProductsByCity, isPromoActive } from "@/lib/free-template/server";
import { SUBSCRIBE_ENABLED } from "@/lib/flags";

// Caja de conversión para /planes. Mientras dure la promo, pide ciudad + correo
// para mandar la plantilla gratis (en /planes/[city] la ciudad viene elegida).
// Sin promo: el formulario de siempre para recibir los planes de cada semana.
// Con la bandera de suscripción apagada no hay formulario: solo la plantilla
// destacada (o nada, si no hay productos).
export async function PlanesLeadBox({ source, city }: { source: string; city?: string }) {
  if (!SUBSCRIBE_ENABLED) return <FeaturedTemplateOnly />;

  const [product, promo, freeByCity] = await Promise.all([
    getFeaturedTemplate(),
    isPromoActive(),
    getFreeProductsByCity(),
  ]);

  const availableCities = Object.keys(freeByCity) as FreeTemplateCity[];

  return (
    <section className="rounded-3xl bg-tatakoa-charcoal text-white p-6 md:p-10 grid gap-8 md:grid-cols-2 md:items-center">
      {promo ? (
        <FreeTemplateForm
          source={source}
          availableCities={availableCities}
          defaultCity={isFreeTemplateCity(city) ? city : undefined}
        />
      ) : (
        <SubscribeForm
          source={source}
          tone="dark"
          title="Los planes de la semana, en tu correo"
          text="Cada semana te mandamos los mejores planes de DC, New York y Miami antes del fin de semana."
          buttonLabel="Quiero los planes"
          successText="¡Listo! Te escribimos antes del fin de semana."
        />
      )}
      {product && <FeaturedTemplateCard product={product} />}
    </section>
  );
}

type FeaturedProduct = {
  name: string;
  slug: string;
  description: string | null;
  price_cents: number;
  currency: string;
};

async function getFeaturedTemplate(): Promise<FeaturedProduct | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("name, slug, description, price_cents, currency")
    .eq("active", true)
    .eq("product_type", "digital")
    .eq("free_for_subscribers", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

async function FeaturedTemplateOnly() {
  const product = await getFeaturedTemplate();
  if (!product) return null;
  return (
    <section className="rounded-3xl bg-tatakoa-charcoal text-white p-6 md:p-10">
      <FeaturedTemplateCard product={product} />
    </section>
  );
}

function FeaturedTemplateCard({ product }: { product: FeaturedProduct }) {
  return (
    <Link
      href={`/tienda/${product.slug}`}
      className="block rounded-2xl bg-white/5 border border-white/10 p-6 hover:bg-white/10 transition-colors"
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-tatakoa-sand mb-2">
        {product.price_cents === 0 ? "Gratis" : "Plantilla destacada"}
      </p>
      <p className="text-lg font-semibold">{product.name}</p>
      {product.description && (
        <p className="text-sm text-white/70 mt-1 line-clamp-2">{product.description}</p>
      )}
      <p className="text-sm font-medium text-tatakoa-sand mt-3">
        {product.price_cents === 0
          ? "Descárgala gratis →"
          : `${formatPrice(product.price_cents, product.currency)} · Ver plantilla →`}
      </p>
    </Link>
  );
}
