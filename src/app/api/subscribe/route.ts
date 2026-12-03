import { NextResponse } from "next/server";
import { SUBSCRIBE_DISABLED_MESSAGE, SUBSCRIBE_ENABLED } from "@/lib/flags";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp, verifyTurnstile } from "@/lib/turnstile";
import { getCityLabel, normalizeCitySlug } from "@/lib/cities";
import {
  CONSENT_CITY_WAITLIST,
  CONSENT_FREE_TEMPLATE,
  CONSENT_NEWSLETTER,
  FREE_TEMPLATE_CITIES,
  MSG_ALREADY_REGISTERED,
  MSG_CHECK_EMAIL,
  MSG_CITY_SOON,
  MSG_WAITLIST_DONE,
  RESEND_COOLDOWN_MS,
  msgAlreadyResent,
} from "@/lib/free-template/config";
import { getFreeProductsByCity, isPromoActive, newToken } from "@/lib/free-template/server";
import { sendFreeTemplateEmail } from "@/lib/email/send-free-template";

// Con `city`: plantilla gratis por suscripción (crea el acceso y envía el enlace).
// Con `city` y `waitlist`: ciudad sin plantilla, "Avísame cuando esté lista";
// guarda el correo con source espera-{ciudad}, sin acceso y sin correo.
// Sin `city`: solo guarda el correo con su consentimiento (listas de espera).
const schema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  city: z.enum(FREE_TEMPLATE_CITIES).optional(),
  waitlist: z.boolean().optional(),
  source: z.string().trim().max(80).optional(),
  turnstileToken: z.string().max(2048).optional(),
  website: z.string().max(200).optional(),
});

const MSG_SERVER_ERROR = "No pudimos procesar tu solicitud. Intenta de nuevo en un momento.";
const generic = () => NextResponse.json({ success: true, message: MSG_CHECK_EMAIL });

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
  const { email, city, waitlist, source, turnstileToken, website } = parsed.data;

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
    if (city && waitlist) {
      await saveSubscriber(admin, { email, source: `espera-${city}`, consentText: CONSENT_CITY_WAITLIST });
      return NextResponse.json({ success: true, message: MSG_WAITLIST_DONE });
    }

    // Antes de guardar nada: ¿hay promo y plantilla para esa ciudad?
    let product: { id: string; name: string } | undefined;
    if (city) {
      if (!(await isPromoActive(admin))) {
        return NextResponse.json({ success: true, promoEnded: true, message: "La promo de plantillas gratis ya terminó." });
      }
      product = (await getFreeProductsByCity(admin))[city];
      if (!product) {
        // El formulario cambia a "Avísame cuando esté lista" (con su propio consentimiento).
        return NextResponse.json({ success: true, soon: true, message: MSG_CITY_SOON });
      }
    }

    const subscriber = await saveSubscriber(admin, {
      email,
      source: source || (city ? `plantilla-${city}` : "web"),
      consentText: city ? CONSENT_FREE_TEMPLATE : CONSENT_NEWSLETTER,
    });

    if (!city || !product) return generic();

    // ¿Este correo ya recibió su guía? Se le avisa en vez del mensaje de siempre.
    const { data: prior, error: priorError } = await admin
      .from("entitlements")
      .select("id")
      .eq("subscriber_id", subscriber.id)
      .maybeSingle();
    if (priorError) throw priorError;
    const already = (message: string) => NextResponse.json({ success: true, message });

    // Reservar el envío: solo si el último correo fue hace 10 min o más.
    // Es un UPDATE condicional, así dos peticiones simultáneas no envían dos veces.
    const now = new Date();
    const cutoff = new Date(now.getTime() - RESEND_COOLDOWN_MS).toISOString();
    const { data: claimed, error: claimError } = await admin
      .from("subscribers")
      .update({ last_email_at: now.toISOString() })
      .eq("id", subscriber.id)
      .or(`last_email_at.is.null,last_email_at.lt."${cutoff}"`)
      .select("id");
    if (claimError) throw claimError;
    if (!claimed?.length) return prior ? already(MSG_ALREADY_REGISTERED) : generic(); // envío reciente: no reenviar ni rotar

    const { token, hash } = newToken();
    const target = await createOrRotateEntitlement(admin, subscriber.id, product.id, hash);

    const sent = await sendFreeTemplateEmail({
      to: email,
      token,
      unsubscribeToken: subscriber.unsubscribe_token,
      productName: target.productName ?? product.name,
      cityName: getCityLabel(target.city ?? city),
      citySlug: normalizeCitySlug(target.city ?? city),
    });

    if (!sent) {
      // Liberar la reserva para que pueda intentarlo de nuevo.
      await admin
        .from("subscribers")
        .update({ last_email_at: subscriber.last_email_at })
        .eq("id", subscriber.id);
    }

    if (prior) return already(sent ? msgAlreadyResent(getCityLabel(target.city ?? city)) : MSG_ALREADY_REGISTERED);
    return generic();
  } catch (err) {
    console.error("[subscribe] Error:", err);
    return NextResponse.json({ error: MSG_SERVER_ERROR }, { status: 500 });
  }
}

