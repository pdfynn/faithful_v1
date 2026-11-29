"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookIcon,
  CheckCircleIcon,
  GridIcon,
  SettingsIcon,
  StarIcon,
} from "@/components/ui/icons";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: GridIcon },
  { href: "/journal", label: "Journal", icon: BookIcon },
  { href: "/favorites", label: "Favorites", icon: StarIcon },
  { href: "/answered", label: "Answered", icon: CheckCircleIcon },
];

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 bg-ink-strong/35 z-10"
      onClick={onClose}
    >
      <div
        className="absolute top-0 left-0 bottom-0 w-[260px] bg-surface shadow-[6px_0_30px_rgba(0,0,0,0.15)] p-5 pt-7 flex flex-col gap-1"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="font-serif text-lg px-2.5 pb-5">Faithful</div>

        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm ${
                active
                  ? "bg-sage-soft text-sage-deep font-medium"
                  : "text-ink-soft"
              }`}
            >
              <Icon />
              {label}
            </Link>
          );
        })}

        <div className="h-px bg-border my-2.5 mx-2.5" />

        <Link
          href="/settings"
          className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm ${
            pathname === "/settings"
              ? "bg-sage-soft text-sage-deep font-medium"
              : "text-ink-soft"
          }`}
        >
          <SettingsIcon />
          Settings
        </Link>
      </div>
    </div>
  );
}
