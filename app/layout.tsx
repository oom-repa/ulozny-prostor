import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { FeedbackButton } from "@/components/feedback";
import { SignOutButton } from "@/components/sign-out-button";
import { currentProfile } from "@/lib/access";
import { isOperatorEmail } from "@/lib/operator";
import "./globals.css";

export const metadata: Metadata = {
  title: "Úložný prostor – sklepy, garáže a půdy od sousedů",
  description: "Pronajměte volný sklep, garáž nebo půdu. Nebo najděte, kam uskladnit pneumatiky, krabice či kolo.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const profile = await currentProfile();

  return (
    <html lang="cs">
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">
        <header className="border-b border-stone-200 bg-white">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
            <Link href="/" className="text-base font-bold text-emerald-800">
              Úložný prostor
            </Link>
            <Link href="/">Hledat</Link>
            <Link href="/nabidnout">Nabídnout prostor</Link>
            <Link href="/o-demu" className="text-stone-500">
              O tomto demu
            </Link>
            {profile && (
              <>
                <Link href="/moje-prostory">Moje prostory</Link>
                <Link href="/moje-veci">Moje uskladněné věci</Link>
                {isOperatorEmail(profile.email, process.env.OPERATOR_EMAILS) && (
                  <Link href="/administrace" className="font-semibold text-amber-800">
                    Administrace
                  </Link>
                )}
              </>
            )}
            <span className="ml-auto flex gap-3">
              {profile ? (
                <>
                  <Link href="/profil" className="text-stone-600">
                    {profile.name}
                  </Link>
                  <SignOutButton />
                </>
              ) : (
                <>
                  <Link href="/auth/sign-in">Přihlásit</Link>
                  <Link href="/auth/sign-up" className="font-semibold text-emerald-800">
                    Registrace
                  </Link>
                </>
              )}
            </span>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 pb-20">
          <Disclaimer />
        </footer>
        <FeedbackButton />
      </body>
    </html>
  );
}
