import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPurchaseEmail } from "@/lib/email/send-purchase";

// Estados de pago de Stripe que significan "el cliente ya tiene derecho al
// producto". "no_payment_required" llega cuando un cupón deja el total en 0.
// "unpaid" (p. ej. pago asíncrono todavía en curso) NUNCA completa la orden.
const FULFILLABLE_PAYMENT_STATUSES: ReadonlySet<Stripe.Checkout.Session.PaymentStatus> = new Set([
  "paid",
  "no_payment_required",
]);

export function isSessionFulfillable(session: Stripe.Checkout.Session): boolean {
  return FULFILLABLE_PAYMENT_STATUSES.has(session.payment_status);
}

// Correo del comprador: el que escribió en Stripe (compra sin cuenta) o el de su cuenta.
export function sessionEmail(session: Stripe.Checkout.Session): string | null {
  const email = (session.customer_details?.email ?? session.customer_email ?? "").trim().toLowerCase();
  return email || null;
}

type FulfillResult =
  | { ok: true; productId: string }
  | { ok: false; reason: "not_paid" | "missing_metadata" | "db_error" };

const UNIQUE_VIOLATION = "23505";

// Deja completada la orden de una sesión de Stripe. ÚNICA función que crea o
// completa órdenes pagadas: la llaman el webhook y /gracias, a veces al mismo
// tiempo. Es idempotente, y el correo de compra sale solo desde la llamada
// que pasa la orden a "completed" (una sola vez):
//  - Si existe la orden "pending" (la crea /api/checkout), la completa.
//  - Si no existe (falló su creación), la crea; si otra llamada la creó
//    entre medio (violación de unicidad), no hace nada más.
export async function fulfillCheckoutSession(
  session: Stripe.Checkout.Session
): Promise<FulfillResult> {
  if (!isSessionFulfillable(session)) {
    return { ok: false, reason: "not_paid" };
  }

  const productId = session.metadata?.product_id;
  if (!productId) {
    console.error("[fulfill] Sesión sin metadata:", session.id);
    return { ok: false, reason: "missing_metadata" };
  }
  // Sin user_id: compra sin cuenta. La orden queda ligada al correo.
  const userId = session.metadata?.user_id || null;
  const email = sessionEmail(session);

  const admin = createAdminClient();
  const fields = {
    status: "completed",
    email,
    amount_cents: session.amount_total ?? 0,
    ...(userId ? { user_id: userId } : {}),
  };

  const { data: updated, error: updateError } = await admin
    .from("orders")
    .update(fields)
    .eq("stripe_session_id", session.id)
    .neq("status", "completed")
    .select("id");

  if (updateError) {
    console.error("[fulfill] Error al completar la orden:", session.id, updateError);
    return { ok: false, reason: "db_error" };
  }

  let justCompleted = (updated?.length ?? 0) > 0;

  if (!justCompleted) {
    const { data: existing, error: selectError } = await admin
      .from("orders")
      .select("id")
      .eq("stripe_session_id", session.id)
      .limit(1)
      .maybeSingle();
    if (selectError) {
      console.error("[fulfill] Error al leer la orden:", session.id, selectError);
      return { ok: false, reason: "db_error" };
    }
    if (!existing) {
      const { error: insertError } = await admin
        .from("orders")
        .insert({ ...fields, user_id: userId, product_id: productId, stripe_session_id: session.id });
      if (insertError && insertError.code !== UNIQUE_VIOLATION) {
        console.error("[fulfill] Error al crear la orden:", session.id, insertError);
        return { ok: false, reason: "db_error" };
      }
      justCompleted = !insertError;
    }
  }

  if (justCompleted && email) {
    const { data: product } = await admin.from("products").select("name").eq("id", productId).maybeSingle();
    // Si falla el correo no se revierte la compra: la descarga sigue en /gracias y en Mis compras.
    await sendPurchaseEmail({ to: email, sessionId: session.id, productName: product?.name ?? "Tu guía" });
  }

  return { ok: true, productId };
}
