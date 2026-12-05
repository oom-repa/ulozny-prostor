import { SpaceForm } from "@/components/space-form";

export default function NewSpacePage() {
  return (
    <div className="max-w-2xl">
      <h1 className="h1">Nabídnout úložný prostor</h1>
      <p className="mb-4 text-stone-600">
        Veřejně se ukáže jen město a městská část. Přesnou adresu a váš kontakt uvidí až nájemce, jehož žádost přijmete.
      </p>
      <SpaceForm />
    </div>
  );
}
