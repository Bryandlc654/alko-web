/**
 * Almacén de imágenes subidas desde el panel: bucket S3 privado servido por CloudFront
 * (infra/media-alkoreformas.yaml, stack «alkoreformas-media»).
 *
 * Variables de entorno:
 * - MEDIA_S3_BUCKET y MEDIA_S3_REGION: bucket donde se guardan (prefijo uploads/).
 * - NEXT_PUBLIC_MEDIA_URL: URL pública de CloudFront (también la usan next.config e Image.tsx).
 * - AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY: usuario IAM del stack, limitado a uploads/.
 */
import {
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const PREFIX = "uploads/";

export function s3MediaEnabled(): boolean {
  return Boolean(process.env.MEDIA_S3_BUCKET && process.env.NEXT_PUBLIC_MEDIA_URL);
}

let client: S3Client | null = null;
function s3(): S3Client {
  if (!client) client = new S3Client({ region: process.env.MEDIA_S3_REGION || "eu-west-3" });
  return client;
}

const bucket = () => process.env.MEDIA_S3_BUCKET as string;
const publicUrl = (name: string) =>
  `${(process.env.NEXT_PUBLIC_MEDIA_URL as string).replace(/\/+$/, "")}/${PREFIX}${name}`;

/** Sube la imagen (ya convertida a WebP) y devuelve su URL pública. */
export async function uploadImageToS3(fileName: string, data: Buffer): Promise<string> {
  await s3().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: `${PREFIX}${fileName}`,
      Body: data,
      ContentType: "image/webp",
      // El nombre lleva una marca de tiempo: el archivo nunca cambia, se puede cachear siempre.
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return publicUrl(fileName);
}

export interface S3Upload {
  name: string;
  size: number;
  url: string;
}

/** Imágenes de la carpeta uploads/ del bucket. */
export async function listS3Uploads(): Promise<S3Upload[]> {
  const items: S3Upload[] = [];
  let token: string | undefined;
  do {
    const res = await s3().send(
      new ListObjectsV2Command({ Bucket: bucket(), Prefix: PREFIX, ContinuationToken: token }),
    );
    for (const obj of res.Contents ?? []) {
      const name = (obj.Key ?? "").slice(PREFIX.length);
      if (!name || name.includes("/")) continue;
      items.push({ name, size: obj.Size ?? 0, url: publicUrl(name) });
    }
    token = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (token);
  return items;
}

/** Borra una imagen del bucket. Falla si no existe, para avisar en el panel. */
export async function deleteS3Upload(name: string): Promise<void> {
  const Key = `${PREFIX}${name}`;
  try {
    await s3().send(new HeadObjectCommand({ Bucket: bucket(), Key }));
  } catch {
    throw new Error("La imagen no existe");
  }
  await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key }));
}
