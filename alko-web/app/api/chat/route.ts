import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { AI_CONFIG, buildSystemPrompt } from "@/lib/ai/config";
import { AI_LIMITS, CONTACT_INTENT, aiMessages } from "@/lib/ai/limits";
import { getSectors } from "@/lib/data";
import { clientIp, isSameOrigin } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";

export const runtime = "nodejs";

type ChatRole = "user" | "assistant";
interface ChatMessage {
  role: ChatRole;
  content: string;
}

/**
 * Respuesta siempre con `content` (el widget la muestra como un mensaje) y `askContact`
 * (true = el widget enseña el formulario de datos de contacto). Los detalles de un fallo se
 * registran en el servidor, nunca se devuelven al visitante.
 */
function reply(content: string, askContact: boolean, status = 200, headers?: Record<string, string>) {
  return NextResponse.json(
    { content, askContact },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

/** Valida y normaliza el historial; devuelve null si algo no es válido. */
function parseMessages(body: unknown): ChatMessage[] | "too_long" | null {
  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > AI_LIMITS.maxMessagesAccepted) return null;

  const messages: ChatMessage[] = [];
  for (const item of raw) {
    const { role, content } = (item ?? {}) as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const text = content.trim();
    if (!text) return null;

    if (role === "user") {
      if (text.length > AI_LIMITS.maxMessageChars) return "too_long";
      messages.push({ role, content: text });
    } else {
      // Las respuestas del asistente vuelven en el historial: se recortan en lugar de rechazarse.
      messages.push({ role, content: text.slice(0, AI_LIMITS.maxAssistantChars) });
    }
  }

  // Debe terminar con una pregunta del usuario.
  if (messages[messages.length - 1].role !== "user") return null;
  return messages;
}

/** Servicios reales del panel para el prompt (con caché breve para no consultar en cada mensaje). */
let servicesCache: { at: number; list: { title: string; descripcion: string }[] } | null = null;
async function services() {
  if (servicesCache && Date.now() - servicesCache.at < 10 * 60 * 1000) return servicesCache.list;
  const list = (await getSectors()).map(({ title, descripcion }) => ({ title, descripcion: descripcion || "" }));
  servicesCache = { at: Date.now(), list };
  return list;
}

const checkRateLimit = createRateLimiter();
let warnedMissingKey = false;

export async function POST(req: NextRequest) {
  // Idioma de la página desde la que se escribe (lo envía el widget): avisos y respuestas en ese idioma.
  const english = req.headers.get("x-chat-locale") === "en";
  const M = aiMessages(english ? "en" : "es");
  if (!isSameOrigin(req)) return reply(M.invalid, false, 403);

  // 1. Límite de peticiones por IP (y tope diario global). Al pasarse, se ofrece dejar los datos.
  const rate = checkRateLimit(clientIp(req), {
    limit: AI_LIMITS.perIpRequests,
    windowMs: AI_LIMITS.perIpWindowMs,
    dailyLimit: AI_LIMITS.dailyRequests,
  });
  if (!rate.ok) return reply(M.tooMany, true, 429, { "Retry-After": String(rate.retryAfter) });

  // 2. Tamaño del cuerpo.
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > AI_LIMITS.maxBodyBytes) return reply(M.tooLong, false, 413);
  let text: string;
  try {
    text = await req.text();
  } catch {
    return reply(M.invalid, false, 400);
  }
  if (Buffer.byteLength(text) > AI_LIMITS.maxBodyBytes) return reply(M.tooLong, false, 413);

  // 3. Formato, número y longitud de los mensajes.
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(M.invalid, false, 400);
  }
  const messages = parseMessages(body);
  if (messages === "too_long") return reply(M.tooLong, false, 413);
  if (!messages) return reply(M.invalid, false, 400);

  // 4. Conversación corta: pasado el límite de preguntas ya no se llama al modelo, se piden los datos.
  //    Se cuenta en el servidor para que no dependa del widget.
  const userTurns = messages.filter((m) => m.role === "user").length;
  if (userTurns > AI_LIMITS.maxUserTurns) return reply(M.limitReached, true);

  const lastQuestion = messages[messages.length - 1].content;
  const wantsContact = CONTACT_INTENT.test(lastQuestion);
  const askContact = wantsContact || userTurns >= AI_LIMITS.maxUserTurns;

  // 5. Sin clave de OpenAI: el chat no se queda mudo; resume los servicios y pide los datos.
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    if (!warnedMissingKey) {
      warnedMissingKey = true;
      console.warn("[chat] Falta OPENAI_API_KEY: el asistente responde con la lista de servicios y pide los datos.");
    }
    const titles = (await services().catch(() => [])).map((s) => s.title).slice(0, 8);
    const content = titles.length
      ? `${M.fallbackIntro} ${titles.join(", ").toLowerCase()}. ${M.askContact}`
      : M.unavailable;
    return reply(content, true);
  }

  try {
    const openai = new OpenAI({ apiKey, timeout: AI_LIMITS.openaiTimeoutMs, maxRetries: 1 });
    const response = await openai.chat.completions.create({
      model: AI_CONFIG.defaultModel,
      temperature: AI_CONFIG.temperature,
      max_tokens: AI_CONFIG.maxTokens,
      messages: [
        { role: "system", content: buildSystemPrompt(await services().catch(() => []), english) },
        ...messages.slice(-AI_LIMITS.maxMessages),
      ],
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) return reply(M.failed, true, 502);
    return reply(content, askContact);
  } catch (error: unknown) {
    const { status, code } = (error ?? {}) as { status?: number; code?: string };
    // Solo estado y código: el mensaje de OpenAI puede incluir un fragmento de la clave.
    console.error("[chat] Error al llamar a OpenAI:", { status, code, tipo: (error as Error)?.name });
    if (status === 401 || status === 403) return reply(M.unavailable, true, 503);
    return reply(M.failed, true, 502);
  }
}
