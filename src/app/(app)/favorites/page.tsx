import { getFavoritePrayers } from "@/lib/data/prayers";
import { PrayerCard } from "@/components/prayers/PrayerCard";

export default async function FavoritesPage() {
  const prayers = await getFavoritePrayers();

  return (
    <div className="px-6 py-12 max-w-[760px] mx-auto">
      <h1 className="font-serif text-[30px] mb-2">Favorites</h1>
      <p className="text-sm text-muted mb-8">Prayers you&apos;ve marked meaningful.</p>

      <div className="flex flex-col gap-4">
        {prayers.map((prayer) => (
          <PrayerCard key={prayer.id} prayer={prayer} variant="list" />
        ))}
        {prayers.length === 0 && (
          <div className="text-center text-muted text-sm py-16">
            You haven&apos;t favorited any prayers yet.
          </div>
        )}
      </div>
    </div>
  );
}
