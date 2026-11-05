import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const { productId } = await request.json().catch(() => ({}));
  if (typeof productId !== "string" || !productId) {
    return NextResponse.json({ error: "Producto inválido" }, { status: 400 });
  }

  // Usuario: siempre desde la sesión (cookies).
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  }

  // Órdenes y productos con el cliente admin: el acceso lo decide una orden
  // completada de ESTE usuario, no las políticas RLS (que un usuario podría
  // aprovechar si permitieran escribir en orders).
  const admin = createAdminClient();

  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("id")
    .eq("user_id", user.id)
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

  // Sin filtrar por active: desactivar un producto no quita el acceso a quien ya lo compró.
  const { data: product, error: productError } = await admin
    .from("products")
    .select("file_path")
    .eq("id", productId)
    .maybeSingle();

  if (productError) {
    console.error("[download] Error al leer el producto:", productId, productError);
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
