import { getTags } from "@/lib/data/prayers";
import { NewPrayerForm } from "@/components/prayers/NewPrayerForm";

export default async function NewPrayerPage() {
  const tags = await getTags();

  return (
    <div className="px-6 py-12 max-w-[700px] mx-auto">
      <NewPrayerForm tagPalette={tags} />
    </div>
  );
}
