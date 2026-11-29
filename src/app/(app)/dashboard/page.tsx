import Link from "next/link";
import { getPrayers, getStats } from "@/lib/data/prayers";
import { getProfile } from "@/lib/data/profile";
import { StatCard } from "@/components/prayers/StatCard";
import { PrayerCard } from "@/components/prayers/PrayerCard";
import { Tag } from "@/components/ui/Tag";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function todayLabel() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export default async function DashboardPage() {
  const [profile, prayers, stats] = await Promise.all([getProfile(), getPrayers(), getStats()]);
  const firstName = profile.displayName.split(" ")[0] || "there";
  const recentEntries = prayers.slice(0, 3);

  return (
    <div className="px-6 sm:px-12 py-12 max-w-[1200px] mx-auto">
      <div className="mb-9">
        <h1 className="font-serif text-[30px] text-ink-strong">
          {greeting()}, {firstName}
        </h1>
        <div className="text-sm text-muted mt-1">{todayLabel()}</div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-11">
        <StatCard label="Total prayers">{stats.totalPrayers}</StatCard>
        <StatCard label="Answered rate">
          <span className="text-sage-text">{stats.answeredRate}%</span>
        </StatCard>
        <StatCard label="Most-used tag">
          {stats.mostUsedTag && (
            <Tag name={stats.mostUsedTag.name} hue={stats.mostUsedTag.hue} size="md" />
          )}
        </StatCard>
        <StatCard label="Current streak">
          {stats.currentStreak} <span className="font-sans text-[17px] text-muted">days</span>
        </StatCard>
      </div>

      <div className="flex items-baseline justify-between mb-[18px]">
        <h2 className="font-serif text-xl">Recent entries</h2>
        <Link href="/journal" className="text-sm text-sage-text">
          View all
        </Link>
      </div>

      <div className="flex flex-col gap-3.5">
        {recentEntries.map((prayer) => (
          <PrayerCard key={prayer.id} prayer={prayer} variant="compact" />
        ))}
        {recentEntries.length === 0 && (
          <div className="text-center text-muted text-sm py-16">
            No prayers yet — your recent entries will show up here.
          </div>
        )}
      </div>
    </div>
  );
}
