import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { legacyRedirects } from "./legacy-redirects.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Imágenes subidas desde el panel: S3 servido por CloudFront (NEXT_PUBLIC_MEDIA_URL, fijado al compilar).
const remotePatterns = [];
const mediaUrl = process.env.NEXT_PUBLIC_MEDIA_URL;
if (mediaUrl) {
  const { protocol, hostname } = new URL(mediaUrl);
  remotePatterns.push({ protocol: protocol.replace(":", ""), hostname, pathname: "/uploads/**" });
}
// Transición (30/11/2026): imágenes antiguas en la rama «media» de GitHub, hasta que no quede ninguna URL.
remotePatterns.push({ protocol: "https", hostname: "raw.githubusercontent.com", pathname: "/Bryandlc654/alko-web/media/**" });

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Carpeta autocontenida (.next/standalone) para desplegar en el servidor con solo Node.
  output: "standalone",
  outputFileTracingRoot: __dirname,
  serverExternalPackages: ["mysql2", "bcryptjs"],
  poweredByHeader: false,
  images: {
    // Solo WebP: AVIF pesa algo menos, pero codificarlo es varias veces más lento y la
    // primera petición de cada tamaño dejaba las imágenes varios segundos en cola.
    formats: ["image/webp"],
    // Menos variantes = menos trabajo del optimizador y más aciertos de caché.
    // 2560 cubre pantallas retina y monitores grandes con imágenes a sangre; sin él se estiraba
    // la de 1920 y se veía borrosa. Solo la descargan esas pantallas, y nunca se amplía el
    // original: si la foto mide menos, se sirve a su tamaño real.
    deviceSizes: [640, 828, 1080, 1440, 1920, 2560],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 2678400,
    remotePatterns,
  },
  async redirects() {
    return [
      // Conocimiento pasó a llamarse Journal: artículos y guías en una sola página.
      { source: "/conocimiento", destination: "/journal", permanent: true },
      { source: "/conocimiento/articulos", destination: "/journal", permanent: true },
      { source: "/conocimiento/guias", destination: "/journal#guias", permanent: true },
      { source: "/journal/guias", destination: "/journal#guias", permanent: true },
      { source: "/conocimiento/guias/:slug", destination: "/journal/guias/:slug", permanent: true },
      // El método ALKO es ahora una sección de Nosotros.
      { source: "/metodo", destination: "/nosotros#metodo", permanent: true },
      // Viviendas y reformas integrales se agrupan ahora en Residencial.
      { source: "/servicios/viviendas", destination: "/servicios/residencial", permanent: true },
      { source: "/servicios/reformas-integrales", destination: "/servicios/residencial", permanent: true },
      // Oficinas usa ahora la plantilla común de servicio.
      { source: "/oficinas", destination: "/servicios/oficinas", permanent: true },
      // Artículos de ejemplo retirados.
      { source: "/conocimiento/aerotermia-y-suelo-radiante-en-rehabilitacion", destination: "/journal/suelo-radiante-con-aerotermia", permanent: true },
      { source: "/conocimiento/carpinterias-de-aluminio-de-hoja-oculta", destination: "/journal", permanent: true },
      { source: "/conocimiento/:slug", destination: "/journal/:slug", permanent: true },
      // URL de la web WordPress anterior.
      ...legacyRedirects,
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
        ],
      },
    ];
  },
};

export default nextConfig;
