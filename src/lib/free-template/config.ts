// Plantilla gratis por suscripción: datos que comparten el formulario
// (cliente) y las rutas del servidor. Aquí no hay secretos.

export const FREE_TEMPLATE_CITIES = ["washington-dc", "new-york", "miami"] as const;
export type FreeTemplateCity = (typeof FREE_TEMPLATE_CITIES)[number];

export function isFreeTemplateCity(value: unknown): value is FreeTemplateCity {
  return typeof value === "string" && (FREE_TEMPLATE_CITIES as readonly string[]).includes(value);
}

// Texto de consentimiento que se MUESTRA en cada formulario. El servidor guarda
// en subscribers.consent_text esta misma constante (no lo que mande el cliente).
export const CONSENT_FREE_TEMPLATE =
  "Al pedir la plantilla aceptas recibir en este correo el enlace de descarga y los planes de la semana de TATAKOA. Puedes darte de baja cuando quieras desde cualquier correo.";

// Ciudad sin plantilla todavía: "Avísame cuando esté lista".
export const CONSENT_CITY_WAITLIST =
  "Al pedir el aviso aceptas que TATAKOA te escriba a este correo cuando la plantilla de tu ciudad esté lista, y con los planes de la semana. Puedes darte de baja cuando quieras desde cualquier correo.";

export const CONSENT_NEWSLETTER =
  "Al suscribirte aceptas recibir correos de TATAKOA. Puedes darte de baja cuando quieras desde cualquier correo.";

// Respuestas al formulario. La principal es siempre la misma, exista o no el
// correo, para no revelar quién está suscrito.
export const MSG_CHECK_EMAIL = "Revisa tu correo: si todo está bien, te llega el enlace en unos minutos.";
export const MSG_CITY_SOON = "Esa ciudad llega pronto";
// El correo ya tiene su guía (una por correo).
export const MSG_ALREADY_REGISTERED =
  "¡Ups! Este correo ya está registrado. Revisa tu bandeja de entrada y la pestaña Promociones: ahí está tu guía.";
export const msgAlreadyResent = (cityName: string) =>
  `¡Ups! Este correo ya está registrado. Te volvimos a enviar el enlace de tu guía de ${cityName}: revisa tu bandeja de entrada y la pestaña Promociones.`;
export const MSG_WAITLIST_DONE = "¡Listo! Te avisamos cuando la plantilla de tu ciudad esté lista.";

// Límites del acceso gratis.
export const MAX_FREE_DOWNLOADS = 5;
export const RESEND_COOLDOWN_MS = 10 * 60 * 1000;
export const SIGNED_URL_SECONDS = 60;
