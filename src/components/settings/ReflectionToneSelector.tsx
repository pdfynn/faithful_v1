"use client";

import { useState, useTransition } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { updateReflectionTone } from "@/lib/actions/profile";

const TONES = [
  {
    id: "gentle",
    title: "Gentle and pastoral",
    description: "Warm, unhurried reflections that sit with you in the moment.",
  },
  {
    id: "direct",
    title: "Direct and simple",
    description: "Short, clear reflections that get to the heart of it.",
  },
] as const;

export function ReflectionToneSelector({ initialTone }: { initialTone: "gentle" | "direct" }) {
  const [selected, setSelected] = useState(initialTone);
  const [, startTransition] = useTransition();

  function select(tone: "gentle" | "direct") {
    setSelected(tone);
    startTransition(() => updateReflectionTone(tone));
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {TONES.map((tone) => {
        const active = selected === tone.id;
        return (
          <button
            key={tone.id}
            type="button"
            onClick={() => select(tone.id)}
            className={`text-left rounded-2xl px-[22px] py-5 relative border-[1.5px] ${
              active ? "border-sage bg-sage-softer" : "border-border"
            }`}
          >
            <span
              className={`absolute top-[18px] right-5 w-[18px] h-[18px] rounded-full flex items-center justify-center ${
                active ? "bg-sage" : "border-[1.5px] border-border-strong"
              }`}
            >
              {active && <CheckIcon className="text-surface" />}
            </span>
            <div className="text-[15px] font-medium text-ink pr-6 mb-1.5">{tone.title}</div>
            <div className="text-[13px] text-muted leading-normal">{tone.description}</div>
          </button>
        );
      })}
    </div>
  );
}
