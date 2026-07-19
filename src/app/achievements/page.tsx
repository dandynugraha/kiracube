"use client";

// Pencapaian — 10 badge, grid 2 kolom, ikon garis.
import { useRouter } from "next/navigation";
import { BADGES } from "@/lib/constants";
import { useGameStore } from "@/store/useGameStore";
import { useHydrated } from "@/lib/useHydrated";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";

const BADGE_ICONS: Record<string, string> = {
  first_solve: "target",
  speed_demon: "bolt",
  perfect_score: "star",
  full_stack: "sparkle",
  streak_master: "flame",
  code_ninja: "code",
  social_solver: "users",
  explorer: "book",
  challenger: "trophy",
  daily_grinder: "calendar",
};

export default function AchievementsPage() {
  const router = useRouter();
  const badges = useGameStore((s) => s.badges);
  const hydrated = useHydrated();
  const owned = hydrated ? badges : [];

  const share = async () => {
    const text = `Aku sudah membuka ${owned.length}/10 badge di KIRA — Kode Interaktif Rubik's App. Solve the Cube, Learn the Code.`;
    if (navigator.share) {
      try {
        await navigator.share({ text, title: "Badge KIRA" });
      } catch {
        /* dibatalkan */
      }
    } else {
      await navigator.clipboard.writeText(text);
      alert("Teks tersalin.");
    }
  };

  return (
    <main className="flex flex-1 flex-col bg-ground pb-8">
      <AppBar
        title="Pencapaian"
        right={
          <button onClick={share} aria-label="Bagikan" className="text-accent">
            <Icon name="share" className="h-5 w-5" />
          </button>
        }
        onBack={() => router.push("/home")}
      />
      <p className="px-5 text-[14px] font-medium text-secondary">
        {owned.length} dari {BADGES.length} badge terbuka
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2.5 px-4">
        {BADGES.map((b) => {
          const on = owned.includes(b.id);
          return (
            <div
              key={b.id}
              className={`card flex flex-col items-center gap-1.5 p-4 text-center ${on ? "" : "opacity-60"}`}
            >
              <span
                className={`grid h-12 w-12 place-items-center rounded-full ${
                  on ? "bg-accent-soft text-accent" : "bg-fillgray text-tertiary"
                }`}
              >
                <Icon name={on ? BADGE_ICONS[b.id] : "lock"} className="h-6 w-6" />
              </span>
              <span className={`text-[13.5px] font-semibold ${on ? "text-label" : "text-tertiary"}`}>
                {b.name}
              </span>
              <span className="text-[11px] leading-tight text-secondary">{b.desc}</span>
              {on && (
                <span className="tag mt-0.5 bg-green-soft text-green">
                  <Icon name="check" className="h-3 w-3" strokeWidth={2.6} />
                  terbuka
                </span>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
