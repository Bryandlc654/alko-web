/**
 * La dirección de la oficina tal como se guarda en los ajustes (una sola línea, p. ej.
 * «Calle de Velázquez, 27, 1.º izquierda, 28001 Madrid») convertida en lo que necesitan el
 * enlace «Cómo llegar» y los datos estructurados.
 */

const POSTAL_CODE = /\b\d{5}\b/;
// Piso, puerta o planta («1.º izquierda», «2º dcha», «planta 3»): Google Maps no los entiende
// y pueden hacer que no encuentre el portal.
const FLOOR_PART = /^(\d+\s*\.?\s*[ºª°o]|planta\b|piso\b|puerta\b|izq|dcha|derecha|bajo\b|entresuelo\b)/i;

/** Enlace de Google Maps a la dirección, sin el piso ni la puerta. */
export function mapsUrl(direccion: string): string {
  const query = direccion
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && !FLOOR_PART.test(part))
    .join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || direccion)}`;
}

/** PostalAddress de schema.org: la calle con número y piso, el código postal y Madrid. */
export function postalAddress(direccion: string) {
  const postalCode = direccion.match(POSTAL_CODE)?.[0];
  // La calle es todo lo que va antes del código postal (o la línea entera si no lo hay).
  const street = (postalCode ? direccion.slice(0, direccion.indexOf(postalCode)) : direccion)
    .trim()
    .replace(/,\s*$/, "")
    .trim();
  return {
    "@type": "PostalAddress",
    streetAddress: street || direccion.trim(),
    ...(postalCode && { postalCode }),
    addressLocality: "Madrid",
    addressRegion: "Comunidad de Madrid",
    addressCountry: "ES",
  };
}
