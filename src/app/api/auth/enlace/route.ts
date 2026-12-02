import { NextResponse } from "next/server";
import { SUBSCRIBE_DISABLED_MESSAGE, SUBSCRIBE_ENABLED } from "@/lib/flags";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp, verifyTurnstile } from "@/lib/turnstile";
import { getCheckoutBaseUrl } from "@/lib/site";
import { LOGIN_OTP_TYPE, prepareLogin } from "@/lib/accounts/server";
import { sendLoginLinkEmail } from "@/lib/email/send-login-link";

// "Entrar con tu correo". La respuesta es la misma exista o no la cuenta, y
// aunque el correo se haya pedido hace poco (máximo uno cada 10 minutos).
const schema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  turnstileToken: z.string().max(2048).optional(),
  website: z.string().max(200).optional(),
});

const THROTTLE_MS = 10 * 60 * 1000;
const MSG_SENT = "Si el correo es válido, te llega un enlace para entrar en unos minutos. Revisa también spam.";

const generic = () => NextResponse.json({ success: true, message: MSG_SENT });

export async function POST(request: Request) {
  // Flujo nuevo apagado (ver src/lib/flags.ts): no se toca la base ni se envían correos.
  if (!SUBSCRIBE_ENABLED) {
    return NextResponse.json(
      { error: SUBSCRIBE_DISABLED_MESSAGE },
      { status: 503, headers: { "Retry-After": "86400", "Cache-Control": "no-store" } }
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Escribe un email válido" }, { status: 400 });
  }
  const { email, turnstileToken, website } = parsed.data;

  // Campo trampa: los bots lo llenan, las personas no lo ven.
  if (website) return generic();

  if (!(await verifyTurnstile(turnstileToken, clientIp(request)))) {
    return NextResponse.json(
      { error: "No pudimos verificar que no eres un robot. Recarga la página e intenta de nuevo." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  try {
    const claim = await claimSend(admin, email);
    if (!claim) return generic(); // enlace reciente: no generar otro

    let sent = false;
    const login = await prepareLogin(admin, email, { createConfirmed: false });
    if (login) {
      const url = new URL("/auth/confirmar", getCheckoutBaseUrl());
      url.searchParams.set("token_hash", login.hashedToken);
      url.searchParams.set("type", LOGIN_OTP_TYPE);
      sent = await sendLoginLinkEmail({ to: email, loginUrl: url.toString() });
    }

    // Si no salió, liberar la reserva para que pueda intentarlo de nuevo.
    if (!sent) await claim.release();

    return generic();
  } catch (err) {
    console.error("[auth/enlace] Error:", err);
    return NextResponse.json(
      { error: "No pudimos enviar el enlace. Intenta de nuevo en un momento." },
      { status: 500 }
    );
  }
}

type Admin = ReturnType<typeof createAdminClient>;

// Reserva el envío en login_links: solo si no hay fila o el último fue hace
// 10 minutos o más. Insert y UPDATE condicional: dos peticiones a la vez no
// envían dos correos.
async function claimSend(admin: Admin, email: string): Promise<{ release: () => Promise<void> } | null> {
  const now = new Date();

  const { error: insertError } = await admin.from("login_links").insert({ email, last_sent_at: now.toISOString() });
  if (!insertError) {
    return {
      release: async () => {
        const { error } = await admin.from("login_links").delete().eq("email", email).eq("last_sent_at", now.toISOString());
        if (error) console.error("[auth/enlace] Error al liberar la reserva:", error.message);
      },
    };
  }
  if (insertError.code !== "23505") throw insertError;

  const { data: previous, error: readError } = await admin
    .from("login_links")
    .select("last_sent_at")
    .eq("email", email)
    .single();
  if (readError) throw readError;

  const cutoff = new Date(now.getTime() - THROTTLE_MS).toISOString();
  const { data: claimed, error: claimError } = await admin
    .from("login_links")
    .update({ last_sent_at: now.toISOString() })
    .eq("email", email)
    .lt("last_sent_at", cutoff)
    .select("email");
  if (claimError) throw claimError;
  if (!claimed?.length) return null;

  return {
    release: async () => {
      const { error } = await admin
        .from("login_links")
        .update({ last_sent_at: previous.last_sent_at })
        .eq("email", email)
        .eq("last_sent_at", now.toISOString());
      if (error) console.error("[auth/enlace] Error al liberar la reserva:", error.message);
    },
  };
}
