"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPEN_COOKIE_SETTINGS, analyticsConfigured, readConsent, saveConsent } from "@/lib/analytics";
import { ROUTES } from "@/lib/site";
import { localeFromPath, localizedPath, type Locale } from "@/lib/i18n";

const COPY: Record<Locale, {
  title: string;
  text: string;
  policy: string;
  accept: string;
  reject: string;
  settings: string;
  save: string;
  necessary: string;
  necessaryText: string;
  analytics: string;
  analyticsText: string;
  marketing: string;
  marketingText: string;
  always: string;
}> = {
  es: {
    title: "Cookies",
    text: "Usamos cookies propias necesarias para que la web funcione y, si las aceptas, cookies de Google para medir las visitas y la eficacia de nuestros anuncios. Puedes cambiar tu elección cuando quieras desde «Configurar cookies», al pie de la página.",
    policy: "Política de privacidad",
    accept: "Aceptar todas",
    reject: "Rechazar",
    settings: "Configurar",
    save: "Guardar selección",
    necessary: "Necesarias",
    necessaryText: "Recuerdan tu elección de cookies y mantienen la sesión del panel. No se pueden desactivar.",
    analytics: "Analítica",
    analyticsText: "Google Analytics: cuántas personas visitan la web y qué páginas leen, de forma agregada.",
    marketing: "Publicidad",
    marketingText: "Google Ads: medir si nuestros anuncios traen solicitudes de presupuesto.",
    always: "Siempre activas",
  },
  en: {
    title: "Cookies",
    text: "We use our own cookies that the website needs to work and, if you accept them, Google cookies to measure visits and how well our ads perform. You can change your choice at any time from “Cookie settings” at the bottom of the page.",
    policy: "Privacy policy",
    accept: "Accept all",
    reject: "Reject",
    settings: "Settings",
    save: "Save selection",
    necessary: "Necessary",
    necessaryText: "They remember your cookie choice and keep the admin session. They cannot be switched off.",
    analytics: "Analytics",
    analyticsText: "Google Analytics: how many people visit the site and which pages they read, in aggregate.",
    marketing: "Advertising",
    marketingText: "Google Ads: measuring whether our ads bring in quote requests.",
    always: "Always on",
  },
};

/**
 * Banner de cookies. Aparece mientras no haya elección guardada (o haya caducado) y se vuelve a
 * abrir con el enlace «Configurar cookies» del pie. Rechazar es tan fácil como aceptar.
 */
export default function CookieBanner() {
  const locale = localeFromPath(usePathname());
  const t = COPY[locale];
  const [open, setOpen] = useState(false);
  const [detailed, setDetailed] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (!analyticsConfigured) return;
    const stored = readConsent();
    if (!stored) setOpen(true);
    else {
      setAnalytics(stored.analytics);
      setMarketing(stored.marketing);
    }
    const reopen = () => {
      const current = readConsent();
      setAnalytics(current?.analytics ?? false);
      setMarketing(current?.marketing ?? false);
      setDetailed(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen);
  }, []);

  if (!open) return null;

  const choose = (a: boolean, m: boolean) => {
    saveConsent(a, m);
    setAnalytics(a);
    setMarketing(m);
    setOpen(false);
    setDetailed(false);
  };

  const btn = "px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-banner-title"
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-ink/15 bg-paper text-ink shadow-[0_-8px_30px_rgba(0,0,0,0.12)]"
    >
      <div className="site-wrap flex flex-col gap-4 py-5 md:py-6">
        <div className="flex flex-col gap-2 md:max-w-3xl">
          <p id="cookie-banner-title" className="text-sm font-semibold">
            {t.title}
          </p>
          <p className="text-[13px] leading-relaxed text-mid">
            {t.text}{" "}
            <Link href={localizedPath(ROUTES.privacy, locale)} className="underline underline-offset-2 hover:text-ink">
              {t.policy}
            </Link>
          </p>
        </div>

        {detailed && (
          <div className="grid gap-3 md:grid-cols-3">
            <label className="flex flex-col gap-1 border border-ink/15 p-3">
              <span className="flex items-center justify-between text-xs font-semibold">
                {t.necessary}
                <span className="text-[10px] font-normal uppercase tracking-wider text-mid">{t.always}</span>
              </span>
              <span className="text-[12px] text-mid">{t.necessaryText}</span>
            </label>
            <label className="flex cursor-pointer flex-col gap-1 border border-ink/15 p-3">
              <span className="flex items-center justify-between text-xs font-semibold">
                {t.analytics}
                <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="h-4 w-4 accent-[#8B7560]" />
              </span>
              <span className="text-[12px] text-mid">{t.analyticsText}</span>
            </label>
            <label className="flex cursor-pointer flex-col gap-1 border border-ink/15 p-3">
              <span className="flex items-center justify-between text-xs font-semibold">
                {t.marketing}
                <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="h-4 w-4 accent-[#8B7560]" />
              </span>
              <span className="text-[12px] text-mid">{t.marketingText}</span>
            </label>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => choose(false, false)} className={`${btn} border border-ink/30 hover:border-ink`}>
            {t.reject}
          </button>
          {detailed ? (
            <button type="button" onClick={() => choose(analytics, marketing)} className={`${btn} border border-ink/30 hover:border-ink`}>
              {t.save}
            </button>
          ) : (
            <button type="button" onClick={() => setDetailed(true)} className={`${btn} border border-ink/30 hover:border-ink`}>
              {t.settings}
            </button>
          )}
          <button type="button" onClick={() => choose(true, true)} className={`${btn} bg-ink text-white hover:bg-ink/85`}>
            {t.accept}
          </button>
        </div>
      </div>
    </div>
  );
}
