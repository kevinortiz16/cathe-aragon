// Cuentas sin contraseña para suscriptores y para "Entrar con tu correo".
// Usa el cliente admin (service role): importar solo desde código de servidor.
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Admin = ReturnType<typeof createAdminClient>;

// generateLink se pide como "magiclink" (el usuario ya existe), pero verifyOtp
// usa "email": en @supabase/auth-js 2.110 "magiclink" y "signup" están
// marcados como obsoletos para verificar y "email" cubre ambos.
export const LOGIN_OTP_TYPE = "email" as const;
const ALLOWED_OTP_TYPES = new Set<string>(["email", "magiclink"]);

export function isAllowedOtpType(type: unknown): type is "email" | "magiclink" {
  return typeof type === "string" && ALLOWED_OTP_TYPES.has(type);
}

// hashed_token de Supabase: hexadecimal (56 caracteres hoy). Margen por si cambia.
export function isWellFormedTokenHash(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{20,200}$/.test(value);
}

// Crea el usuario de Auth si no existe (correo ya confirmado) y genera un
// enlace mágico SIN enviarlo. Devuelve el id del usuario y el hashed_token,
// que sirve una sola vez con verifyOtp. Si ya existía (p. ej. entró con
// Google), es la misma cuenta.
export async function prepareLogin(
  admin: Admin,
  email: string,
  { createConfirmed }: { createConfirmed: boolean }
): Promise<{ userId: string; hashedToken: string } | null> {
  if (createConfirmed) {
    const { error } = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (error && error.code !== "email_exists" && error.code !== "user_already_exists") {
      console.error("[cuentas] Error al crear usuario:", error.code, error.message);
      return null;
    }
  }

  // Para un correo sin cuenta, generateLink("magiclink") crea el usuario sin
  // confirmar; se confirma al verificar el enlace.
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data?.properties?.hashed_token || !data.user) {
    console.error("[cuentas] Error al generar enlace:", error?.code, error?.message);
    return null;
  }
  return { userId: data.user.id, hashedToken: data.properties.hashed_token };
}

// Abre la sesión en el servidor (cookies) con un hashed_token.
// Solo en Route Handlers o Server Functions: ahí sí se pueden escribir cookies.
export async function openSession(tokenHash: string, type: "email" | "magiclink" = LOGIN_OTP_TYPE) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) {
    console.warn("[cuentas] verifyOtp rechazado:", error.code, error.message);
    return null;
  }
  return data.user;
}

// Guarda subscribers.user_id si aún no tiene. Un fallo no es fatal: se
// vuelve a intentar al abrir /cuenta/descargas.
export async function linkSubscriber(admin: Admin, subscriberId: string, userId: string) {
  const { error } = await admin
    .from("subscribers")
    .update({ user_id: userId })
    .eq("id", subscriberId)
    .is("user_id", null);
  if (error) console.error("[cuentas] Error al vincular suscriptor:", subscriberId, error.code, error.message);
}

export interface LinkedSubscriber {
  id: string;
  status: string;
}

// Suscriptor de un usuario con sesión: por user_id y, si no hay, por el mismo
// correo (Auth ya comprobó que es suyo: Google o enlace) y lo vincula.
export async function findSubscriberForUser(admin: Admin, user: User): Promise<LinkedSubscriber | null> {
  const { data: byId, error } = await admin
    .from("subscribers")
    .select("id, status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    console.error("[cuentas] Error al leer suscriptor por user_id:", error.message);
    throw new Error("subscribers");
  }
  if (byId) return byId;

  const email = user.email?.trim().toLowerCase();
  if (!email || !user.email_confirmed_at) return null;

  const { data: byEmail, error: emailError } = await admin
    .from("subscribers")
    .select("id, status, user_id")
    .eq("email", email)
    .maybeSingle();
  if (emailError) {
    console.error("[cuentas] Error al leer suscriptor por correo:", emailError.message);
    throw new Error("subscribers");
  }
  if (!byEmail) return null;
  if (byEmail.user_id && byEmail.user_id !== user.id) return null; // es de otra cuenta

  if (!byEmail.user_id) await linkSubscriber(admin, byEmail.id, user.id);
  return { id: byEmail.id, status: byEmail.status };
}
