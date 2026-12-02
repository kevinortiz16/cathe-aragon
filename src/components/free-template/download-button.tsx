"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/components/analytics/gtag";

// Sin token, descarga con la sesión iniciada (/cuenta/descargas).
export function FreeTemplateDownloadButton({ token }: { token?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDownload = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/descargar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(token ? { token } : {}),
      });
      const data = await res.json();
      if (data.url) {
        trackEvent("free_template_download", {});
        // En celular, abrir en la misma pestaña evita bloqueos de pop-ups.
        window.location.href = data.url;
        router.refresh(); // actualiza el contador de descargas
        setLoading(false);
        return;
      }
      if (data.reload) {
        router.refresh();
      }
      setError(data.error ?? "Error al descargar");
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant="primary" onClick={handleDownload} disabled={loading}>
        {loading ? "Preparando..." : "Descargar plantilla"}
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
