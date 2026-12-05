import { notFound } from "next/navigation";
import { updateSpace } from "@/app/actions";
import { SpaceForm } from "@/components/space-form";
import { requireProfile } from "@/lib/access";
import { getOwnSpace } from "@/lib/queries";

export default async function EditSpacePage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const space = await getOwnSpace((await params).id, profile.userId);
  if (!space) notFound();
  return (
    <div className="max-w-2xl">
      <h1 className="h1">Upravit inzerát</h1>
      <SpaceForm space={space} update={updateSpace.bind(null, space.id)} />
    </div>
  );
}
