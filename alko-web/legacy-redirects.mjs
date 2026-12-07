/**
 * Redirecciones 301 de la web WordPress anterior de alkoreformas.com (sitemap del 30/11/2026).
 *
 * Objetivo: que las URL que Google ya tiene indexadas, y los enlaces externos, lleven a la página
 * equivalente de la web nueva en lugar de dar 404. Las páginas de demostración del tema (Sample Page,
 * Pricing, Blog Style…) no se redirigen a propósito: no tienen equivalente y Google las retira solo.
 *
 * Next quita primero la barra final (/foo/ → /foo) y luego aplica estas reglas.
 */

const P = "/proyectos";
const S = "/servicios";

/** Fichas de proyecto que existen en la web nueva (slug antiguo → nuevo). */
const PROJECTS = {
  "proyecto-reforma-luchana": "reforma-luchana",
  "proyecto-reforma-plaza-de-castilla": "reforma-piso-plaza-de-castilla",
  "proyecto-reforma-hermosilla": "reforma-hermosilla",
  "proyecto-columela": "reforma-columela",
  "proyecto-reforma-juan-montalvo": "reforma-piso-juan-montalvo",
  "proyecto-reforma-alicante": "reforma-alicante",
  "proyecto-reforma-cristobal-bordiu": "reforma-cristobal-bordiu",
  "proyecto-reforma-francisco-lozano": "reforma-francisco-lozano",
  "proyecto-reforma-hilarion-eslava": "reforma-hilarion-eslava",
};

/** Proyectos retirados: al listado. */
const RETIRED_PROJECTS = [
  "proyecto-reforma-reina-victoria",
  "proyecto-reforma-castello",
  "proyecto-reforma-majadahonda",
  "reforma-en-pozuelo-de-alarcon",
];

/** Servicios de empresa con equivalente directo. */
const BUSINESS = "/servicios/servicios-de-reformas-para-empresas";
const BUSINESS_SERVICES = {
  "reformas-locales-comerciales-madrid": "retail",
  "reformas-hoteles-en-madrid": "hospitality",
  "reformas-restaurantes-madrid": "hospitality",
  "reformas-naves-industriales-madrid": "naves-industriales",
  "empresa-de-imagen-corporativa-en-madrid": "implantacion-de-empresas",
};

/** Páginas sueltas (origen → destino). */
const PAGES = {
  // Contacto y presupuesto
  "/pedir-presupuesto-reforma": "/contacto",
  "/contactenos": "/contacto",
  "/contact": "/contacto",
  "/solicitud-enviada": "/contacto",
  // Proyectos
  "/trabajos-realizados": P,
  "/portafolio-original": P,
  "/portafolio-general": P,
  "/portfolio-list": P,
  "/portfolio-grid": P,
  "/portfolio-grid-filter": P,
  "/portfolio-fancy": P,
  "/portfolio-fancy-filter": P,
  // Empresa
  "/team": "/equipo",
  "/about-2": "/nosotros",
  "/process": "/nosotros",
  "/careers": "/trabaja-con-nosotros",
  "/privacy-policy-2": "/politica-de-privacidad",
  // Blog → Journal
  "/blog-sobre-obras-reformas-y-consejos": "/journal",
  "/blog": "/journal",
  "/architecture": "/journal",
  "/asi-puede-beneficiar-una-reforma-integral-a-la-revalorizacion-de-tu-casa": "/journal",
  "/rehabilitacion-energetica-de-las-viviendas": "/journal",
  "/vender-o-alquilar-con-reforma-energetica": "/journal",
  "/ahorrar-energia-en-una-comunidad-de-vecinos": "/journal",
  // Servicios: categorías y páginas sin equivalente directo
  "/servicios/servicios-de-reformas-para-particulares": `${S}/residencial`,
  [BUSINESS]: S,
  "/servicios/empresa-de-construccion-en-madrid/empresa-de-construccion-de-obra-nueva-en-madrid": `${S}/viviendas-unifamiliares`,
  "/servicios/empresa-de-construccion-en-madrid/empresa-de-restauracion-en-madrid": `${S}/restauracion-de-locales`,
  "/servicios/eficiencia-energetica/aerothermia-madrid": "/journal/suelo-radiante-con-aerotermia",
  "/servicios/arquitectos-madrid": S,
  "/servicios/estudio-de-arquitectura-en-madrid": S,
  "/servicios/empresa-de-trabajos-verticales-en-madrid": S,
  "/servicios/empresa-de-trabajos-verticales-en-madrid-2": S,
  "/services": S,
  "/services-02": S,
  "/services-03": S,
};

const permanent = true;

export const legacyRedirects = [
  ...Object.entries(PROJECTS).map(([from, to]) => ({ source: `/${from}`, destination: `${P}/${to}`, permanent })),
  ...RETIRED_PROJECTS.map((from) => ({ source: `/${from}`, destination: P, permanent })),
  ...Object.entries(BUSINESS_SERVICES).map(([from, to]) => ({
    source: `${BUSINESS}/${from}`,
    destination: `${S}/${to}`,
    permanent,
  })),
  ...Object.entries(PAGES).map(([source, destination]) => ({ source, destination, permanent })),
  // Comodines (después de las reglas concretas de arriba):
  // reformas para particulares (baños, cocinas, pintura, fontanería, SATE, fachadas…) → Residencial.
  { source: "/servicios/servicios-de-reformas-para-particulares/:slug*", destination: `${S}/residencial`, permanent },
  { source: `${BUSINESS}/:slug*`, destination: S, permanent },
  { source: "/servicios/empresa-de-construccion-en-madrid/:slug*", destination: S, permanent },
  { source: "/servicios/eficiencia-energetica/:slug*", destination: S, permanent },
  { source: "/services/:slug*", destination: S, permanent },
  { source: "/portfolio_category/:slug*", destination: P, permanent },
  { source: "/category/:slug*", destination: "/journal", permanent },
];
