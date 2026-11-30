import nodemailer from "nodemailer";
import { getDbSettingsFull } from "@/lib/db/mysql";
import { SITE } from "@/lib/site";
import type { Lead, SmtpConfig } from "@/lib/types";

/** Servidor SMTP de Brevo (Brevo › SMTP & API › SMTP). El usuario es el login SMTP de la cuenta. */
export const BREVO_SMTP_HOST = "smtp-relay.brevo.com";
export const BREVO_SMTP_PORT = 587;

/** Escapa lo que escribe el visitante antes de meterlo en el HTML del correo. */
function esc(value: string | undefined | null): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Crea un transporte de Nodemailer basado en la configuración provista o guardada en la base de datos.
 */
function createTransport(config: SmtpConfig) {
  const port = Number(config.port) || BREVO_SMTP_PORT;
  // 465 = TLS directo; 587 (Brevo) = STARTTLS, que se exige con requireTLS.
  const isSecure = port === 465 ? true : (config.secure ?? false);

  return nodemailer.createTransport({
    host: config.host || BREVO_SMTP_HOST,
    port,
    secure: isSecure,
    requireTLS: !isSecure,
    auth: {
      user: config.user || "",
      pass: config.password || "",
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

/**
 * Verifica la conexión con el servidor SMTP con los datos provistos.
 */
export async function verifySmtpConnection(config: SmtpConfig): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!config.host || !config.user || !config.password) {
      return { ok: false, error: "Faltan credenciales SMTP (servidor, usuario o contraseña)" };
    }

    const transport = createTransport(config);
    await transport.verify();
    return { ok: true };
  } catch (err: any) {
    console.error("Error verificando conexión SMTP:", err);
    return { ok: false, error: err.message || "No se pudo conectar al servidor SMTP" };
  }
}

/**
 * Envía una notificación por correo electrónico cuando entra un nuevo lead o presupuesto.
 */
export async function sendLeadNotificationEmail(lead: Lead): Promise<boolean> {
  try {
    const settings = await getDbSettingsFull();
    const smtp = settings.smtp;

    if (!smtp || !smtp.enabled || !smtp.host || !smtp.user) {
      console.log("[SMTP] Envío de notificación desactivado o no configurado.");
      return false;
    }

    const transport = createTransport(smtp);
    // Admite varios destinatarios separados por comas (p. ej. presupuesto@ y proyecto@).
    const toAddress = smtp.to || settings.email || "info@alkoreformas.com";
    // En Brevo el usuario SMTP (xxx@smtp-brevo.com) no es un remitente válido: hace falta
    // un «from» de un dominio autenticado en Brevo. Si no se ha puesto, el correo general de la web.
    const fromAddress = smtp.from || `"ALKO Web" <${settings.email || "info@alkoreformas.com"}>`;

    // Texto plano (no HTML): sin escapar, pero sin saltos de línea.
    const subject = `Nuevo lead web [${lead.tipoFormulario.toUpperCase()}]: ${lead.nombre} - ${lead.tipo || "Reforma"}`.replace(
      /[\r\n]+/g,
      " ",
    );

    const fechaFormateada = new Date(lead.creadoEn).toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
          <!-- Cabecera -->
          <div style="background-color: #1e293b; padding: 24px 32px; text-align: left;">
            <span style="color: #38bdf8; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;">ALKO CRM &middot; Notificación en Directo</span>
            <h1 style="color: #ffffff; font-size: 20px; font-weight: 700; margin: 6px 0 0 0;">Nueva Solicitud de Contacto / Presupuesto</h1>
          </div>

          <!-- Cuerpo -->
          <div style="padding: 32px;">
            <p style="color: #475569; font-size: 14px; margin-top: 0; line-height: 1.6;">
              Se ha recibido un nuevo lead a través de la web <strong>ALKO</strong>. A continuación tienes los detalles completos:
            </p>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px;">
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600; width: 140px;">Nombre:</td>
                <td style="padding: 10px 0; color: #0f172a; font-weight: 700;">${esc(lead.nombre)}</td>
              </tr>
              ${lead.telefono ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Teléfono:</td>
                <td style="padding: 10px 0;"><a href="tel:${esc(lead.telefono.replace(/[^+\d]/g, ""))}" style="color: #2563eb; text-decoration: none; font-weight: 600;">${esc(lead.telefono)}</a></td>
              </tr>` : ""}
              ${lead.email ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Email:</td>
                <td style="padding: 10px 0;"><a href="mailto:${encodeURIComponent(lead.email)}" style="color: #2563eb; text-decoration: none; font-weight: 600;">${esc(lead.email)}</a></td>
              </tr>` : ""}
              ${lead.contacto && !lead.email && !lead.telefono ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Contacto:</td>
                <td style="padding: 10px 0; color: #0f172a; font-weight: 600;">${esc(lead.contacto)}</td>
              </tr>` : ""}
              ${lead.tipo ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Tipo de Proyecto:</td>
                <td style="padding: 10px 0; color: #0f172a; font-weight: 600;">${esc(lead.tipo)}</td>
              </tr>` : ""}
              ${lead.superficie ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Superficie:</td>
                <td style="padding: 10px 0; color: #0f172a;">${esc(lead.superficie)}</td>
              </tr>` : ""}
              ${lead.ubicacion ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Ubicación:</td>
                <td style="padding: 10px 0; color: #0f172a;">${esc(lead.ubicacion)}</td>
              </tr>` : ""}
              ${lead.presupuesto ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Presupuesto Est.:</td>
                <td style="padding: 10px 0; color: #0f172a; font-weight: 600; color: #059669;">${esc(lead.presupuesto)}</td>
              </tr>` : ""}
              ${lead.situacion ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Situación:</td>
                <td style="padding: 10px 0; color: #0f172a;">${esc(lead.situacion)}</td>
              </tr>` : ""}
              ${lead.fecha ? `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Plazo previsto:</td>
                <td style="padding: 10px 0; color: #0f172a;">${esc(lead.fecha)}</td>
              </tr>` : ""}
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Origen:</td>
                <td style="padding: 10px 0; color: #64748b;">${esc(lead.origen || "Formulario Web")}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; color: #64748b; font-weight: 600;">Fecha de Envío:</td>
                <td style="padding: 10px 0; color: #64748b;">${fechaFormateada}</td>
              </tr>
            </table>

            ${lead.mensaje ? `
            <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 16px; border-radius: 4px; margin: 20px 0;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; display: block; margin-bottom: 4px;">Mensaje o Comentarios:</span>
              <p style="margin: 0; color: #334155; font-size: 13px; line-height: 1.5; white-space: pre-line;">${esc(lead.mensaje)}</p>
            </div>` : ""}

            <div style="margin-top: 32px; text-align: center;">
              <a href="${SITE.url}/admin/leads" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700; padding: 12px 28px; border-radius: 10px; box-shadow: 0 2px 6px rgba(37,99,235,0.3);">
                Ver y Gestionar en el CRM &rarr;
              </a>
            </div>
          </div>

          <!-- Pie -->
          <div style="background-color: #f1f5f9; padding: 16px 32px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 11px; color: #94a3b8;">
              Este mensaje ha sido enviado automáticamente por el sistema ALKO CRM.
            </p>
          </div>
        </div>
      </div>
    `;

    await transport.sendMail({
      from: fromAddress,
      to: toAddress,
      subject,
      html: htmlBody,
      // Responder al correo contesta directamente al cliente.
      ...(lead.email ? { replyTo: { name: lead.nombre, address: lead.email } } : {}),
    });

    console.log(`[SMTP] Notificación enviada con éxito a ${toAddress}`);
    return true;
  } catch (err) {
    console.warn("[SMTP] Fallo al enviar notificación por correo:", err);
    return false;
  }
}
