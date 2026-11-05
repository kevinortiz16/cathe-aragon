import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";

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

type FulfillResult =
  | { ok: true; productId: string; userId: string }
  | { ok: false; reason: "not_paid" | "missing_metadata" | "db_error" };

// Códigos de Postgres que tratamos aparte.
const UNIQUE_VIOLATION = "23505";
const NO_UNIQUE_CONSTRAINT_FOR_ON_CONFLICT = "42P10";

// Deja completada la orden de una sesión de Stripe. ÚNICA función que crea o
// completa órdenes pagadas: la llaman el webhook y /gracias, a veces al mismo
// tiempo. Es idempotente:
//  - Upsert por stripe_session_id: si existe la orden "pending" la completa;
//    si no existe (falló su creación en /api/checkout) la crea.
//  - Si otra llamada gana la carrera (violación de unicidad), solo se asegura
//    de que la orden quede "completed".
//  - Si todavía no existe el índice único (ver pagos.sql), usa leer→actualizar
//    o insertar, para no romper el cobro mientras se aplica el SQL.
export async function fulfillCheckoutSession(
  session: Stripe.Checkout.Session
): Promise<FulfillResult> {
  if (!isSessionFulfillable(session)) {
    return { ok: false, reason: "not_paid" };
  }

  const productId = session.metadata?.product_id;
  const userId = session.metadata?.user_id;
  if (!productId || !userId) {
    console.error("[fulfill] Sesión sin metadata:", session.id);
    return { ok: false, reason: "missing_metadata" };
  }

  const admin = createAdminClient();
  const row = {
    user_id: userId,
    product_id: productId,
    stripe_session_id: session.id,
    status: "completed",
    amount_cents: session.amount_total ?? 0,
  };

  const { error } = await admin
    .from("orders")
    .upsert(row, { onConflict: "stripe_session_id" });

  if (!error) {
    return { ok: true, productId, userId };
  }

  if (error.code === UNIQUE_VIOLATION) {
    // Otra llamada insertó la orden entre medio: basta con completarla.
    return completeExisting(admin, session.id, productId, userId);
  }

  if (error.code === NO_UNIQUE_CONSTRAINT_FOR_ON_CONFLICT) {
    console.error(
      "[fulfill] Falta el índice único orders(stripe_session_id); ejecuta pagos.sql. Usando el método sin upsert."
    );
    return fulfillWithoutUniqueIndex(admin, row, productId, userId);
  }

  console.error("[fulfill] Error al guardar la orden:", session.id, error);
  return { ok: false, reason: "db_error" };
}

type AdminClient = ReturnType<typeof createAdminClient>;

async function completeExisting(
  admin: AdminClient,
  sessionId: string,
  productId: string,
  userId: string
): Promise<FulfillResult> {
  const { error } = await admin
    .from("orders")
    .update({ status: "completed" })
    .eq("stripe_session_id", sessionId);
  if (error) {
    console.error("[fulfill] Error al completar la orden existente:", sessionId, error);
    return { ok: false, reason: "db_error" };
  }
  return { ok: true, productId, userId };
}

async function fulfillWithoutUniqueIndex(
  admin: AdminClient,
  row: {
    user_id: string;
    product_id: string;
    stripe_session_id: string;
    status: string;
    amount_cents: number;
  },
  productId: string,
  userId: string
): Promise<FulfillResult> {
  const { data: existing, error: selectError } = await admin
    .from("orders")
    .select("id")
    .eq("stripe_session_id", row.stripe_session_id)
    .limit(1)
    .maybeSingle();

  if (selectError) {
    console.error("[fulfill] Error al leer la orden:", row.stripe_session_id, selectError);
    return { ok: false, reason: "db_error" };
  }

  if (existing) {
    return completeExisting(admin, row.stripe_session_id, productId, userId);
  }

  const { error: insertError } = await admin.from("orders").insert(row);
  if (insertError) {
    console.error("[fulfill] Error al crear la orden:", row.stripe_session_id, insertError);
    return { ok: false, reason: "db_error" };
  }
  return { ok: true, productId, userId };
}
