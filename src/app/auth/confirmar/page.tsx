import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAllowedOtpType, isWellFormedTokenHash, openSession } from "@/lib/accounts/server";

// Abrir el enlace del correo solo muestra el botón "Entrar": los escáneres de
// correo abren los enlaces y consumirían el token. verifyOtp se llama al
// enviar el formulario (POST, Server Function), que además puede escribir cookies.

export const metadata: Metadata = {
  title: "Entrar | TATAKOA",
  robots: { index: false, follow: false },
  // El token va en la URL: que no salga en el Referer hacia otros sitios.
  referrer: "no-referrer",
};

const FAILED = "/login?error=link&next=/cuenta/descargas";

async function confirmLogin(formData: FormData) {
  "use server";
  const tokenHash = formData.get("token_hash");
  const type = formData.get("type");
  if (!isWellFormedTokenHash(tokenHash) || !isAllowedOtpType(type)) redirect(FAILED);

  const user = await openSession(tokenHash, type);
  redirect(user ? "/cuenta/descargas" : FAILED);
}

interface PageProps {
  searchParams: Promise<{ token_hash?: string; type?: string }>;
}

export default async function ConfirmarPage({ searchParams }: PageProps) {
  const { token_hash: tokenHash, type } = await searchParams;
  const valid = isWellFormedTokenHash(tokenHash) && isAllowedOtpType(type);

  return (
    <div className="mx-auto max-w-sm px-4 py-20 text-center">
      {valid ? (
        <>
          <h1 className="text-2xl font-semibold mb-2">Entra a tu cuenta</h1>
          <p className="text-tatakoa-charcoal/60 mb-8 text-sm">
            Toca el botón para terminar de entrar en este navegador.
          </p>
          <form action={confirmLogin}>
            <input type="hidden" name="token_hash" value={tokenHash} />
            <input type="hidden" name="type" value={type} />
            <button
              type="submit"
              className="w-full px-5 py-2.5 rounded-full text-sm font-medium bg-tatakoa-terracotta text-white hover:opacity-90"
            >
              Entrar
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold mb-2">Enlace no válido</h1>
          <p className="text-tatakoa-charcoal/60 mb-8 text-sm">
            Está incompleto o ya no sirve. Pide uno nuevo.
          </p>
          <Link href="/login?next=/cuenta/descargas" className="text-tatakoa-terracotta font-medium hover:underline">
            Pedir otro enlace
          </Link>
        </>
      )}
    </div>
  );
}
