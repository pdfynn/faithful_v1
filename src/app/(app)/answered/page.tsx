import Link from "next/link";
import { getAnsweredPrayers } from "@/lib/data/prayers";
import { Tag } from "@/components/ui/Tag";
import { ChevronLeftIcon, ChevronRightIcon, CalendarIcon, CheckIcon } from "@/components/ui/icons";

function currentMonthLabel() {
  return new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default async function AnsweredPage() {
  const prayers = await getAnsweredPrayers();

  return (
    <div className="px-6 sm:px-12 py-14 pb-22 text-center">
      <h1 className="font-serif text-[32px] mb-2.5">Answered prayers</h1>
      <p className="text-[15px] text-muted mb-9">
        {prayers.length} prayers answered so far — every one a small mercy.
      </p>

      <div className="inline-flex items-center gap-[18px] bg-surface border border-border rounded-full px-5 py-2.5 mb-12">
        <ChevronLeftIcon className="text-ink-soft" />
        <div className="flex items-center gap-2.5">
          <CalendarIcon className="text-ink-soft" />
          <span className="text-sm text-ink font-medium">{currentMonthLabel()}</span>
        </div>
        <ChevronRightIcon className="text-ink-soft" />
      </div>

      {prayers.length === 0 ? (
        <div className="text-center text-muted text-sm py-16">
          No answered prayers yet — they&apos;ll show up here on this timeline.
        </div>
      ) : (
        <div className="relative max-w-[880px] mx-auto">
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-amber-soft -translate-x-1/2" />

          {prayers.map((prayer, i) => {
            const leftSide = i % 2 === 0;
            const tag = prayer.tags[0];
            const content = (
              <div>
                <div className="text-[13px] text-muted mb-1.5">{prayer.date}</div>
                <Link
                  href={`/journal/${prayer.id}`}
                  className="block bg-surface border border-border rounded-2xl px-6 py-5 text-left hover:border-border-strong transition-colors"
                >
                  {tag && <Tag name={tag.name} hue={tag.hue} />}
                  <div className="font-serif text-base leading-snug text-ink mt-2.5">
                    {prayer.title || prayer.preview}
                  </div>
                  <div className="text-xs text-amber mt-2.5">
                    Answered after {prayer.answeredAfter}
                  </div>
                </Link>
              </div>
            );

            return (
              <div
                key={prayer.id}
                className="relative grid grid-cols-[1fr_60px_1fr] items-center mb-14"
              >
                <div className="text-right pr-10">{leftSide && content}</div>

                <div className="flex justify-center z-[1]">
                  <div className="w-10 h-10 rounded-full bg-amber flex items-center justify-center shadow-[0_0_0_6px_var(--color-amber-soft)]">
                    <CheckIcon className="text-surface" width={18} height={18} />
                  </div>
                </div>

                <div className="text-left pl-10">{!leftSide && content}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
