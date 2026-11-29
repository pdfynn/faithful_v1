"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "@/components/ui/icons";

type TopNavProps = {
  onMenuClick: () => void;
};

export function TopNav({ onMenuClick }: TopNavProps) {
  const pathname = usePathname();
  const isSettings = pathname === "/settings";

  return (
    <div className="flex items-center justify-between px-8 sm:px-12 py-5 bg-surface border-b border-border">
      <Link href="/dashboard" className="font-serif text-xl">
        Faithful
      </Link>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="p-2 rounded-[10px] text-ink-soft hover:bg-panel"
        >
          <MenuIcon />
        </button>
        <div
          className={`w-[34px] h-[34px] rounded-full bg-blue-avatar ${
            isSettings ? "border-2 border-sage" : ""
          }`}
        />
      </div>
    </div>
  );
}
