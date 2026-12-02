import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPrice } from "@/lib/format";
import { DownloadButton } from "@/components/tienda/download-button";
import { FreeTemplateDownloadButton } from "@/components/free-template/download-button";
import { BuyOffer } from "@/components/free-template/buy-offer";
import { checkAccessForSubscriber, type AccessState } from "@/lib/free-template/server";
import { MAX_FREE_DOWNLOADS } from "@/lib/free-template/config";
import { findSubscriberForUser } from "@/lib/accounts/server";

export const metadata = {
  title: "Mis descargas | TATAKOA",
  robots: { index: false, follow: false },
};

const DAY_MS = 24 * 60 * 60 * 1000;

// Días que faltan (redondeado hacia arriba; mínimo 1 si sigue vigente).
function daysUntil(iso: string): number {
  return Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS));
}

export default async function DescargasPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login?next=/cuenta/descargas");
  }

  const admin = createAdminClient();

  // Plantilla gratis del suscriptor (si tiene). Un error aquí no tumba la página.
  let free: AccessState | null = null;
  let freeError = false;
  try {
    const subscriber = await findSubscriberForUser(admin, user);
    if (subscriber) free = await checkAccessForSubscriber(subscriber.id, admin);
  } catch {
    freeError = true;
  }

  const { data: orders, error } = await admin
    .from("orders")
    .select("id, amount_cents, created_at, products(id, name, slug, file_format)")
    .eq("user_id", user.id)
    .eq("status", "completed")
    .order("created_at", { ascending: false });
  if (error) console.error("[cuenta/descargas] Error al leer órdenes:", error);

  const purchases = (orders ?? [])
    .map((o) => ({ ...o, product: Array.isArray(o.products) ? o.products[0] : o.products }))
    .filter((o) => o.product);
  const ownedIds = new Set(purchases.map((o) => o.product!.id));

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold mb-2">Mis descargas</h1>
      <p className="text-tatakoa-charcoal/60 mb-10">
        Tu plantilla gratis y lo que has comprado, en un solo lugar.
      </p>

      {freeError && (
        <p className="mb-8 rounded-2xl border border-black/5 p-5 text-sm text-tatakoa-charcoal/60">
          No pudimos revisar tu plantilla gratis. Recarga la página en un momento.
        </p>
      )}

      {free && free.kind !== "invalid" && (
        <section className="mb-12">
          <h2 className="text-lg font-semibold mb-4">Plantilla gratis</h2>
          <FreeTemplateCard state={free} owned={!!free.access.product && ownedIds.has(free.access.product.id)} />
        </section>
      )}

      <section>
        <h2 className="text-lg font-semibold mb-4">Compras</h2>

        {error && (
          <p className="text-sm text-tatakoa-charcoal/60 mb-4">No pudimos cargar tus compras. Recarga la página.</p>
        )}

        {!error && purchases.length === 0 && (
          <div className="text-center py-12 border border-black/5 rounded-2xl">
            <p className="text-tatakoa-charcoal/50 mb-4">Todavía no tienes compras.</p>
            <Link href="/tienda" className="text-tatakoa-terracotta font-medium hover:underline">
              Ver tienda
            </Link>
          </div>
        )}

        <div className="space-y-4">
          {purchases.map(({ id, created_at, amount_cents, product }) => (
            <div
              key={id}
              className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border border-black/5 rounded-2xl p-5"
            >
              <div>
                <p className="font-medium">{product!.name}</p>
                <p className="text-sm text-tatakoa-charcoal/50">
                  {product!.file_format} · Comprado el{" "}
                  {new Date(created_at).toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}{" "}
                  · {formatPrice(amount_cents)}
                </p>
              </div>
              <DownloadButton productId={product!.id} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function FreeTemplateCard({ state, owned }: { state: Exclude<AccessState, { kind: "invalid" }>; owned: boolean }) {
  const { access } = state;
  const name = access.product?.name ?? "Tu plantilla";

  if (state.kind === "ok") {
    const daysLeft = daysUntil(access.expiresAt);
    return (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border border-black/5 rounded-2xl p-5">
        <div>
          <p className="font-medium">{name}</p>
          <p className="text-sm text-tatakoa-charcoal/50">
            {daysLeft === 1 ? "Vence en 1 día" : `Vence en ${daysLeft} días`} · {access.downloads} de{" "}
            {MAX_FREE_DOWNLOADS} descargas usadas
          </p>
        </div>
        <FreeTemplateDownloadButton />
      </div>
    );
  }

  const title =
    state.kind === "limit"
      ? `Ya usaste tus ${MAX_FREE_DOWNLOADS} descargas`
      : state.kind === "expired"
        ? "Tu acceso gratis venció"
        : "La promo de plantillas gratis terminó";

  return (
    <div className="border border-black/5 rounded-2xl p-5 text-tatakoa-charcoal/70">
      <p className="font-medium text-tatakoa-charcoal">{name}</p>
      <p className="text-sm text-tatakoa-charcoal/50 mb-2">{title}</p>
      {owned ? (
        <p className="text-sm">Ya la compraste: descárgala abajo, en tus compras.</p>
      ) : (
        <BuyOffer access={access} />
      )}
    </div>
  );
}
