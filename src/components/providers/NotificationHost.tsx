"use client";

// Banner notifikasi in-app ala iOS (auto-dismiss 5 detik).
import { useEffect } from "react";
import Link from "next/link";
import { useUserStore } from "@/store/useUserStore";
import Icon from "@/components/ui/Icon";

export default function NotificationHost() {
  const banner = useUserStore((s) => s.banner);
  const dismissBanner = useUserStore((s) => s.dismissBanner);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(dismissBanner, 5000);
    return () => clearTimeout(t);
  }, [banner, dismissBanner]);

  if (!banner) return null;

  const inner = (
    <div className="animate-rise pointer-events-auto mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-black/10 bg-surface/95 px-4 py-3 shadow-[0_10px_32px_rgba(0,0,0,0.16)] backdrop-blur">
      <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-accent-soft text-accent">
        <Icon name="bell" className="h-4.5 w-4.5" />
      </span>
      <span className="flex-1 text-[13px] font-medium leading-snug text-label">{banner.text}</span>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          dismissBanner();
        }}
        aria-label="Tutup notifikasi"
        className="text-tertiary"
      >
        <Icon name="x" className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="pointer-events-none fixed inset-x-3 top-3 z-[70]">
      {banner.href ? (
        <Link href={banner.href} onClick={dismissBanner} className="pointer-events-auto block">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </div>
  );
}
