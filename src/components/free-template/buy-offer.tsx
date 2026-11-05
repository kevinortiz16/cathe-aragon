import { Button } from "@/components/ui/button";
import type { Access } from "@/lib/free-template/server";
import { formatPrice } from "@/lib/format";

// Acceso gratis vencido o agotado: ofrecer comprar la misma plantilla.
export function BuyOffer({ access }: { access: Access }) {
  const p = access.product;
  if (!p || !p.active || !p.price_cents) {
    return (
      <div className="mt-6">
        <Button href="/tienda/plantillas" variant="outline">Ver plantillas</Button>
      </div>
    );
  }
  return (
    <>
      <p className="mt-2">
        Puedes comprar <strong>{p.name}</strong> por {formatPrice(p.price_cents, p.currency ?? "usd")} y
        descargarla cuando quieras desde tu cuenta.
      </p>
      <div className="mt-6">
        <Button href={`/tienda/${p.slug}`}>Comprar plantilla</Button>
      </div>
    </>
  );
}
