"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { MessageSquare, Send, X, RotateCcw, Sparkles, Bot, Loader2, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { AI_LIMITS, aiMessages } from "@/lib/ai/limits";
import { trackLead } from "@/lib/analytics";
import { contactKind } from "@/lib/contact/config";
import { ROUTES } from "@/lib/site";
import { localeFromPath, localizedPath, type Locale } from "@/lib/i18n";

/**
 * Fases de la conversación: «chat» (hasta AI_LIMITS.maxUserTurns preguntas), «contact» (formulario
 * de datos dentro del chat) y «done» (datos enviados).
 */
type Phase = "chat" | "contact" | "done";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

/** Textos del asistente en cada idioma (el idioma sale de la URL: /en es inglés). */
const COPY: Record<Locale, {
  suggestions: string[];
  welcome: string;
  dialog: string;
  title: string;
  subtitle: string;
  reset: string;
  close: string;
  closeLabel: string;
  thinking: string;
  faq: string;
  placeholder: string;
  send: string;
  footer: string;
  open: string;
  tooltip: string;
  leaveDetails: string;
  formName: string;
  formContact: string;
  formPrivacy: string;
  formPrivacyLink: string;
  formSend: string;
  formSending: string;
  formInvalid: string;
  formError: string;
  turnsLeft: (n: number) => string;
  closedInput: string;
}> = {
  es: {
    suggestions: [
      "¿Qué servicios ofrecéis?",
      "¿Hacéis reformas integrales de viviendas?",
      "¿Trabajáis con oficinas y locales?",
      "Quiero pedir presupuesto",
    ],
    welcome:
      "Hola, soy el asistente de ALKO. Te cuento en pocas palabras qué hacemos y, si quieres, un técnico del equipo te llama para estudiar tu proyecto. ¿Qué necesitas?",
    dialog: "Asistente Virtual ALKO",
    title: "ALKO Asistente",
    subtitle: "Arquitectura & Reformas",
    reset: "Reiniciar conversación",
    close: "Cerrar chat",
    closeLabel: "Cerrar ventana de chat",
    thinking: "Consultando asistente",
    faq: "Preguntas frecuentes:",
    placeholder: "Escribe tu consulta sobre tu obra o proyecto...",
    send: "Enviar mensaje",
    footer: "ALKO IA · Atención preliminar y orientación técnica",
    open: "Abrir asistente de arquitectura",
    tooltip: "Asistente ALKO",
    leaveDetails: "Prefiero que me llaméis",
    formName: "Tu nombre",
    formContact: "Teléfono o email",
    formPrivacy: "Acepto la",
    formPrivacyLink: "política de privacidad",
    formSend: "Quiero que me contactéis",
    formSending: "Enviando…",
    formInvalid: "Escribe tu nombre, un teléfono o email válido y acepta la política de privacidad.",
    formError: "No hemos podido enviar tus datos. Inténtalo de nuevo o escríbenos por WhatsApp.",
    turnsLeft: (n) => (n === 1 ? "Te queda 1 pregunta" : `Te quedan ${n} preguntas`),
    closedInput: "Déjanos tus datos y te contactamos",
  },
  en: {
    suggestions: [
      "What services do you offer?",
      "Do you do full home renovations?",
      "Do you work on offices and shops?",
      "I would like a quote",
    ],
    welcome:
      "Hi, I am ALKO's assistant. I can tell you briefly what we do and, if you like, one of our team will call you to look at your project. What do you need?",
    dialog: "ALKO virtual assistant",
    title: "ALKO Assistant",
    subtitle: "Architecture & Renovations",
    reset: "Restart conversation",
    close: "Close chat",
    closeLabel: "Close chat window",
    thinking: "Thinking",
    faq: "Frequently asked questions:",
    placeholder: "Ask about your building work or project...",
    send: "Send message",
    footer: "ALKO AI · Initial guidance and technical advice",
    open: "Open the architecture assistant",
    tooltip: "ALKO Assistant",
    leaveDetails: "I would rather you called me",
    formName: "Your name",
    formContact: "Phone or email",
    formPrivacy: "I accept the",
    formPrivacyLink: "privacy policy",
    formSend: "Please contact me",
    formSending: "Sending…",
    formInvalid: "Enter your name, a valid phone number or email and accept the privacy policy.",
    formError: "We could not send your details. Please try again or write to us on WhatsApp.",
    turnsLeft: (n) => (n === 1 ? "1 question left" : `${n} questions left`),
    closedInput: "Leave us your details and we will get in touch",
  },
};

