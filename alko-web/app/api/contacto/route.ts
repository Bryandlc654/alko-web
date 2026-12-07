import { NextRequest, NextResponse } from "next/server";
import {
  CONTACT_LIMITS,
  CONTACT_MESSAGES,
  FECHAS,
  PRESUPUESTOS,
  SITUACIONES,
  cleanSurface,
  contactKind,
} from "@/lib/contact/config";
import { clientIp, isSameOrigin } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";
import { saveDbLead } from "@/lib/db/mysql";
import { sendLeadNotificationEmail } from "@/lib/email/mailer";
import type { Lead } from "@/lib/types";

export const runtime = "nodejs";

const checkRateLimit = createRateLimiter();

function fail(error: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json(
    { ok: false, error },
    { status, headers: { "Cache-Control": "no-store", ...headers } }
  );
}

const text = (data: FormData, name: string, max: number) =>
  String(data.get(name) ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

const option = (value: string, allowed: readonly string[]) =>
  allowed.includes(value) ? value : "";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail(CONTACT_MESSAGES.invalid, 403);

  // 1. Límite de peticiones por IP
  const rate = checkRateLimit(clientIp(req), {
    limit: CONTACT_LIMITS.perIpRequests,
    windowMs: CONTACT_LIMITS.perIpWindowMs,
    dailyLimit: CONTACT_LIMITS.dailyRequests,
  });
  if (!rate.ok)
    return fail(CONTACT_MESSAGES.tooMany, 429, { "Retry-After": String(rate.retryAfter) });

  // 2. Tamaño del cuerpo y lectura del formulario
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > 64 * 1024) return fail(CONTACT_MESSAGES.tooBig, 413);

  let data: FormData;
  try {
    data = await req.formData();
  } catch {
    return fail(CONTACT_MESSAGES.invalid, 400);
  }

  // 3. Campo trampa anti-spam
  if (String(data.get("website") ?? "").trim()) return NextResponse.json({ ok: true });

  // 4. Procesar formulario rápido o completo
  const rapido = String(data.get("modo") ?? "") === "rapido";
  const origen = text(data, "origen", CONTACT_LIMITS.maxOrigen) || "Web ALKO";
  const nombre = text(data, "nombre", CONTACT_LIMITS.maxNombre);

  let lead: Omit<Lead, "id" | "creadoEn">;

  if (rapido) {
    const email = text(data, "email", CONTACT_LIMITS.maxEmail);
    const telefono = text(data, "telefono", CONTACT_LIMITS.maxTelefono);
    const emailOk = !email || contactKind(email) === "email";
    const telefonoOk = !telefono || contactKind(telefono) === "phone";

    if (!nombre || (!email && !telefono) || !emailOk || !telefonoOk) {
      return fail(CONTACT_MESSAGES.invalid, 400);
    }

    lead = {
      tipoFormulario: "rapido",
      nombre,
      email: email || undefined,
      telefono: telefono || undefined,
      origen,
      estado: "nuevo",
    };
  } else {
    const tipo = text(data, "tipo", CONTACT_LIMITS.maxTipo);
    const ubicacion = text(data, "ubicacion", CONTACT_LIMITS.maxUbicacion);
    const superficie = cleanSurface(text(data, "superficie", CONTACT_LIMITS.maxSuperficie));
    const contacto = text(data, "contacto", CONTACT_LIMITS.maxContacto);
    const situacion = option(text(data, "situacion", 80), SITUACIONES);
    const fecha = option(text(data, "fecha", 80), FECHAS);
    const presupuesto = option(text(data, "presupuesto", 80), PRESUPUESTOS);
    const mensaje = text(data, "mensaje", 2000) || text(data, "detalles", 2000);
    const kind = contactKind(contacto);

    if (!tipo || !nombre || !kind) {
      return fail(CONTACT_MESSAGES.invalid, 400);
    }

    lead = {
      tipoFormulario: "presupuesto",
      nombre,
      contacto,
      email: kind === "email" ? contacto : undefined,
      telefono: kind === "phone" ? contacto : undefined,
      tipo,
      ubicacion: ubicacion || undefined,
      superficie: superficie ? `${superficie} m²` : undefined,
      situacion: situacion || undefined,
      fecha: fecha || undefined,
      presupuesto: presupuesto || undefined,
      mensaje: mensaje || undefined,
      origen,
      estado: "nuevo",
    };
  }

  // 5. Guardar en el CRM del panel
  let savedLead: Lead | null = null;
  try {
    savedLead = await saveDbLead(lead);
  } catch (dbErr) {
    console.warn("Aviso al guardar lead en base de datos:", dbErr);
  }

  // 6. Aviso por correo (SMTP de Amazon SES, configurado en /admin/ajustes). Se envía aunque el
  // guardado haya fallado, para no perder la solicitud.
  const emailed = await sendLeadNotificationEmail(
    savedLead ?? { ...lead, id: "sin-guardar", creadoEn: new Date().toISOString() },
  );

  // Si no se ha podido ni guardar ni avisar, la solicitud se perdería: mejor decírselo al visitante.
  if (!savedLead && !emailed) return fail(CONTACT_MESSAGES.failed, 502);

  return NextResponse.json(
    { ok: true, leadId: savedLead?.id },
    { headers: { "Cache-Control": "no-store" } }
  );
}
