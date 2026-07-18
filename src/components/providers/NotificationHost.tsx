"use client";

// Banner notifikasi in-app (auto-dismiss 5 detik).
import { useEffect } from "react";
import Link from "next/link";
import { useUserStore } from "@/store/useUserStore";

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
    <div className="animate-pop pointer-events-auto mx-auto flex max-w-sm items-center gap-2.5 rounded-2xl border border-white/20 bg-[#2B2733]/95 px-4 py-3 text-white shadow-2xl backdrop-blur">
      <span className="flex-1 text-xs font-bold">{banner.text}</span>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          dismissBanner();
        }}
        aria-label="Tutup notifikasi"
        className="text-white/60"
      >
        ✕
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
