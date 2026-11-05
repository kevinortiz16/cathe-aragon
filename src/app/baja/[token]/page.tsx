import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

// Baja de la lista. Abrir el enlace solo muestra la página; la baja se marca
// al tocar el botón (POST), porque los escáneres de correo abren los enlaces.

export const metadata: Metadata = {
  title: "Darte de baja | TATAKOA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ listo?: string }>;
}

async function unsubscribe(token: string) {
  "use server";
  if (!UUID_RE.test(token)) redirect(`/baja/${encodeURIComponent(token)}`);
  const { error } = await createAdminClient()
    .from("subscribers")
    .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
    .eq("unsubscribe_token", token)
    .neq("status", "unsubscribed");
  if (error) {
    console.error("[baja] Error al dar de baja:", error.message);
    throw new Error("No pudimos darte de baja. Intenta de nuevo.");
  }
  redirect(`/baja/${token}?listo=1`);
}

export default async function BajaPage({ params, searchParams }: PageProps) {
  const { token } = await params;
  const { listo } = await searchParams;

  let status: string | null = null;
  if (UUID_RE.test(token)) {
    const { data, error } = await createAdminClient()
      .from("subscribers")
      .select("status")
      .eq("unsubscribe_token", token)
      .maybeSingle();
    if (error) console.error("[baja] Error al leer suscriptor:", error.message);
    status = data?.status ?? null;
  }

  let body: React.ReactNode;
  if (!status) {
    body = (
      <>
        <h1 className="text-2xl md:text-3xl font-semibold mb-4">Enlace no válido</h1>
        <p>No encontramos esta suscripción. Si sigues recibiendo correos, escríbenos desde Contacto.</p>
      </>
    );
  } else if (status === "unsubscribed") {
    body = (
      <>
        <h1 className="text-2xl md:text-3xl font-semibold mb-4">
          {listo ? "Listo, te diste de baja" : "Ya estás dado de baja"}
        </h1>
        <p>No te enviaremos más correos.</p>
      </>
    );
  } else {
    body = (
      <>
        <h1 className="text-2xl md:text-3xl font-semibold mb-4">¿Darte de baja?</h1>
        <p>Dejarás de recibir los correos de TATAKOA. Tus enlaces de descarga siguen funcionando.</p>
        <form action={unsubscribe.bind(null, token)} className="mt-6">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full text-sm font-medium bg-tatakoa-terracotta text-white hover:opacity-90"
          >
            Darme de baja
          </button>
        </form>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-16 md:py-24 text-tatakoa-charcoal/80 leading-relaxed">
      {body}
      <p className="mt-10 text-sm">
        <Link href="/" className="text-tatakoa-charcoal/60 hover:text-tatakoa-terracotta">← Volver a TATAKOA</Link>
      </p>
    </div>
  );
}
