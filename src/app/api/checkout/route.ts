import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCheckoutBaseUrl } from "@/lib/site";
import { ownerFilter } from "@/lib/orders/owner";

const MSG_STRIPE_NETWORK =
  "No pudimos conectar con el sistema de pagos. Revisa tu conexión e intenta de nuevo en un momento.";
const MSG_STRIPE_ERROR =
  "El sistema de pagos no pudo iniciar la compra. Intenta de nuevo o escríbenos desde Contacto.";
const MSG_SERVER_ERROR = "Error al procesar la compra. Intenta de nuevo.";

export async function POST(request: Request) {
  const { productId } = await request.json().catch(() => ({}));
  if (typeof productId !== "string" || !productId) {
    return NextResponse.json({ error: "Producto inválido" }, { status: 400 });
  }

  try {
    // La cuenta es opcional: sin sesión, Stripe pide el correo y la orden
    // queda ligada a ese correo (ver fulfillCheckoutSession).
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Datos: con el cliente admin, sin depender de RLS. Para COMPRAR el
    // producto sí debe estar activo.
    const admin = createAdminClient();

    const { data: product, error: productError } = await admin
      .from("products")
      .select("id, name, slug, price_cents, currency, active")
      .eq("id", productId)
      .eq("active", true)
      .maybeSingle();

    if (productError) {
      console.error("[checkout] Error al leer el producto:", productId, productError);
      return NextResponse.json({ error: MSG_SERVER_ERROR }, { status: 500 });
    }
    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    if (!product.price_cents || product.price_cents <= 0) {
      return NextResponse.json(
        { error: "Este producto es gratis: descárgalo con tu email." },
        { status: 400 }
      );
    }

    // Con sesión: si ya lo compró, lo mandamos a sus compras en vez de cobrarle de nuevo.
    if (user) {
      const { data: owned, error: ownedError } = await admin
        .from("orders")
        .select("id")
        .or(ownerFilter(user))
        .eq("product_id", product.id)
        .eq("status", "completed")
        .limit(1)
        .maybeSingle();

      if (ownedError) {
        console.error("[checkout] Error al revisar compras previas:", ownedError);
        return NextResponse.json({ error: MSG_SERVER_ERROR }, { status: 500 });
      }
      if (owned) {
        return NextResponse.json({ url: "/cuenta/compras" });
      }
    }

    const baseUrl = getCheckoutBaseUrl();

    let session: Stripe.Checkout.Session;
    try {
      session = await getStripe().checkout.sessions.create({
        mode: "payment",
        line_items: [
          {
            price_data: {
              currency: product.currency ?? "usd",
              product_data: { name: product.name },
              unit_amount: product.price_cents,
            },
            quantity: 1,
          },
        ],
        customer_email: user?.email ?? undefined,
        client_reference_id: user?.id,
        allow_promotion_codes: true,
        success_url: `${baseUrl}/gracias?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/tienda/${product.slug}?canceled=true`,
        metadata: {
          product_id: product.id,
          ...(user ? { user_id: user.id } : {}),
        },
      });
    } catch (err) {
      console.error("[checkout] Error de Stripe al crear la sesión:", err);
      if (err instanceof Stripe.errors.StripeConnectionError) {
        return NextResponse.json({ error: MSG_STRIPE_NETWORK }, { status: 503 });
      }
      return NextResponse.json({ error: MSG_STRIPE_ERROR }, { status: 502 });
    }

    if (!session.url) {
      console.error("[checkout] Stripe devolvió una sesión sin URL:", session.id);
      return NextResponse.json({ error: MSG_STRIPE_ERROR }, { status: 502 });
    }

    const { error: insertError } = await admin.from("orders").insert({
      user_id: user?.id ?? null,
      email: user?.email?.toLowerCase() ?? null,
      product_id: product.id,
      stripe_session_id: session.id,
      status: "pending",
      amount_cents: product.price_cents,
    });

    // No es fatal: fulfillCheckoutSession (webhook y /gracias) crea la orden si falta.
    if (insertError) {
      console.error("[checkout] Error al crear la orden pending:", session.id, insertError);
    }

    return NextResponse.json({ url: session.url });
  } catch (err) {
    // Supabase caído, STRIPE_SECRET_KEY ausente, etc.
    console.error("[checkout] Error inesperado:", err);
    return NextResponse.json({ error: MSG_SERVER_ERROR }, { status: 500 });
  }
}