/**
 * Texto que aparece letra a letra, como si el asistente lo estuviera escribiendo. La velocidad se
 * adapta para que ninguna respuesta tarde más de unos 2,5 s. Con «reducir movimiento» activado se
 * muestra de golpe. Los lectores de pantalla reciben el texto completo desde el principio.
 */
const TYPE_TICK_MS = 20;
const TYPE_MAX_MS = 2500;

function TypewriterText({ text, onTick, onDone }: { text: string; onTick?: () => void; onDone?: () => void }) {
  const [shown, setShown] = useState(0);
  const cb = useRef({ onTick, onDone });
  cb.current = { onTick, onDone };

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !text) {
      setShown(text.length);
      cb.current.onDone?.();
      return;
    }
    const step = Math.max(1, Math.ceil(text.length / (TYPE_MAX_MS / TYPE_TICK_MS)));
    let n = 0;
    const timer = window.setInterval(() => {
      n = Math.min(text.length, n + step);
      setShown(n);
      cb.current.onTick?.();
      if (n >= text.length) {
        window.clearInterval(timer);
        cb.current.onDone?.();
      }
    }, TYPE_TICK_MS);
    return () => window.clearInterval(timer);
  }, [text]);

  const typing = shown < text.length;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, shown)}
        {typing && (
          <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-bronze animate-pulse" />
        )}
      </span>
    </>
  );
}

function welcomeMessage(locale: Locale): Message {
  return { id: "welcome", role: "assistant", content: COPY[locale].welcome, timestamp: new Date() };
}

