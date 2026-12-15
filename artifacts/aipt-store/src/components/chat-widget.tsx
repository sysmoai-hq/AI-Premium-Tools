import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { Send, Trash2, X } from "lucide-react";
import { WHATSAPP_URL } from "@/config/contact";
import { MAX_MESSAGE_CHARS, chatSession, eraseChat, forgetSession, sendChat, type ChatAction, type Lang } from "@/lib/web-chat";

type Line = { from: "you" | "ai" | "note"; text: string; actions?: ChatAction[] };

const TEXT = {
  bn: {
    open: "AI-কে জিজ্ঞেস করুন",
    role: "AI সহকারী, মানুষ নয়",
    greeting:
      "আসসালামু আলাইকুম! আমি টুলি, AIPT-এর AI সহকারী। কোন কাজটা সহজ করতে চান বলুন, মানানসই একটা টুল খুঁজে দিই। মানুষের সাথে কথা বলতে চাইলে \"মানুষ\" লিখলেই হবে।",
    notice:
      "AI ভুল করতে পারে; অর্ডারের আগে দাম টিমের সাথে মিলিয়ে নিন। উত্তর দেওয়ার জন্য এই চ্যাট রাখা হয়, চাইলে মুছে দিতে পারেন। পাসওয়ার্ড, OTP, PIN বা কার্ড নম্বর লিখবেন না।",
    input: "আপনার কাজটা লিখুন",
    send: "পাঠান",
    close: "চ্যাট বন্ধ করুন",
    erase: "চ্যাট মুছুন",
    erased: "এই চ্যাট মুছে দেওয়া হয়েছে।",
    eraseFailed: "এখন মোছা গেল না। একটু পরে আবার চেষ্টা করুন, অথবা WhatsApp-এ টিমকে জানান।",
    waiting: "লিখছে…",
    busy: "একটু বেশি দ্রুত হয়ে গেছে। কিছুক্ষণ পরে আবার লিখুন, অথবা WhatsApp-এ টিমকে জানান।",
    unavailable: "এখন উত্তর দিতে পারছি না। WhatsApp-এ টিমকে লিখুন, সকাল ১০টা থেকে রাত ১১টা পর্যন্ত কেউ থাকেন।",
    whatsapp: "WhatsApp-এ মানুষের সাথে কথা বলুন",
    you: "আপনি",
  },
  en: {
    open: "Ask our AI",
    role: "AI assistant, not a person",
    greeting:
      "Hello! I'm Tooly, AIPT's AI assistant. Tell me the task you want to make easier and I'll help you find one tool that fits. To talk to a person, just type \"human\".",
    notice:
      "AI can make mistakes; check the price with the team before you order. This chat is stored so it can answer you, and you can delete it. Do not type a password, OTP, PIN or card number.",
    input: "Describe your task",
    send: "Send",
    close: "Close chat",
    erase: "Delete chat",
    erased: "This chat has been deleted.",
    eraseFailed: "It could not be deleted just now. Try again shortly, or tell the team on WhatsApp.",
    waiting: "Typing…",
    busy: "That was a little fast. Try again in a moment, or message the team on WhatsApp.",
    unavailable: "I can't answer right now. Please message the team on WhatsApp, 10am to 11pm.",
    whatsapp: "Talk to a person on WhatsApp",
    you: "You",
  },
} as const;

export default function ChatWidget() {
  const [page] = useLocation();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("bn");
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const t = TEXT[lang];

  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (wasOpen.current) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [lines, busy]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message || busy) return;
    setDraft("");
    setBusy(true);
    setLines((old) => [...old, { from: "you", text: message }]);
    const result = await sendChat(chatSession(), message, lang, page);
    setLines((old) => [
      ...old,
      result.ok
        ? { from: "ai", text: result.reply, actions: result.actions }
        : { from: "note", text: t[result.reason] },
    ]);
    setBusy(false);
  }

  async function erase() {
    if (busy) return;
    setBusy(true);
    const done = await eraseChat(chatSession());
    if (done) forgetSession();
    const note: Line = { from: "note", text: done ? t.erased : t.eraseFailed };
    setLines((old) => (done ? [note] : [...old, note]));
    setBusy(false);
  }

  if (!open) {
    return (
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        data-testid="chat-launcher"
        className="fixed right-4 bottom-24 md:bottom-6 z-30 h-12 min-w-12 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-3 md:px-5 text-sm font-semibold text-white shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
      >
        {/* Phones get a small round button so it never covers the page's own buttons. */}
        <span className="md:hidden" aria-hidden>AI</span>
        <span className="sr-only md:not-sr-only">{t.open}</span>
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label={`AIPT · ${t.role}`}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="fixed z-50 inset-x-2 bottom-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96 flex flex-col max-h-[85dvh] rounded-2xl border border-border bg-background text-foreground shadow-2xl"
    >
      <header className="flex items-center gap-2 border-b border-border p-3">
        <img src={`${import.meta.env.BASE_URL}brand/aipt-icon.svg`} alt="" className="h-8 w-8" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{lang === "bn" ? "টুলি" : "Tooly"} · AIPT</p>
          <p className="text-xs text-muted-foreground">{t.role}</p>
        </div>
        <button type="button" onClick={() => setLang(lang === "bn" ? "en" : "bn")} className="rounded px-2 py-2 text-xs font-semibold">
          {lang === "bn" ? "English" : "বাংলা"}
        </button>
        <button type="button" onClick={() => setOpen(false)} aria-label={t.close} className="rounded p-2">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </header>

      <div role="log" aria-live="polite" className="min-h-40 flex-1 space-y-3 overflow-y-auto p-3 text-sm">
        <p className="rounded-xl bg-muted p-3">{t.greeting}</p>
        {lines.map((line, i) => (
          <div key={i} className={line.from === "you" ? "ml-8 rounded-xl bg-violet-600 p-3 text-white" : "mr-4 rounded-xl bg-muted p-3"}>
            {line.from === "you" && <span className="sr-only">{t.you}: </span>}
            <p className="whitespace-pre-wrap break-words">{line.text}</p>
            {line.actions?.map((a) => (
              <a key={a.url} href={a.url} className="mt-2 block font-semibold underline" {...(a.url.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
                {a.label}
              </a>
            ))}
          </div>
        ))}
        {busy && <p className="text-xs text-muted-foreground">{t.waiting}</p>}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-border p-3">
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // isComposing: Enter also confirms a word in Bangla keyboards.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit();
            }
          }}
          rows={2}
          maxLength={MAX_MESSAGE_CHARS}
          aria-label={t.input}
          placeholder={t.input}
          className="flex-1 resize-none rounded-lg border border-border bg-background p-2 text-base"
        />
        <button type="submit" disabled={busy || !draft.trim()} aria-label={t.send} className="rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50">
          <Send className="h-4 w-4" aria-hidden />
        </button>
      </form>

      <footer className="space-y-2 px-3 pb-3 text-xs text-muted-foreground">
        <p>{t.notice}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground underline">
            {t.whatsapp}
          </a>
          {lines.some((l) => l.from !== "note") && (
            <button type="button" onClick={erase} disabled={busy} className="inline-flex items-center gap-1 py-1 underline disabled:opacity-50">
              <Trash2 className="h-3 w-3" aria-hidden /> {t.erase}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}
