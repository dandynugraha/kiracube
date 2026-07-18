"use client";

import { useRouter } from "next/navigation";

export default function AppBar({
  title,
  pill,
  pillClass = "bg-ungu-soft text-ungu",
  onBack,
  dark = false,
}: {
  title: React.ReactNode;
  pill?: string;
  pillClass?: string;
  onBack?: () => void;
  dark?: boolean;
}) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-2.5 px-4 pb-2.5 pt-4">
      <button
        onClick={onBack ?? (() => router.back())}
        aria-label="Kembali"
        className={`grid h-8 w-8 place-items-center rounded-lg font-[family-name:var(--font-display)] font-bold ${
          dark ? "bg-white/10 text-white" : "bg-[#F1EAF2] text-ungu"
        }`}
      >
        ‹
      </button>
      <h1
        className={`flex-1 font-[family-name:var(--font-display)] text-base font-bold ${
          dark ? "text-white" : "text-ink"
        }`}
      >
        {title}
      </h1>
      {pill && <span className={`kira-pill ${pillClass}`}>{pill}</span>}
    </div>
  );
}
