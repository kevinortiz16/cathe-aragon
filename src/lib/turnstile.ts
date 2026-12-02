// Verificación de Cloudflare Turnstile en el servidor.
// Variables: TURNSTILE_SECRET_KEY (servidor) y NEXT_PUBLIC_TURNSTILE_SITE_KEY (widget).
export async function verifyTurnstile(token: string | undefined, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[turnstile] Sin TURNSTILE_SECRET_KEY: se omite la verificación en desarrollo");
      return true;
    }
    console.error("[turnstile] Falta TURNSTILE_SECRET_KEY en este entorno");
    return false;
  }
  if (!token) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!data.success) console.warn("[turnstile] Rechazado:", data["error-codes"]);
    return data.success === true;
  } catch (err) {
    console.error("[turnstile] Error al verificar:", err);
    return false;
  }
}

export function clientIp(request: Request): string | null {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}
