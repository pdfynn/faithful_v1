import { notFound } from "next/navigation";
import { getPrayerById, getTags } from "@/lib/data/prayers";
import { NewPrayerForm } from "@/components/prayers/NewPrayerForm";

export default async function EditPrayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [prayer, tags] = await Promise.all([getPrayerById(id), getTags()]);
  if (!prayer) notFound();

  return (
    <div className="px-6 py-12 max-w-[700px] mx-auto">
      <NewPrayerForm tagPalette={tags} prayer={prayer} />
    </div>
  );
}
