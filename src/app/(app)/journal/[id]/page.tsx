import { notFound } from "next/navigation";
import { getPrayerById } from "@/lib/data/prayers";
import { getReflection } from "@/lib/data/reflections";
import { EntryDetail } from "@/components/prayers/EntryDetail";

export default async function EntryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prayer = await getPrayerById(id);
  if (!prayer) notFound();

  const reflection = await getReflection(id);

  return (
    <div className="px-6 py-12 max-w-[720px] mx-auto">
      <EntryDetail prayer={prayer} initialReflection={reflection} />
    </div>
  );
}
