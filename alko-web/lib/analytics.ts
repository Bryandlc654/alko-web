/**
 * Consentimiento de cookies y analítica (Google Analytics 4 y Google Ads) con el modo de
 * consentimiento de Google en modo básico: ningún script de Google se carga hasta que el visitante
 * acepta. Las categorías son «analytics» (GA4) y «marketing» (Google Ads).
 *
 * IDs (se fijan al compilar):
 * - NEXT_PUBLIC_GA_ID: medición de Google Analytics 4 (G-…).
 * - NEXT_PUBLIC_GADS_ID: cuenta de Google Ads (AW-…).
 * - NEXT_PUBLIC_GADS_LEAD_LABEL: etiqueta de la conversión «lead» de Google Ads (opcional).
 */

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "";
export const GADS_ID = process.env.NEXT_PUBLIC_GADS_ID || "";
export const GADS_LEAD_LABEL = process.env.NEXT_PUBLIC_GADS_LEAD_LABEL || "";
export const analyticsConfigured = Boolean(GA_ID || GADS_ID);

export const CONSENT_KEY = "alko-consent-v1";
/** Se vuelve a preguntar pasado este tiempo (las guías de la AEPD hablan de 24 meses como máximo). */
const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export interface Consent {
  analytics: boolean;
  marketing: boolean;
  /** Fecha de la elección, en ms. */
  ts: number;
}

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    __alkoApplyConsent?: (consent: Consent) => void;
  }
}

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Consent;
    if (typeof c.ts !== "number" || Date.now() - c.ts > CONSENT_MAX_AGE_MS) return null;
    return { analytics: Boolean(c.analytics), marketing: Boolean(c.marketing), ts: c.ts };
  } catch {
    return null;
  }
}

/** Guarda la elección y la aplica (actualiza el consentimiento y carga Google si procede). */
export function saveConsent(analytics: boolean, marketing: boolean): Consent {
  const consent: Consent = { analytics, marketing, ts: Date.now() };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
  } catch {
    // Navegación privada sin almacenamiento: se aplica solo para esta visita.
  }
  window.__alkoApplyConsent?.(consent);
  // Si retira el consentimiento, se borran las cookies de Google ya creadas.
  if (!analytics) deleteCookies(/^(_ga|_gid|_gat)/);
  if (!marketing) deleteCookies(/^(_gcl|_gac|IDE|test_cookie)/);
  return consent;
}

function deleteCookies(pattern: RegExp) {
  const host = location.hostname;
  const domains = ["", host, `.${host}`, `.${host.replace(/^www\./, "")}`];
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0].trim();
    if (!pattern.test(name)) continue;
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
    }
  }
}

/** Abre la configuración de cookies (lo usa el enlace del pie). */
export const OPEN_COOKIE_SETTINGS = "alko:open-cookie-settings";
export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));
}

/**
 * Lead conseguido (formulario de contacto o chat). Solo se envía si Google está cargado,
 * es decir, si el visitante aceptó la categoría correspondiente.
 */
export function trackLead(source: string) {
  const gtag = window.gtag;
  if (typeof gtag !== "function") return;
  gtag("event", "generate_lead", { form_source: source });
  if (GADS_ID && GADS_LEAD_LABEL) gtag("event", "conversion", { send_to: `${GADS_ID}/${GADS_LEAD_LABEL}` });
}

/**
 * Script en línea que se ejecuta antes que nada: consentimiento denegado por defecto y función
 * que carga gtag.js solo cuando hay alguna categoría aceptada (también en visitas siguientes).
 */
export function consentBootstrapScript(): string {
  const cfg = JSON.stringify({ ga: GA_ID, ads: GADS_ID, key: CONSENT_KEY, maxAge: CONSENT_MAX_AGE_MS });
  return `(function(){var c=${cfg};window.dataLayer=window.dataLayer||[];function g(){dataLayer.push(arguments)}window.gtag=window.gtag||g;
g('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted'});
var loaded=false;
window.__alkoApplyConsent=function(s){g('consent','update',{analytics_storage:s.analytics?'granted':'denied',ad_storage:s.marketing?'granted':'denied',ad_user_data:s.marketing?'granted':'denied',ad_personalization:s.marketing?'granted':'denied'});
if(!(s.analytics||s.marketing))return;var id=c.ga||c.ads;if(!id)return;
if(!loaded){loaded=true;var t=document.createElement('script');t.async=true;t.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);document.head.appendChild(t);g('js',new Date());}
if(s.analytics&&c.ga)g('config',c.ga,{anonymize_ip:true});if(s.marketing&&c.ads)g('config',c.ads);};
try{var r=JSON.parse(localStorage.getItem(c.key)||'null');if(r&&typeof r.ts==='number'&&Date.now()-r.ts<=c.maxAge)window.__alkoApplyConsent(r);}catch(e){}})();`;
}
