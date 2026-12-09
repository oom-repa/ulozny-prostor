"use client";

import { useEffect, useRef, useState } from "react";
import { FEEDBACK_QUESTIONS, REF_COOKIE, type FeedbackQuestion } from "@/lib/feedback";

// Zpětná vazba v prohlížeči: plovoucí tlačítko na každé stránce a otázka ve správnou chvíli.
// Samo se přiloží jen adresa stránky, prohlížeč, velikost okna a poslední chyba z konzole;
// verzi, účet a `?od=` doplní server. Obsah, který uživatel vložil do appky, se neposílá.

let lastConsoleError = "";

function errorText(value: unknown) {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  return typeof value === "string" ? value : JSON.stringify(value) ?? String(value);
}

/** Zachytí poslední chybu z konzole a uloží `?od=jmeno` do cookie (jednou při načtení appky). */
function useFeedbackSetup() {
  useEffect(() => {
    const od = new URLSearchParams(window.location.search).get("od");
    if (od) document.cookie = `${REF_COOKIE}=${encodeURIComponent(od.slice(0, 100))}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;

    const onError = (event: ErrorEvent) => (lastConsoleError = errorText(event.error ?? event.message));
    const onRejection = (event: PromiseRejectionEvent) => (lastConsoleError = errorText(event.reason));
    const original = console.error;
    console.error = (...args: unknown[]) => {
      lastConsoleError = args.map(errorText).join(" ").slice(0, 2000);
      original(...args);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      console.error = original;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
}

async function sendFeedback(data: Record<string, unknown>) {
  const res = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...data,
      pageUrl: window.location.href,
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      consoleError: lastConsoleError,
    }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Odeslání se nepovedlo");
}

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/** Diktování přes Web Speech API (Chrome, Edge, Safari); jinde se tlačítko neukáže. */
function DictateButton({ onText }: { onText: (text: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognition = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- podpora prohlížeče je známá až na klientu
    setSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);
  if (!supported) return null;

  function toggle() {
    if (listening) return recognition.current?.stop();
    const w = window as unknown as Record<string, new () => SpeechRecognitionLike>;
    const r = new (w.SpeechRecognition || w.webkitSpeechRecognition)();
    r.lang = "cs-CZ";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) onText(event.results[i][0].transcript.trim());
      }
    };
    r.onend = () => setListening(false);
    recognition.current = r;
    r.start();
    setListening(true);
  }

  return (
    <button type="button" onClick={toggle} className="btn text-xs" aria-pressed={listening}>
      {listening ? "⏹ Zastavit diktování" : "🎤 Diktovat"}
    </button>
  );
}

const KINDS = [
  ["bug", "Chyba"],
  ["idea", "Nápad"],
  ["impression", "Dojem"],
] as const;

/** Tlačítko „Zpětná vazba“ vpravo dole na každé stránce, i pro nepřihlášené. */
export function FeedbackButton() {
  useFeedbackSetup();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("bug");
  const [message, setMessage] = useState("");
  const [author, setAuthor] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- jméno si pamatujeme v prohlížeči
    setAuthor(localStorage.getItem("feedback-author") ?? "");
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setState("sending");
    try {
      localStorage.setItem("feedback-author", author);
      await sendFeedback({ kind, message, author });
      setMessage("");
      setState("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odeslání se nepovedlo");
      setState("idle");
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="card w-[min(22rem,calc(100vw-2rem))] shadow-lg">
          {state === "sent" ? (
            <div className="space-y-3">
              <p>Díky, zpětnou vazbu jsme dostali.</p>
              <div className="flex gap-2">
                <button type="button" className="btn" onClick={() => setState("idle")}>
                  Napsat další
                </button>
                <button type="button" className="btn" onClick={() => (setOpen(false), setState("idle"))}>
                  Zavřít
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Zpětná vazba</h2>
                <button type="button" onClick={() => setOpen(false)} className="text-stone-500" aria-label="Zavřít">
                  ✕
                </button>
              </div>
              <div className="flex gap-1" role="radiogroup" aria-label="Typ">
                {KINDS.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={kind === value}
                    onClick={() => setKind(value)}
                    className={`flex-1 rounded-md border px-2 py-1 text-sm ${kind === value ? "border-emerald-700 bg-emerald-50 font-semibold text-emerald-900" : "border-stone-300 bg-white"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="label">
                {kind === "bug" ? "Co nefunguje?" : kind === "idea" ? "Co vám chybí?" : "Jak na vás appka působí?"}
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={4} className="input" />
              </label>
              <DictateButton onText={(t) => setMessage((m) => (m ? `${m} ${t}` : t))} />
              <label className="label">
                Kdo jste (nepovinné)
                <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="jméno nebo e-mail" className="input" />
              </label>
              {error && <p className="text-sm text-red-700">{error}</p>}
              <button className="btn-primary w-full" disabled={state === "sending"}>
                {state === "sending" ? "Odesílám…" : "Odeslat"}
              </button>
              <p className="muted text-xs">Přiloží se adresa stránky, verze appky, účet, prohlížeč a poslední chyba z konzole.</p>
            </form>
          )}
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} className="btn-primary rounded-full shadow-lg">
        Zpětná vazba
      </button>
    </div>
  );
}

const SHOWN_KEY = "feedback-question-shown";

/** Jedna otázka ve správnou chvíli: palec a nepovinná věta. Nejvýš jednou za návštěvu, jde zavřít. */
export function FeedbackQuestionCard({ question }: { question: FeedbackQuestion }) {
  const [visible, setVisible] = useState(false);
  const [thumbsUp, setThumbsUp] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(SHOWN_KEY)) return;
    sessionStorage.setItem(SHOWN_KEY, question);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- „jednou za návštěvu“ je známé až na klientu
    setVisible(true);
  }, [question]);
  if (!visible) return null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      await sendFeedback({ question, thumbsUp, message });
    } finally {
      setSent(true);
    }
  }

  return (
    <div className="card mb-4 border-emerald-200 bg-emerald-50/50">
      {sent ? (
        <div className="flex items-center justify-between">
          <p>Díky za odpověď.</p>
          <button type="button" onClick={() => setVisible(false)} className="text-stone-500" aria-label="Zavřít">
            ✕
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium">{FEEDBACK_QUESTIONS[question]}</p>
            <button type="button" onClick={() => setVisible(false)} className="text-stone-500" aria-label="Zavřít">
              ✕
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[true, false].map((up) => (
              <button
                key={String(up)}
                type="button"
                onClick={() => setThumbsUp(up)}
                aria-pressed={thumbsUp === up}
                className={`rounded-md border px-3 py-1 text-lg ${thumbsUp === up ? "border-emerald-700 bg-emerald-100" : "border-stone-300 bg-white"}`}
                aria-label={up ? "Palec nahoru" : "Palec dolů"}
              >
                {up ? "👍" : "👎"}
              </button>
            ))}
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Jedna věta (nepovinné)"
              className="input min-w-0 flex-1"
            />
            <button className="btn-primary" disabled={thumbsUp === null && !message.trim()}>
              Odeslat
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
