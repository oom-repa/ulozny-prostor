"use client";

import { useFormStatus } from "react-dom";
import { regenerateDemoData } from "@/app/actions";

/** Tlačítko „Přegenerovat demo data“ s potvrzením (jen pro provozovatele, kontroluje i server). */
export function RegenerateDemoButton() {
  return (
    <form
      action={regenerateDemoData}
      onSubmit={(event) => {
        const ok = window.confirm(
          "Smazat všechna demo data (inzeráty, žádosti, rezervace a hodnocení demo účtů) a nahrát výchozí ukázku znovu?",
        );
        if (!ok) event.preventDefault();
      }}
    >
      <Submit />
    </form>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="btn">
      {pending ? "Přegenerovávám…" : "Přegenerovat demo data"}
    </button>
  );
}
