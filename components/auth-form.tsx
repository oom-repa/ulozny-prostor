"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_LOGIN } from "@/lib/demo-account";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run(String(form.get("email")), String(form.get("password")), String(form.get("name")));
  }

  async function run(email: string, password: string, name = "", next = "/") {
    setPending(true);
    setError("");
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } =
        mode === "sign-up"
          ? await authClient.signUp.email({ email, password, name })
          : await authClient.signIn.email({ email, password });
      if (error) throw error;
      window.location.replace(next);
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
      <h1 className="text-2xl font-bold">{mode === "sign-up" ? "Registrace" : "Přihlášení"}</h1>
      {mode === "sign-up" && <input name="name" placeholder="Jméno" required className="input" />}
      {/* Při přihlášení type="text", aby prošlo i demo jméno (např. vlastnik.vera; na demo účet ho přeloží server). */}
      <input
        name="email"
        type={mode === "sign-up" ? "email" : "text"}
        inputMode="email"
        autoCapitalize="none"
        placeholder={mode === "sign-up" ? "E-mail" : "E-mail nebo demo jméno"}
        required
        className="input"
      />
      <input
        name="password"
        type="password"
        placeholder={mode === "sign-up" ? "Heslo (aspoň 8 znaků)" : "Heslo"}
        minLength={mode === "sign-up" ? 8 : undefined}
        required
        className="input"
      />
      {error && <p className="text-red-600">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {mode === "sign-up" ? "Zaregistrovat" : "Přihlásit"}
      </button>
      {mode === "sign-up" ? (
        <Link href="/auth/sign-in" className="text-sm text-slate-500">
          Už mám účet
        </Link>
      ) : (
        <Link href="/auth/sign-up" className="text-sm text-slate-500">
          Nemám účet – registrace
        </Link>
      )}
      {mode === "sign-in" && (
        <section className="mt-6 space-y-2 border-t border-stone-200 pt-4">
          <h2 className="font-semibold">Vyzkoušet bez registrace</h2>
          <p className="text-sm text-slate-500">
            Každá role má vlastní demo účet s fiktivními daty: {DEMO_ACCOUNTS.map((a) => `${a.label} – ${a.login}`).join(", ")}. Heslo je vždy demo.{" "}
            <Link href="/o-demu" className="underline">
              Co demo umí a jak ho předvést
            </Link>
          </p>
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.login}
              type="button"
              disabled={pending}
              onClick={() => run(account.login, DEMO_LOGIN, "", account.start)}
              className="btn w-full text-left"
            >
              Vyzkoušet jako {account.label[0].toLowerCase() + account.label.slice(1)}
              <span className="block text-xs font-normal text-slate-500">
                {account.label} – {account.login} · {account.description}
              </span>
            </button>
          ))}
        </section>
      )}
    </form>
  );
}
