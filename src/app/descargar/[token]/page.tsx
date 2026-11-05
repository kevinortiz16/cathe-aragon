import Link from "next/link";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { FreeTemplateDownloadButton } from "@/components/free-template/download-button";
import { checkAccess } from "@/lib/free-template/server";
import { BuyOffer } from "@/components/free-template/buy-offer";
import { MAX_FREE_DOWNLOADS } from "@/lib/free-template/config";
import { SUBSCRIBE_ENABLED } from "@/lib/flags";

// Solo lectura: valida el token y muestra un botón. NO cambia ningún estado,
// porque los escáneres de correo abren los enlaces automáticamente.
// La descarga (y el cambio a "confirmed") ocurre en POST /api/descargar.

export const metadata: Metadata = {
  title: "Tu descarga | TATAKOA",
  robots: { index: false, follow: false },
  // El token va en la URL: que no salga en el Referer hacia otros sitios.
  referrer: "no-referrer",
};

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function DescargarPage({ params }: PageProps) {
  const { token } = await params;

  let state: Awaited<ReturnType<typeof checkAccess>>;
  try {
    state = await checkAccess(token);
  } catch {
    return (
      <Shell title="Algo salió mal">
        <p>No pudimos revisar tu enlace. Recarga la página en un momento.</p>
      </Shell>
    );
  }

  switch (state.kind) {
    case "invalid":
      return (
        <Shell title="Este enlace no es válido">
          <p>
            Puede que hayas pedido un enlace nuevo (el anterior deja de funcionar) o que esté incompleto.
            Revisa el correo más reciente{SUBSCRIBE_ENABLED ? " o pide la plantilla otra vez" : ""}.
          </p>
          {SUBSCRIBE_ENABLED && (
            <div className="mt-6">
              <Button href="/planes">Pedir mi plantilla</Button>
            </div>
          )}
        </Shell>
      );

    case "expired":
    case "promo-ended":
      return (
        <Shell title={state.kind === "expired" ? "Tu acceso gratis venció" : "La promo de plantillas gratis terminó"}>
          <BuyOffer access={state.access} />
        </Shell>
      );

    case "limit":
      return (
        <Shell title="Ya usaste tus descargas">
          <p>Este enlace permite {MAX_FREE_DOWNLOADS} descargas y ya las usaste.</p>
          <BuyOffer access={state.access} />
        </Shell>
      );

    case "ok": {
      const { product, downloads } = state.access;
      return (
        <Shell title={product?.name ?? "Tu plantilla"}>
          <p>Tu plantilla gratis está lista. Toca el botón para descargarla.</p>
          <p className="text-xs text-tatakoa-charcoal/50 mt-2">
            Te quedan {MAX_FREE_DOWNLOADS - downloads} de {MAX_FREE_DOWNLOADS} descargas.
          </p>
          <div className="mt-6">
            <FreeTemplateDownloadButton token={token} />
          </div>
        </Shell>
      );
    }
  }
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 md:py-24">
      <h1 className="text-2xl md:text-3xl font-semibold mb-4">{title}</h1>
      <div className="text-tatakoa-charcoal/70 leading-relaxed">{children}</div>
      <p className="mt-10 text-sm">
        <Link href="/planes" className="text-tatakoa-charcoal/60 hover:text-tatakoa-terracotta">
          ← Ver los planes de la semana
        </Link>
      </p>
    </div>
  );
}
