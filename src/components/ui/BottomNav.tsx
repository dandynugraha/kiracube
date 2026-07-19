"use client";

// Tab bar ala iOS — 3 tab: Beranda, Scan, Profil.
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

const ITEMS = [
  { href: "/home", label: "Beranda", icon: "home" },
  { href: "/scan", label: "Scan", icon: "camera" },
  { href: "/profile", label: "Profil", icon: "person" },
] as const;

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="hairline-t sticky bottom-0 z-40 flex bg-surface/95 px-2 pb-5 pt-1.5 backdrop-blur">
      {ITEMS.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-1 text-[10px] font-medium ${
              active ? "text-accent" : "text-tertiary"
            }`}
          >
            <Icon name={item.icon} className="h-6 w-6" strokeWidth={active ? 2 : 1.7} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
