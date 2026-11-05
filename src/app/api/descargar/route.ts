import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkAccess, checkAccessForSubscriber, type AccessState } from "@/lib/free-template/server";
import { SIGNED_URL_SECONDS } from "@/lib/free-template/config";
import { findSubscriberForUser, linkSubscriber, openSession, prepareLogin } from "@/lib/accounts/server";

// Descarga de la plantilla gratis. Aquí (y no en GET /descargar/[token]) se
// cambia el estado: los escáneres de correo abren enlaces, pero no hacen POST.
// Con `token`: el enlace del correo. Sin `token`: la sesión (/cuenta/descargas).
const schema = z.object({ token: z.string().max(100).optional() });

const MSG_ERROR = "No pudimos generar la descarga. Intenta de nuevo.";

type Admin = ReturnType<typeof createAdminClient>;

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enlace no válido" }, { status: 400 });
  }
  const { token } = parsed.data;

  const admin = createAdminClient();

  try {
    let state: AccessState;
    if (token !== undefined) {
      state = await checkAccess(token, admin);
    } else {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
      }
      const subscriber = await findSubscriberForUser(admin, user);
      state = subscriber ? await checkAccessForSubscriber(subscriber.id, admin) : { kind: "invalid" };
    }

    switch (state.kind) {
      case "invalid":
        return NextResponse.json({ error: token !== undefined ? "Enlace no válido" : "No tienes una plantilla gratis" }, { status: 404 });
      case "expired":
      case "promo-ended":
        return NextResponse.json({ error: "Este acceso gratis ya venció.", reload: true }, { status: 410 });
      case "limit":
        return NextResponse.json({ error: "Ya usaste las descargas de esta plantilla.", reload: true }, { status: 429 });
    }

    const { access } = state;
    if (!access.product?.file_path) {
      console.error("[descargar] Producto sin archivo:", access.product?.id);
      return NextResponse.json({ error: "Archivo no disponible" }, { status: 404 });
    }

    // Primera descarga: el suscriptor confirma su correo. Solo la petición que
    // hace el cambio (status pending → confirmed) crea la cuenta y abre sesión.
    const { data: confirmed, error: confirmError } = await admin
      .from("subscribers")
      .update({ status: "confirmed", confirmed_at: new Date().toISOString() })
      .eq("id", access.subscriberId)
      .eq("status", "pending")
      .select("id, email");
    if (confirmError) console.error("[descargar] Error al confirmar suscriptor:", confirmError.message);

    const { data: signed, error: signError } = await admin.storage
      .from("products")
      .createSignedUrl(access.product.file_path, SIGNED_URL_SECONDS, { download: true });
    if (signError || !signed) {
      console.error("[descargar] Error al firmar:", access.product.file_path, signError?.message);
      return NextResponse.json({ error: MSG_ERROR }, { status: 500 });
    }

    // Contar la descarga solo si nadie la contó en paralelo (control optimista),
    // así nunca se pasa del máximo.
    const { data: counted, error: countError } = await admin
      .from("entitlements")
      .update({ downloads: access.downloads + 1 })
      .eq("id", access.entitlementId)
      .eq("downloads", access.downloads)
      .select("id");
    if (countError) {
      console.error("[descargar] Error al contar la descarga:", countError.message);
      return NextResponse.json({ error: MSG_ERROR }, { status: 500 });
    }
    if (!counted?.length) {
      return NextResponse.json({ error: "Intenta de nuevo en un momento." }, { status: 409 });
    }

    const first = confirmed?.[0];
    if (first?.email) {
      // No es fatal: la descarga sigue aunque falle la cuenta.
      await createAccountOnConfirm(admin, first.id, first.email).catch((err) =>
        console.error("[descargar] Error al crear la cuenta:", err)
      );
    }

    return NextResponse.json({ url: signed.signedUrl });
  } catch (err) {
    console.error("[descargar] Error:", err);
    return NextResponse.json({ error: MSG_ERROR }, { status: 500 });
  }
}

// Crea (o reutiliza) el usuario de Auth del suscriptor, guarda user_id y abre
// sesión en este navegador. No envía ningún correo.
async function createAccountOnConfirm(admin: Admin, subscriberId: string, email: string) {
  const login = await prepareLogin(admin, email, { createConfirmed: true });
  if (!login) return;
  await linkSubscriber(admin, subscriberId, login.userId);

  // Si ya hay una sesión en este navegador, no se reemplaza: si es otra cuenta,
  // cerrarla sin avisar sería peor que no abrir la nueva.
  const supabase = await createClient();
  const { data: { user: current } } = await supabase.auth.getUser();
  if (current) return;

  await openSession(login.hashedToken);
}