export default function ChatWidget() {
  const locale = localeFromPath(usePathname());
  const t = COPY[locale];
  const AI_MESSAGES = aiMessages(locale);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => [welcomeMessage(locale)]);

  // Al cambiar de idioma con la conversación sin empezar, la bienvenida pasa al nuevo idioma.
  useEffect(() => {
    setMessages((prev) => (prev.length === 1 && prev[0].id === "welcome" ? [welcomeMessage(locale)] : prev));
  }, [locale]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [phase, setPhase] = useState<Phase>("chat");
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState("");
  const [privacidad, setPrivacidad] = useState(false);
  const [website, setWebsite] = useState(""); // campo trampa
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  /** Mensaje del asistente que se está escribiendo (animación); mientras, no se puede enviar otro. */
  const [typingId, setTypingId] = useState<string | null>(null);
  const pathname = usePathname();

  const userTurns = messages.filter((m) => m.role === "user").length;
  const turnsLeft = Math.max(0, AI_LIMITS.maxUserTurns - userTurns);
  const inputClosed = phase !== "chat" || turnsLeft === 0;
  const busy = isLoading || typingId !== null;
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  /** Durante la escritura se sigue el texto sin animación de scroll (evita tirones). */
  const followTyping = () => {
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  };

  /** Añade una respuesta del asistente que se mostrará con la animación de escritura. */
  const addTypedReply = (content: string, id = `${Date.now()}-a`) => {
    setMessages((prev) => [...prev, { id, role: "assistant", content, timestamp: new Date() }]);
    setTypingId(id);
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages, typingId]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || busy || inputClosed) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setInput("");
    setIsLoading(true);

    try {
      // Solo se envían los mensajes más recientes: el servidor no admite historiales largos.
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-chat-locale": locale },
        body: JSON.stringify({
          messages: newHistory.slice(-AI_LIMITS.maxMessages).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      // El servidor responde siempre con `content` (también en los errores, con un texto
      // amable). Si la respuesta no es la esperada, se muestra un aviso genérico: nunca
      // el mensaje interno de un error.
      const data: unknown = await res.json().catch(() => null);
      const content = (data as { content?: unknown } | null)?.content;
      const askContact = (data as { askContact?: unknown } | null)?.askContact === true;

      addTypedReply(typeof content === "string" && content ? content : AI_MESSAGES.failed);
      if (askContact || !res.ok) setPhase("contact");
    } catch {
      // Sin conexión o petición cancelada.
      addTypedReply(AI_MESSAGES.failed);
      setPhase("contact");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([welcomeMessage(locale)]);
    setTypingId(null);
    setPhase("chat");
    setFormError("");
    setPrivacidad(false);
  };

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!nombre.trim() || !contactKind(contacto) || !privacidad) {
      setFormError(t.formInvalid);
      return;
    }
    setFormError("");
    setSending(true);
    try {
      const res = await fetch("/api/chat/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-chat-locale": locale },
        body: JSON.stringify({
          nombre,
          contacto,
          privacidad,
          website,
          pagina: pathname,
          preguntas: messages.filter((m) => m.role === "user").map((m) => m.content),
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      if (res.ok && data?.ok) {
        trackLead("chat");
        setPhase("done");
        if (data.message) addTypedReply(data.message, `${Date.now()}-ok`);
      } else {
        setFormError(data?.error || t.formError);
      }
    } catch {
      setFormError(t.formError);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50">
      {/* Ventana de chat desplegable (Estilo Light) */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={t.dialog}
          className="mb-4 w-[calc(100vw-2.5rem)] sm:w-[420px] h-[560px] max-h-[82vh] flex flex-col bg-white/95 backdrop-blur-2xl border border-ink/15 shadow-ink/15 overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200"
        >
          {/* Cabecera del chat */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-ink/15 bg-surface/80">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-9 h-9 rounded-full bg-paper border border-[#8B7560]/40 text-bronze">
                <Sparkles className="w-4 h-4 text-bronze" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold tracking-wide text-ink flex items-center gap-1.5 font-sans">
                  {t.title}
                </h3>
                <p className="text-[11px] text-mid">{t.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title={t.reset}
                className="p-1.5 text-mid hover:text-ink hover:bg-piedra/60 transition-colors"
                aria-label={t.reset}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title={t.close}
                className="p-1.5 text-mid hover:text-ink hover:bg-piedra/60 transition-colors"
                aria-label={t.closeLabel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Área de mensajes */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 text-sm bg-[#fafaf8] scroll-smooth">
            {messages.map((m) => {
              const isAssistant = m.role === "assistant";
              return (
                <div
                  key={m.id}
                  className={`flex gap-2.5 ${isAssistant ? "justify-start" : "justify-end"}`}
                >
                  {isAssistant && (
                    <div className="w-7 h-7 rounded-full bg-paper border border-ink/15 flex items-center justify-center text-bronze flex-shrink-0 mt-0.5 shadow-xs">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] px-4 py-2.5 whitespace-pre-line leading-relaxed ${
                      isAssistant
                        ? "bg-paper border border-ink/15 text-ink "
                        : "bg-[#8B7560] text-white border border-[#75624F] "
                    }`}
                  >
                    {m.id === typingId ? (
                      <TypewriterText
                        text={m.content}
                        onTick={followTyping}
                        onDone={() => setTypingId((id) => (id === m.id ? null : id))}
                      />
                    ) : (
                      m.content
                    )}
                    <div
                      className={`text-[10px] mt-1.5 select-none ${
                        isAssistant ? "text-mid" : "text-paper/80 text-right"
                      }`}
                    >
                      {m.timestamp.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Indicador de carga */}
            {isLoading && (
              <div className="flex gap-2.5 justify-start items-center text-mid">
                <div className="w-7 h-7 rounded-full bg-paper border border-ink/15 flex items-center justify-center text-bronze flex-shrink-0 shadow-xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-bronze" />
                </div>
                <div className="px-4 py-2.5 bg-paper border border-ink/15 text-xs text-mid flex items-center gap-1.5">
                  <span>{t.thinking}</span>
                  <span className="inline-flex gap-1">
                    <span className="w-1 h-1 bg-bronze rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1 h-1 bg-bronze rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1 h-1 bg-bronze rounded-full animate-bounce" />
                  </span>
                </div>
              </div>
            )}

            {/* Sugerencias de preguntas rápidas (cuando solo está el mensaje de bienvenida) */}
            {messages.length === 1 && !isLoading && (
              <div className="pt-2">
                <p className="text-[11px] uppercase tracking-wider text-mid font-medium mb-2 px-1">
                  {t.faq}
                </p>
                <div className="flex flex-col gap-1.5">
                  {t.suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSend(suggestion)}
                      className="text-left text-xs px-3.5 py-2.5 bg-paper hover:bg-surface border border-ink/15 hover:border-[#8B7560]/50 text-ink hover:text-ink transition-all duration-200 shadow-xs"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Formulario de datos de contacto dentro del chat */}
            {phase === "contact" && !typingId && (
              <form onSubmit={handleContact} className="border border-[#8B7560]/40 bg-paper p-3.5 space-y-2.5" noValidate>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  maxLength={AI_LIMITS.maxNombre}
                  placeholder={t.formName}
                  autoComplete="name"
                  className="w-full bg-white border border-ink/15 focus:border-[#8B7560] px-3 py-2 text-sm text-ink placeholder-mid focus:outline-none"
                />
                <input
                  type="text"
                  value={contacto}
                  onChange={(e) => setContacto(e.target.value)}
                  maxLength={AI_LIMITS.maxContacto}
                  placeholder={t.formContact}
                  autoComplete="tel"
                  className="w-full bg-white border border-ink/15 focus:border-[#8B7560] px-3 py-2 text-sm text-ink placeholder-mid focus:outline-none"
                />
                {/* Campo trampa para bots: oculto para las personas */}
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />
                <label className="flex items-start gap-2 text-[11px] text-mid">
                  <input
                    type="checkbox"
                    checked={privacidad}
                    onChange={(e) => setPrivacidad(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 accent-[#8B7560]"
                  />
                  <span>
                    {t.formPrivacy}{" "}
                    <Link href={localizedPath(ROUTES.privacy, locale)} className="underline underline-offset-2 hover:text-ink">
                      {t.formPrivacyLink}
                    </Link>
                  </span>
                </label>
                {formError && <p className="text-[11px] text-red-700">{formError}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full bg-bronze hover:bg-[#75624F] text-white text-xs font-semibold py-2.5 disabled:opacity-50 transition-colors"
                >
                  {sending ? t.formSending : t.formSend}
                </button>
              </form>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Formulario de entrada */}
          <div className="p-3 border-t border-ink/15 bg-surface/80">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={AI_LIMITS.maxMessageChars}
                onKeyDown={handleKeyDown}
                placeholder={inputClosed ? t.closedInput : t.placeholder}
                disabled={busy || inputClosed}
                className="flex-1 bg-paper border border-ink/15 focus:border-[#8B7560] focus:ring-1 focus:ring-[#8B7560]/30 px-3.5 py-2.5 text-sm text-ink placeholder-mid focus:outline-none transition-colors shadow-xs"
              />
              <button
                type="submit"
                disabled={!input.trim() || busy || inputClosed}
                aria-label={t.send}
                className="flex items-center justify-center w-10 h-10 bg-bronze hover:bg-[#75624F] text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95 flex-shrink-0"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <Send className="w-4 h-4 text-white" />
                )}
              </button>
            </form>
            <div className="flex items-center justify-between text-[10px] text-mid mt-2">
              <span>{phase === "chat" && userTurns > 0 ? t.turnsLeft(turnsLeft) : t.footer}</span>
              {phase === "chat" && (
                <button
                  type="button"
                  onClick={() => setPhase("contact")}
                  className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-ink"
                >
                  <UserRound className="w-3 h-3" />
                  {t.leaveDetails}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Botón flotante / Burbuja de chat (Estilo Light) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? t.close : t.open}
        className="group relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-paper border border-ink/15 hover:border-[#8B7560]/60 text-bronze shadow-ink/10 transition-all duration-300 hover:scale-105 active:scale-95"
      >
        {/* Anillo de pulso sutil */}
        {!isOpen && (
          <span className="absolute inset-0 bg-[#8B7560]/15 animate-ping opacity-60 pointer-events-none" />
        )}

        {isOpen ? (
          <X className="w-6 h-6 text-ink transition-transform duration-200" />
        ) : (
          <div className="relative">
            <MessageSquare className="w-6 h-6 text-bronze group-hover:text-[#75624F] transition-colors" />
            <Sparkles className="w-3 h-3 text-bronze absolute -top-1 -right-1.5" />
          </div>
        )}

        {/* Tooltip visible en desktop */}
        {!isOpen && (
          <span className="hidden sm:inline-block absolute right-full mr-3 whitespace-nowrap bg-paper border border-ink/15 px-3.5 py-1.5 text-xs text-ink font-medium opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 pointer-events-none">
            {t.tooltip}
          </span>
        )}
      </button>
    </div>
  );
}
