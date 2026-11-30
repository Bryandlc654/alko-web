"use client";

import { analyticsConfigured, openCookieSettings } from "@/lib/analytics";

/** Enlace «Configurar cookies» del pie: vuelve a abrir el banner con las opciones. */
export default function CookieSettingsLink({ label, className }: { label: string; className?: string }) {
  if (!analyticsConfigured) return null;
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      {label}
    </button>
  );
}
