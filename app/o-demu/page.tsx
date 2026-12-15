import type { Metadata } from "next";
import Link from "next/link";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { currentProfile } from "@/lib/access";
import { DEMO_ACCOUNTS, DEMO_LOGIN } from "@/lib/demo-account";
import { isOperatorEmail } from "@/lib/operator";

export const metadata: Metadata = { title: "O tomto demu – Úložný prostor" };

// Popis dema pro člověka, který ho nestavěl: co appka dělá, jaké má role, co je opravdu funkční,
// co je simulované a jak demo za pět minut předvést. Stejný text je v README (sekce „Demo“).

const WORKS = [
  "Přihlášení a registrace (registrace jen pro pozvané e-maily; na zkoušení stačí demo účty).",
  "Vložení a úprava inzerátu včetně 1–5 fotek, které se opravdu nahrají a uloží.",
  "Hledání podle města, části, typu, plochy, ceny a vlastností; řazení podle ceny a ceny za m², která se počítá sama.",
  "Žádost o prostor, její přijetí nebo odmítnutí vlastníkem. Po přijetí se oběma stranám ukáže přesná adresa a kontakty, do té doby jsou skryté.",
  "Rezervace ve stavech domluveno → uskladněno → ukončeno; prostor je během ní obsazený a po ukončení se vrátí mezi aktivní.",
  "Oboustranné hodnocení palcem a komentářem po ukončení, počet úspěšných rezervací na veřejném profilu.",
  "Přehledy „Moje prostory“ a „Moje uskladněné věci“ s měsíční cenou a historií.",
  "Administrace provozovatele (jen pro čtení) a tlačítko „Přegenerovat demo data“.",
  "Tlačítko „Zpětná vazba“ vpravo dole – připomínka se opravdu uloží.",
];

const SIMULATED = [
  "Všechna data jsou vymyšlená: lidé, adresy, telefony i inzeráty.",
  "Ukázkový soused Petr Soused je jen v datech – na žádosti sám neodpovídá a nikdo se za něj nepřihlašuje.",
  "Appka neposílá e-maily ani jiná upozornění; novou žádost vlastník uvidí, až se přihlásí.",
  "Platba, smlouva, předání klíčů a pojištění v appce nejsou – strany si je domlouvají samy mimo appku.",
  "Mapa, chat a dostupnost po jednotlivých dnech zatím chybí.",
];

const STEPS = [
  <>
    Na přihlašovací stránce klikněte na <b>Vyzkoušet jako zájemce Zdeněk</b>. V „Moje uskladněné věci“ je přijatá
    žádost – otevřete rezervaci a ukažte, že se po přijetí odkryla adresa a telefon.
  </>,
  <>
    Na <b>Hledat</b> zadejte město Praha a typ Garáž, seřaďte podle ceny za m². Otevřete inzerát Věry Vlastníkové
    (Dejvice) a pošlete žádost „Mám zájem“. Všimněte si, že přesná adresa v inzerátu není.
  </>,
  <>
    Odhlaste se a klikněte na <b>Vyzkoušet jako vlastnice Věra</b>. V „Moje prostory“ přijměte Zdeňkovu žádost.
    Prostor je teď obsazený a vznikla rezervace.
  </>,
  <>
    V rezervaci ji posuňte na <b>uskladněno</b> a pak <b>ukončeno</b> a ohodnoťte druhou stranu palcem. Inzerát je
    znovu aktivní.
  </>,
  <>
    Nakonec <b>Vyzkoušet jako provozovatelka Dana</b>: v Administraci je přehled inzerátů, žádostí a rezervací. Po
    ukázce tam tlačítkem <b>Přegenerovat demo data</b> vrátíte demo do výchozího stavu.
  </>,
];

export default async function AboutDemoPage() {
  const profile = await currentProfile();
  const operator = profile && isOperatorEmail(profile.email, process.env.OPERATOR_EMAILS);
  return (
    <article className="max-w-3xl space-y-6">
      <header>
        <h1 className="h1">O tomto demu</h1>
        <p className="text-stone-700">
          Úložný prostor je „Airbnb na sklepy“: lidé nabízejí volný sklep, garáž nebo půdu a jiní v nich můžou
          uskladnit pneumatiky, krabice nebo kolo. Appka řeší inzerci, hledání a domluvu rezervace; platbu, smlouvu
          a klíče si strany vyřeší samy. Demo slouží k vyzkoušení hlavního průchodu od inzerátu po ukončenou
          rezervaci.
        </p>
      </header>

      <section>
        <h2 className="h2">Role a demo účty</h2>
        <p className="muted mb-2">
          Na <Link href="/auth/sign-in" className="underline">přihlašovací stránce</Link> stačí kliknout na „Vyzkoušet
          jako …“, nebo zadat jméno a heslo <b>{DEMO_LOGIN}</b>.
        </p>
        <ul className="space-y-1">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.login}>
              <b>{account.role}</b> ({account.label}, <code>{account.login}</code>) – {account.description}.
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="h2">Co opravdu funguje</h2>
        <ul className="list-disc space-y-1 pl-5">
          {WORKS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="h2">Co je simulované nebo chybí</h2>
        <ul className="list-disc space-y-1 pl-5">
          {SIMULATED.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="h2">Ukázka za pět minut</h2>
        <ol className="list-decimal space-y-2 pl-5">
          {STEPS.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="h2">Vrácení dema do výchozího stavu</h2>
        <p className="mb-2">
          Po ukázkách provozovatel tlačítkem <b>Přegenerovat demo data</b> (v Administraci) smaže vše, co demo účty
          vytvořily nebo změnily, a nahraje výchozí ukázku znovu. Data se vždy vytvoří k dnešnímu dni.
        </p>
        {operator && <RegenerateDemoButton />}
      </section>
    </article>
  );
}
