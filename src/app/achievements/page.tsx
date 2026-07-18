"use client";

// Achievement Wall — 10 badge dengan status unlock.
import { useRouter } from "next/navigation";
import { BADGES } from "@/lib/constants";
import { useGameStore } from "@/store/useGameStore";
import { useHydrated } from "@/lib/useHydrated";
import AppBar from "@/components/ui/AppBar";

export default function AchievementsPage() {
  const router = useRouter();
  const badges = useGameStore((s) => s.badges);
  const hydrated = useHydrated();
  const owned = hydrated ? badges : [];

  const share = async () => {
    const text = `🏅 Aku sudah unlock ${owned.length}/10 badge di KIRA — Kode Interaktif Rubik's App! Solve the Cube, Learn the Code 🧩🐍`;
    if (navigator.share) {
      try {
        await navigator.share({ text, title: "Badge KIRA" });
      } catch {
        /* dibatalkan */
      }
    } else {
      await navigator.clipboard.writeText(text);
      alert("Teks tersalin — paste di IG/WA ya!");
    }
  };

  return (
    <main className="flex flex-1 flex-col bg-ground pb-6">
      <AppBar title="🏅 Achievement Wall" onBack={() => router.push("/home")} />
      <div className="flex items-center gap-2 px-5">
        <p className="flex-1 font-[family-name:var(--font-display)] text-sm font-bold text-ink">
          {owned.length} dari {BADGES.length} badge terbuka
        </p>
        <button onClick={share} className="kira-pill bg-ungu-soft text-ungu">
          📤 Share
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5 px-4">
        {BADGES.map((b) => {
          const on = owned.includes(b.id);
          return (
            <div
              key={b.id}
              className={`kira-card flex flex-col items-center gap-1 p-3.5 text-center ${
                on ? "border-teal" : "opacity-55"
              }`}
            >
              <span className="text-2xl">{on ? b.emoji : "🔒"}</span>
              <span
                className={`font-[family-name:var(--font-display)] text-xs font-bold ${
                  on ? "text-ink" : "text-[#A79DAB]"
                }`}
              >
                {b.name}
              </span>
              <span className="text-[9.5px] leading-tight text-muted">{b.desc}</span>
              {on && <span className="kira-pill mt-1 bg-success-soft text-[10px] text-[#135F38]">✓ terbuka</span>}
            </div>
          );
        })}
      </div>
    </main>
  );
}
