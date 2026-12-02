// Datos del sitio en un solo lugar.
// SITE_URL se usa para links absolutos (Stripe, emails, metadata).
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://tatakoa.co"
).replace(/\/$/, "");

// URL base para las redirecciones de Stripe (success_url / cancel_url).
// Sale de NEXT_PUBLIC_SITE_URL, nunca del header Origin/Host de la petición
// (lo controla el cliente). Sin la variable: localhost en desarrollo y el
// dominio de producción en cualquier otro entorno.
export function getCheckoutBaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (process.env.NODE_ENV === "development") return "http://localhost:3000";
  console.error("[checkout] Falta NEXT_PUBLIC_SITE_URL; usando https://tatakoa.co");
  return "https://tatakoa.co";
}

export const SITE_NAME = "TATAKOA";

// Titular legal que aparece en Términos, Privacidad y Cookies.
// Cambiar aquí cuando se decida la entidad (p. ej. "TATAKOA LLC").
export const LEGAL_OWNER = "TATAKOA";

// Correo de contacto público (legal, soporte de compras).
export const CONTACT_EMAIL = "infocathearagon@gmail.com";

// Devuelve una ruta interna segura para redirigir después del login.
// Solo acepta rutas que empiezan con "/" (no "//" ni URLs externas).
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}

// Remitente y pie legal de los correos (CAN-SPAM exige dirección postal real).
// Mientras COMPANY_POSTAL_ADDRESS esté vacía, los correos NO se envían.
export const COMPANY_LEGAL_NAME = "Ureflect LLC";
export const COMPANY_POSTAL_ADDRESS = ""; // p. ej. "1234 Main St, Suite 5, Miami, FL 33101, USA"
