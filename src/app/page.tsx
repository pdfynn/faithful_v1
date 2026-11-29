import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";

const FEATURES = [
  {
    title: "Write freely",
    description: "No structure to follow — just an open page for what's on your mind.",
    color: "oklch(92% 0.03 150)",
  },
  {
    title: "Track what's answered",
    description: "See how your prayers unfold over time, and celebrate when they're answered.",
    color: "oklch(92% 0.03 75)",
  },
  {
    title: "Gentle reflection",
    description: "After each entry, receive a short reflection and a verse to sit with.",
    color: "oklch(92% 0.025 230)",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface">
      <header className="flex items-center justify-between px-6 sm:px-14 py-8">
        <div className="font-serif text-xl">Faithful</div>
        <nav className="flex items-center gap-7">
          <Link href="/login" className="text-[15px] text-ink-soft hover:text-ink">
            Log in
          </Link>
          <ButtonLink href="/signup">Get started</ButtonLink>
        </nav>
      </header>

      <section className="relative px-6 sm:px-14 pt-20 pb-24 text-center overflow-hidden">
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[640px] h-[640px] rounded-full bg-sage-soft/60 z-0" />

        <div className="relative z-10">
          <div className="text-[13px] tracking-[0.1em] uppercase text-sage-text mb-5">
            A quiet place for prayer
          </div>
          <h1 className="font-serif text-4xl sm:text-6xl leading-tight max-w-3xl mx-auto mb-6 text-ink-strong">
            Write what&apos;s on your heart,
            <br />
            and watch it unfold.
          </h1>
          <p className="text-lg text-muted max-w-xl mx-auto mb-10 leading-relaxed">
            Faithful is a calm space to keep your prayers, follow their journey, and
            reflect gently along the way.
          </p>
          <ButtonLink href="/signup" size="lg">
            Get started — it&apos;s free
          </ButtonLink>
          <div className="mt-4 text-[13px] text-muted-soft">No account needed to try it.</div>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-border border-t border-border">
        {FEATURES.map((f) => (
          <div key={f.title} className="bg-surface px-8 sm:px-12 py-11 text-center">
            <div
              className="w-11 h-11 rounded-full mx-auto mb-[18px]"
              style={{ background: f.color }}
            />
            <div className="font-serif text-[19px] mb-2">{f.title}</div>
            <div className="text-sm text-muted leading-relaxed">{f.description}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
