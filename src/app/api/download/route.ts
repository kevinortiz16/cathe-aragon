import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ownerFilter } from "@/lib/orders/owner";

// Link firmado para descargar un producto comprado. Dos formas de probar la compra:
//  - sessionId: el id de la sesión de Stripe (va en /gracias y en el correo de
//    compra). Sirve para quien compró sin cuenta.
//  - productId con sesión iniciada: una orden completada de su cuenta o de su correo.
const SESSION_ID_RE = /^cs_(test|live)_[A-Za-z0-9]+$/;

export async function POST(request: Request) {
  const { productId, sessionId } = await request.json().catch(() => ({}));
  const admin = createAdminClient();

  let orderProductId: string | null = null;

  if (typeof sessionId === "string" && sessionId) {
    if (!SESSION_ID_RE.test(sessionId)) {
      return NextResponse.json({ error: "Compra no válida" }, { status: 400 });
    }
    const { data: order, error } = await admin
      .from("orders")
      .select("product_id")
      .eq("stripe_session_id", sessionId)
      .eq("status", "completed")
      .maybeSingle();
    if (error) {
      console.error("[download] Error al leer la orden:", error);
      return NextResponse.json({ error: "Error al generar el link" }, { status: 500 });
    }
    if (!order?.product_id) {
      return NextResponse.json({ error: "No encontramos esta compra" }, { status: 403 });
    }
    orderProductId = order.product_id;
  } else {
    if (typeof productId !== "string" || !productId) {
      return NextResponse.json({ error: "Producto inválido" }, { status: 400 });
    }

    // Usuario: siempre desde la sesión (cookies).
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
    }

    // Órdenes con el cliente admin: el acceso lo decide una orden completada de
    // ESTE usuario (o de su correo), no las políticas RLS.
    const { data: order, error: orderError } = await admin
      .from("orders")
      .select("id")
      .or(ownerFilter(user))
      .eq("product_id", productId)
      .eq("status", "completed")
      .limit(1)
      .maybeSingle();

    if (orderError) {
      console.error("[download] Error al leer la orden:", orderError);
      return NextResponse.json({ error: "Error al generar el link" }, { status: 500 });
    }
    if (!order) {
      return NextResponse.json({ error: "No tienes acceso a este producto" }, { status: 403 });
    }
    orderProductId = productId;
  }

  // Sin filtrar por active: desactivar un producto no quita el acceso a quien ya lo compró.
  const { data: product, error: productError } = await admin
    .from("products")
    .select("file_path")
    .eq("id", orderProductId)
    .maybeSingle();

  if (productError) {
    console.error("[download] Error al leer el producto:", orderProductId, productError);
    return NextResponse.json({ error: "Error al generar el link" }, { status: 500 });
  }
  if (!product?.file_path) {
    return NextResponse.json({ error: "Archivo no disponible" }, { status: 404 });
  }

  const { data: signedUrl, error } = await admin.storage
    .from("products")
    .createSignedUrl(product.file_path, 300, { download: true });

  if (error || !signedUrl) {
    console.error("[download] Error al crear el link firmado:", error);
    return NextResponse.json({ error: "Error al generar el link" }, { status: 500 });
  }

  return NextResponse.json({ url: signedUrl.signedUrl });
}
