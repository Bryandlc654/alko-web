/**
 * Límites y textos del chat. Sin secretos ni el prompt de sistema: lo importan tanto la
 * ruta /api/chat (servidor) como el widget (navegador).
 *
 * Flujo: el asistente responde como mucho a `maxUserTurns` preguntas breves sobre los servicios
 * y después (o antes, si el visitante pide presupuesto, precio, visita o llamada) pide los datos de
 * contacto con un formulario dentro del propio chat (/api/chat/contacto).
 */
export const AI_LIMITS = {
  /** Preguntas que responde el asistente antes de pedir los datos de contacto. */
  maxUserTurns: 3,
  /** Mensajes que se envían al modelo (como mucho, las 3 preguntas y sus respuestas). */
  maxMessages: 6,
  /** Mensajes máximos aceptados en una petición; por encima se rechaza. */
  maxMessagesAccepted: 12,
  /** Longitud máxima de cada mensaje del usuario, en caracteres. */
  maxMessageChars: 500,
  /** Los mensajes del asistente se recortan a esta longitud al volver en el historial. */
  maxAssistantChars: 800,
  /** Tamaño máximo del cuerpo de la petición, en bytes. */
  maxBodyBytes: 16 * 1024,
  /** Peticiones permitidas por IP en cada ventana. */
  perIpRequests: 8,
  perIpWindowMs: 10 * 60 * 1000,
  /** Tope global diario (por instancia) como red de seguridad ante IP rotatorias. */
  dailyRequests: 600,
  /** Tiempo máximo de espera a OpenAI, en milisegundos. */
  openaiTimeoutMs: 15_000,
  /** Datos del formulario de contacto del chat. */
  maxNombre: 100,
  maxContacto: 120,
  /** Envíos del formulario de contacto del chat por IP en cada ventana. */
  contactPerIp: 3,
  contactWindowMs: 30 * 60 * 1000,
} as const;

/**
 * El visitante pide algo que solo se resuelve hablando con el equipo: se pasa ya a pedir sus datos.
 */
export const CONTACT_INTENT =
  /presupuest|precio|cu[aá]nto (cuesta|vale|sale)|coste|tarifa|visita|llam(ar|adme|ad|en)|contact|cita|reuni[oó]n|quote|price|cost|how much|call me|visit|appointment/i;

/** Textos que ve el visitante. Nunca incluyen detalles internos ni nombres de variables. */
export const AI_MESSAGES = {
  unavailable:
    "El asistente virtual no está disponible en este momento. Déjanos tus datos y te llamamos, o escríbenos por WhatsApp.",
  failed:
    "No hemos podido responder ahora mismo. Déjanos tus datos y te contactamos, o inténtalo de nuevo en unos minutos.",
  tooMany:
    "Has enviado muchas consultas seguidas. Déjanos tus datos y te contactamos, o espera unos minutos.",
  invalid: "No hemos podido leer tu mensaje. Revisa que no esté vacío ni supere los 500 caracteres.",
  tooLong: "Tu mensaje es demasiado largo. Intenta resumirlo en menos de 500 caracteres.",
  askContact:
    "Para darte una respuesta ajustada a tu proyecto, lo mejor es que te llame una persona del equipo. Déjanos tu nombre y un teléfono o email.",
  limitReached:
    "Hasta aquí puedo orientarte por chat. Déjanos tus datos y un técnico del equipo te contacta para estudiar tu proyecto.",
  fallbackIntro:
    "Ahora mismo no puedo responder por chat, pero te cuento qué hacemos: construcción y reformas integrales en Madrid para",
} as const;

/** Los mismos avisos en inglés, para las páginas de /en. */
export const AI_MESSAGES_EN: Record<keyof typeof AI_MESSAGES, string> = {
  unavailable:
    "The virtual assistant is not available right now. Leave us your details and we will call you, or write to us on WhatsApp.",
  failed:
    "We could not reply just now. Leave us your details and we will get in touch, or try again in a few minutes.",
  tooMany: "You have sent a lot of questions in a row. Leave us your details and we will get in touch, or wait a few minutes.",
  invalid: "We could not read your message. Check that it is not empty and is under 500 characters.",
  tooLong: "Your message is too long. Try to keep it under 500 characters.",
  askContact:
    "To give you an answer tailored to your project, it is best that someone from our team calls you. Leave us your name and a phone number or email.",
  limitReached:
    "That is as far as I can help by chat. Leave us your details and one of our team will contact you to look at your project.",
  fallbackIntro:
    "I cannot answer by chat right now, but here is what we do: construction and full renovations in Madrid for",
};

/** Avisos del asistente en el idioma de la página. */
export function aiMessages(locale: "es" | "en"): Record<keyof typeof AI_MESSAGES, string> {
  return locale === "en" ? AI_MESSAGES_EN : AI_MESSAGES;
}
