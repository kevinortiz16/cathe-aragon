"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Turnstile, TURNSTILE_ENABLED } from "@/components/forms/turnstile";
import { SUBSCRIBE_ENABLED } from "@/lib/flags";

const inputClass =
  "w-full rounded-lg border border-black/10 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-tatakoa-terracotta/30";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const handleGoogle = async () => {
    // Se calcula al hacer clic (window no existe durante el render en servidor).
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  };

  // El enlace lo genera y envía el servidor (POST /api/auth/enlace); al
  // abrirlo, /auth/confirmar pide tocar "Entrar" y lleva a /cuenta/descargas.
  const handleSendEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("loading");
    setError(null);
    const website = new FormData(e.currentTarget).get("website");
    try {
      const res = await fetch("/api/auth/enlace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website, turnstileToken: captcha ?? undefined }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(data.message);
        setStatus("sent");
        return;
      }
      setError(data.error ?? "No pudimos enviar el enlace. Intenta de nuevo.");
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    }
    // Un token de Turnstile sirve una sola vez: pedir uno nuevo.
    setCaptcha(null);
    setResetKey((k) => k + 1);
    setStatus("idle");
  };

  if (status === "sent") {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-tatakoa-charcoal/70">{message}</p>
        <p className="text-xs text-tatakoa-charcoal/50">
          Puedes pedir otro enlace en 10 minutos.
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            setCaptcha(null);
            setResetKey((k) => k + 1);
          }}
          className="text-xs text-tatakoa-charcoal/60 hover:underline"
        >
          Usar otro email
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* "Entrar con tu correo" usa POST /api/auth/enlace: oculto con la bandera apagada. */}
      {SUBSCRIBE_ENABLED && (
        <>
      <form onSubmit={handleSendEmail} className="space-y-3">
        <label htmlFor="email" className="block text-sm font-medium">
          Entrar con tu correo
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="tu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          required
        />
        {/* Campo trampa para bots: oculto para personas */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <Turnstile onToken={setCaptcha} resetKey={resetKey} />
        <Button
          type="submit"
          className="w-full"
          disabled={status === "loading" || (TURNSTILE_ENABLED && !captcha)}
        >
          {status === "loading" ? "Enviando..." : "Enviarme un enlace para entrar"}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs text-tatakoa-charcoal/40">
        <span className="h-px flex-1 bg-black/10" />o<span className="h-px flex-1 bg-black/10" />
      </div>
        </>
      )}

      <Button variant="outline" onClick={handleGoogle} className="w-full">
        Continuar con Google
      </Button>

      {error && <p className="text-sm text-red-600 text-center">{error}</p>}
    </div>
  );
}