type Admin = ReturnType<typeof createAdminClient>;

interface SubscriberRow {
  id: string;
  status: string;
  unsubscribe_token: string;
  last_email_at: string | null;
}

// Upsert por email sin degradar el estado: un "confirmed" sigue confirmado.
// Quien se había dado de baja y vuelve a pedirlo, vuelve a "pending".
async function saveSubscriber(
  admin: Admin,
  { email, source, consentText }: { email: string; source: string; consentText: string }
): Promise<SubscriberRow> {
  const cols = "id, status, unsubscribe_token, last_email_at";

  const { data: existing, error } = await admin.from("subscribers").select(cols).eq("email", email).maybeSingle();
  if (error) throw error;

  if (!existing) {
    const { data: inserted, error: insertError } = await admin
      .from("subscribers")
      .insert({ email, source, status: "pending", consent_text: consentText })
      .select(cols)
      .single();
    if (!insertError) return inserted;
    if (insertError.code !== "23505") throw insertError;
    // Otra petición lo creó en paralelo: seguir con esa fila.
    const { data: raced, error: raceError } = await admin.from("subscribers").select(cols).eq("email", email).single();
    if (raceError) throw raceError;
    return raced;
  }

  const patch: Record<string, unknown> = { consent_text: consentText };
  if (existing.status === "unsubscribed") {
    patch.status = "pending";
    patch.unsubscribed_at = null;
  }
  const { error: updateError } = await admin.from("subscribers").update(patch).eq("id", existing.id);
  if (updateError) throw updateError;
  return existing;
}

// Una plantilla por suscriptor. Si ya tiene acceso, solo cambia el token
// (el enlace viejo deja de servir) y NO extiende expires_at ni cambia de producto.
async function createOrRotateEntitlement(
  admin: Admin,
  subscriberId: string,
  productId: string,
  tokenHash: string
): Promise<{ productName?: string; city?: string }> {
  const { data: existing, error } = await admin
    .from("entitlements")
    .select("id, product_id")
    .eq("subscriber_id", subscriberId)
    .maybeSingle();
  if (error) throw error;

  if (!existing) {
    const { error: insertError } = await admin
      .from("entitlements")
      .insert({ subscriber_id: subscriberId, product_id: productId, token_hash: tokenHash });
    if (!insertError) return {};
    if (insertError.code !== "23505") throw insertError;
  }

  const { data: rotated, error: rotateError } = await admin
    .from("entitlements")
    .update({ token_hash: tokenHash })
    .eq("subscriber_id", subscriberId)
    .select("product_id")
    .single();
  if (rotateError) throw rotateError;

  if (rotated.product_id === productId) return {};
  // Ya tenía la plantilla de otra ciudad: el correo nombra la que de verdad tiene.
  const { data: owned } = await admin
    .from("products")
    .select("name, city")
    .eq("id", rotated.product_id)
    .maybeSingle();
  return { productName: owned?.name, city: owned?.city ?? undefined };
}
