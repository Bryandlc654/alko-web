"use client";

import { useState } from "react";
import NextImage, { type ImageProps } from "next/image";

/** Las fotos subidas desde el panel se sirven desde CloudFront (bucket S3 de imágenes). */
const MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL || "").replace(/\/+$/, "");
/** Transición (30/11/2026): fotos antiguas aún enlazadas a la rama «media» de GitHub. */
const LEGACY_UPLOADS = "https://raw.githubusercontent.com/Bryandlc654/alko-web/media/";

/**
 * next/image con dos añadidos:
 * - Las fotos subidas desde el panel se sirven tal cual desde CloudFront. Ya se suben redimensionadas
 *   a 1920 px en WebP; pasarlas otra vez por el optimizador del servidor solo añadía espera.
 * - Hasta que la foto termina de cargar se ve un bloque gris que late (skeleton). `skeleton={false}`
 *   lo quita, para logos o imágenes con transparencia.
 */
export default function Image({
  src,
  unoptimized,
  className = "",
  onLoad,
  skeleton = true,
  ...props
}: ImageProps & { skeleton?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const isUpload =
    typeof src === "string" &&
    ((Boolean(MEDIA_URL) && src.startsWith(`${MEDIA_URL}/`)) || src.startsWith(LEGACY_UPLOADS));
  const pending = skeleton && !loaded;
  return (
    <NextImage
      src={src}
      unoptimized={unoptimized ?? isUpload}
      className={pending ? `${className} animate-pulse bg-stone-500/20` : className}
      onLoad={(event) => {
        setLoaded(true);
        onLoad?.(event);
      }}
      {...props}
    />
  );
}
