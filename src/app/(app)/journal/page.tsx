import { getPrayers, getTags } from "@/lib/data/prayers";
import { JournalFeed } from "@/components/prayers/JournalFeed";
import { ButtonLink } from "@/components/ui/Button";

export default async function JournalPage() {
  const [prayers, tags] = await Promise.all([getPrayers(), getTags()]);

  return (
    <div className="px-6 py-12 max-w-[760px] mx-auto">
      <div className="flex items-baseline justify-between mb-7">
        <h1 className="font-serif text-[30px]">Your prayers</h1>
        <ButtonLink href="/journal/new" size="sm">
          + New prayer
        </ButtonLink>
      </div>

      <JournalFeed prayers={prayers} tagPalette={tags} />
    </div>
  );
}
