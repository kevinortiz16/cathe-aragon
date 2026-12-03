"use client";

import { useState } from "react";
import { trackEvent } from "@/components/analytics/gtag";
import { Turnstile, TURNSTILE_ENABLED } from "@/components/forms/turnstile";
import { CITY_LABELS } from "@/lib/cities";
import { SUBSCRIBE_ENABLED } from "@/lib/flags";
import {
  CONSENT_CITY_WAITLIST,
  CONSENT_FREE_TEMPLATE,
  FREE_TEMPLATE_CITIES,
  type FreeTemplateCity,
} from "@/lib/free-template/config";

// Formulario de la plantilla gratis: ciudad + correo. `availableCities` son las
// ciudades que tienen plantilla (lo decide el servidor al renderizar). Si la
// ciudad elegida no tiene, el formulario pasa a "Avísame cuando esté lista".
export function FreeTemplateForm({
  availableCities,
  defaultCity,
  source,
  tone = "dark",
}: {
  availableCities: FreeTemplateCity[];
  defaultCity?: FreeTemplateCity;
  source: string;
  tone?: "light" | "dark";
}) {
  const [city, setCity] = useState<FreeTemplateCity | "">(defaultCity ?? "");
  const [email, setEmail] = useState("");
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  // Ciudades que el servidor dijo que no tienen plantilla (por si cambió desde que cargó la página).
  const [soonCities, setSoonCities] = useState<FreeTemplateCity[]>([]);
  const dark = tone === "dark";

  const waitlist = city !== "" && (!availableCities.includes(city) || soonCities.includes(city));
  const needsCaptcha = TURNSTILE_ENABLED && !captcha;

  const newCaptcha = () => {
    // Un token de Turnstile sirve una sola vez.
    setCaptcha(null);
    setResetKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!city) return;
    setStatus("loading");
    setMessage(null);
    const website = new FormData(e.currentTarget).get("website");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          city,
          waitlist: waitlist || undefined,
          source,
          website,
          turnstileToken: captcha ?? undefined,
        }),
      });
      const data = await res.json();
      if (data.success && data.soon) {
        // No se guardó nada: mostrar el aviso con su propio consentimiento.
        setSoonCities((list) => [...list, city]);
        newCaptcha();
        setStatus("idle");
        return;
      }
      if (data.success && !data.promoEnded) {
        setMessage(data.message);
        setStatus("done");
        trackEvent("generate_lead", { lead_source: waitlist ? `espera-${city}` : source, city });
        return;
      }
      setMessage(data.message ?? data.error ?? "Algo salió mal.");
    } catch {
      setMessage("Error de conexión. Intenta de nuevo.");
    }
    newCaptcha();
    setStatus("error");
  };

  const field = `rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-tatakoa-terracotta/40 ${
    dark ? "bg-white/10 text-white placeholder-white/50 border border-white/20" : "bg-white border border-black/10"
  }`;
  const muted = dark ? "text-white/60" : "text-tatakoa-charcoal/60";
  const accent = dark ? "text-tatakoa-sand" : "text-tatakoa-terracotta";

  // POST /api/subscribe responde 503 con la bandera apagada: no mostrar el formulario.
  if (!SUBSCRIBE_ENABLED) return null;

  return (
    <div className={dark ? "text-white" : "text-tatakoa-charcoal"}>
      <h2 className="text-xl md:text-2xl font-semibold mb-2">
        {waitlist ? "Avísame cuando esté lista" : "Tu guía digital interactiva gratis"}
      </h2>
      <p className={`text-sm mb-4 ${dark ? "text-white/75" : "text-tatakoa-charcoal/70"}`}>
        {waitlist
          ? `La guía de ${CITY_LABELS[city]} todavía no está lista. Déjanos tu correo y te avisamos.`
          : "Elige tu ciudad y te mandamos la guía al correo, junto con los planes de cada semana."}
      </p>

      {status === "done" ? (
        <p className={`font-medium ${accent}`}>{message}</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <label htmlFor={`city-${source}`} className="sr-only">Ciudad</label>
          <select
            id={`city-${source}`}
            required
            value={city}
            onChange={(e) => {
              setCity(e.target.value as FreeTemplateCity);
              setMessage(null);
              setStatus("idle");
            }}
            className={`${field} ${dark ? "[&>option]:text-tatakoa-charcoal" : ""}`}
          >
            <option value="" disabled>Elige tu ciudad</option>
            {FREE_TEMPLATE_CITIES.map((c) => (
              <option key={c} value={c}>{CITY_LABELS[c]}</option>
            ))}
          </select>

          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor={`email-${source}`} className="sr-only">Email</label>
            <input
              id={`email-${source}`}
              type="email"
              autoComplete="email"
              required
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`flex-1 ${field}`}
            />
            {/* Campo trampa para bots: oculto para personas */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <button
              type="submit"
              disabled={status === "loading" || !city || needsCaptcha}
              className="rounded-full bg-tatakoa-terracotta text-white px-5 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {status === "loading" ? "Enviando..." : waitlist ? "Avísame" : "Quiero mi guía"}
            </button>
          </div>
          <Turnstile onToken={setCaptcha} resetKey={resetKey} theme={dark ? "dark" : "light"} />
          <p className={`text-xs ${muted}`}>{waitlist ? CONSENT_CITY_WAITLIST : CONSENT_FREE_TEMPLATE}</p>
        </form>
      )}
      {status === "error" && message && <p className="text-xs text-red-400 mt-2">{message}</p>}
    </div>
  );
}
