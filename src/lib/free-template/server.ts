// Lógica de servidor de la plantilla gratis. Usa el cliente admin (service
// role): importar solo desde rutas de servidor, nunca desde componentes "use client".
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeCitySlug } from "@/lib/cities";
import { FREE_TEMPLATE_CITIES, MAX_FREE_DOWNLOADS, type FreeTemplateCity } from "./config";

type Admin = ReturnType<typeof createAdminClient>;

// Token del enlace: 32 bytes aleatorios en base64url (43 caracteres).
// En la base solo se guarda su sha256.
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function newToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isWellFormedToken(token: unknown): token is string {
  return typeof token === "string" && TOKEN_RE.test(token);
}

// ¿Sigue vigente la promo? (now() < site_settings.free_promo_ends_at).
// Sin fila o con error: la promo se considera terminada.
export async function isPromoActive(admin: Admin = createAdminClient()): Promise<boolean> {
  const { data, error } = await admin
    .from("site_settings")
    .select("free_promo_ends_at")
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("[free-template] Error al leer site_settings:", error.message);
    return false;
  }
  if (!data?.free_promo_ends_at) return false;
  return Date.now() < new Date(data.free_promo_ends_at).getTime();
}

export interface FreeProduct {
  id: string;
  name: string;
  slug: string;
  city: string;
}

// Plantilla gratis de cada ciudad (free_for_subscribers = true, activa y con
// archivo). Si una ciudad tiene varias, gana la más reciente.
export async function getFreeProductsByCity(
  admin: Admin = createAdminClient()
): Promise<Partial<Record<FreeTemplateCity, FreeProduct>>> {
  const { data, error } = await admin
    .from("products")
    .select("id, name, slug, city, file_path, active, created_at")
    .eq("free_for_subscribers", true)
    .eq("active", true)
    .not("file_path", "is", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[free-template] Error al leer productos gratis:", error.message);
    return {};
  }

  const byCity: Partial<Record<FreeTemplateCity, FreeProduct>> = {};
  for (const p of data ?? []) {
    const city = normalizeCitySlug(p.city) as FreeTemplateCity;
    if (!FREE_TEMPLATE_CITIES.includes(city) || byCity[city]) continue;
    byCity[city] = { id: p.id, name: p.name, slug: p.slug, city };
  }
  return byCity;
}

export type AccessState =
  | { kind: "invalid" }
  | { kind: "ok"; access: Access }
  | { kind: "expired"; access: Access }
  | { kind: "promo-ended"; access: Access }
  | { kind: "limit"; access: Access };

export interface Access {
  entitlementId: string;
  subscriberId: string;
  downloads: number;
  expiresAt: string;
  product: {
    id: string;
    name: string;
    slug: string;
    file_path: string | null;
    price_cents: number;
    currency: string | null;
    active: boolean;
  } | null;
}

// Valida un token (hash + expires_at + promo + límite). Solo lee: no cambia nada.
export async function checkAccess(token: unknown, admin: Admin = createAdminClient()): Promise<AccessState> {
  if (!isWellFormedToken(token)) return { kind: "invalid" };
  return evaluate(admin, "token_hash", hashToken(token));
}

// Lo mismo, para el acceso de un suscriptor (sesión iniciada en /cuenta/descargas).
export async function checkAccessForSubscriber(
  subscriberId: string,
  admin: Admin = createAdminClient()
): Promise<AccessState> {
  return evaluate(admin, "subscriber_id", subscriberId);
}

async function evaluate(admin: Admin, column: "token_hash" | "subscriber_id", value: string): Promise<AccessState> {
  const { data: ent, error } = await admin
    .from("entitlements")
    .select("id, subscriber_id, product_id, expires_at, downloads")
    .eq(column, value)
    .maybeSingle();

  if (error) {
    console.error("[free-template] Error al leer entitlement:", error.message);
    throw new Error("entitlements");
  }
  if (!ent) return { kind: "invalid" };

  // Sin filtrar por active: desactivar el producto no rompe un acceso ya dado.
  const { data: product, error: productError } = await admin
    .from("products")
    .select("id, name, slug, file_path, price_cents, currency, active")
    .eq("id", ent.product_id)
    .maybeSingle();

  if (productError) {
    console.error("[free-template] Error al leer producto:", ent.product_id, productError.message);
    throw new Error("products");
  }

  const access: Access = {
    entitlementId: ent.id,
    subscriberId: ent.subscriber_id,
    downloads: ent.downloads ?? 0,
    expiresAt: ent.expires_at,
    product: product ?? null,
  };

  if (Date.now() >= new Date(ent.expires_at).getTime()) return { kind: "expired", access };
  if (!(await isPromoActive(admin))) return { kind: "promo-ended", access };
  if (access.downloads >= MAX_FREE_DOWNLOADS) return { kind: "limit", access };
  return { kind: "ok", access };
}
