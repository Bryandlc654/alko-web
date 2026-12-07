import { NextRequest, NextResponse } from "next/server";
import { AI_LIMITS } from "@/lib/ai/limits";
import { contactKind } from "@/lib/contact/config";
import { saveDbLead } from "@/lib/db/mysql";
import { sendLeadNotificationEmail } from "@/lib/email/mailer";
import { clientIp, isSameOrigin } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";
import type { Lead } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Datos de contacto que deja el visitante al final de la conversación con el asistente.
 * Se guardan como lead («Chat IA») con las preguntas que hizo, y se avisa por correo.
 */
const checkRateLimit = createRateLimiter();

const TEXT = {
  es: {
    invalid: "Revisa los datos: hace falta tu nombre y un teléfono o email válido, y aceptar la política de privacidad.",
    tooMany: "Ya hemos recibido tus datos. Si necesitas algo más, escríbenos por WhatsApp.",
    failed: "No hemos podido guardar tus datos. Inténtalo de nuevo o escríbenos por WhatsApp.",
    ok: "¡Gracias! Hemos recibido tus datos y una persona del equipo te contactará muy pronto.",
  },
  en: {
    invalid: "Please check your details: we need your name, a valid phone number or email, and your acceptance of the privacy policy.",
    tooMany: "We have already received your details. If you need anything else, write to us on WhatsApp.",
    failed: "We could not save your details. Please try again or write to us on WhatsApp.",
    ok: "Thank you! We have received your details and someone from our team will contact you very soon.",
  },
} as const;

function json(body: Record<string, unknown>, status = 200, headers?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

export async function POST(req: NextRequest) {
  const english = req.headers.get("x-chat-locale") === "en";
  const T = TEXT[english ? "en" : "es"];
  if (!isSameOrigin(req)) return json({ ok: false, error: T.invalid }, 403);

  const rate = checkRateLimit(clientIp(req), {
    limit: AI_LIMITS.contactPerIp,
    windowMs: AI_LIMITS.contactWindowMs,
    dailyLimit: 200,
  });
  if (!rate.ok) return json({ ok: false, error: T.tooMany }, 429, { "Retry-After": String(rate.retryAfter) });

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > AI_LIMITS.maxBodyBytes) return json({ ok: false, error: T.invalid }, 413);

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: T.invalid }, 400);
  }

  // Campo trampa: los bots lo rellenan; se responde como si todo fuera bien.
  if (clean(body.website, 200)) return json({ ok: true, message: T.ok });

  const nombre = clean(body.nombre, AI_LIMITS.maxNombre);
  const contacto = clean(body.contacto, AI_LIMITS.maxContacto);
  const kind = contactKind(contacto);
  if (!nombre || !kind || body.privacidad !== true) return json({ ok: false, error: T.invalid }, 400);

  // Las preguntas que hizo al asistente (solo las del visitante, recortadas) ayudan a preparar la llamada.
  const preguntas = (Array.isArray(body.preguntas) ? body.preguntas : [])
    .slice(0, AI_LIMITS.maxUserTurns + 1)
    .map((q) => clean(q, 300))
    .filter(Boolean);
  const pagina = clean(body.pagina, 120);

  const lead: Omit<Lead, "id" | "creadoEn"> = {
    tipoFormulario: "general",
    nombre,
    contacto,
    email: kind === "email" ? contacto : undefined,
    telefono: kind === "phone" ? contacto : undefined,
    mensaje: preguntas.length
      ? `Preguntas al asistente:\n${preguntas.map((q) => `- ${q}`).join("\n")}`
      : "Dejó sus datos desde el asistente sin hacer preguntas.",
    origen: `Chat IA${pagina ? ` (${pagina})` : ""}${english ? " [EN]" : ""}`,
    estado: "nuevo",
  };

  let saved: Lead | null = null;
  try {
    saved = await saveDbLead(lead);
  } catch (err) {
    console.warn("[chat/contacto] Aviso al guardar el lead:", err);
  }
  const emailed = await sendLeadNotificationEmail(
    saved ?? { ...lead, id: "sin-guardar", creadoEn: new Date().toISOString() },
  );
  if (!saved && !emailed) return json({ ok: false, error: T.failed }, 502);

  return json({ ok: true, message: T.ok });
}
