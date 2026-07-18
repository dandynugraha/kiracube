"use client";

// Profil v2 — avatar Google, progres, kelas saya, sertifikat, statistik, logout.
import Link from "next/link";
import Image from "next/image";
import { FACES, LEVEL_ORDER, BADGES } from "@/lib/constants";
import { useGameStore, totalStars, unlockedLevel, dailyStreak } from "@/store/useGameStore";
import { useUserStore } from "@/store/useUserStore";
import { leaveClass, signOut } from "@/lib/db";
import { useHydrated } from "@/lib/useHydrated";
import BottomNav from "@/components/ui/BottomNav";
import Stars from "@/components/ui/Stars";
import ProgressBar from "@/components/ui/ProgressBar";

export default function ProfilePage() {
  const {
    name,
    setName,
    stars,
    streak,
    badges,
    totalSolves,
    playgroundRuns,
    battlesPlayed,
    battlesWon,
    dailyDates,
    final,
    certNo,
    resetProgress,
  } = useGameStore();
  const user = useUserStore((s) => s.user);
  const classes = useUserStore((s) => s.classes);
  const hydrated = useHydrated();

  const total = hydrated ? totalStars(stars) : 0;
  const level = hydrated ? unlockedLevel(stars) : 1;
  const displayName = user?.name || name;
  const quizAttempted = LEVEL_ORDER.filter((f) => (stars[f] ?? 0) > 0);
  const quizAvg =
    quizAttempted.length > 0
      ? (quizAttempted.reduce((s, f) => s + (stars[f] ?? 0), 0) / quizAttempted.length).toFixed(1)
      : "—";

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <header className="flex items-center gap-3 px-5 pt-6">
        {user?.avatarUrl ? (
          <Image src={user.avatarUrl} alt="" width={56} height={56} unoptimized className="rounded-2xl" />
        ) : (
          <div
            className="grid h-14 w-14 -rotate-6 place-items-center rounded-2xl font-[family-name:var(--font-display)] text-2xl font-extrabold text-white"
            style={{ background: "linear-gradient(140deg, #800080, #274482)" }}
          >
            {(displayName || "K").charAt(0).toUpperCase()}
          </div>
        )}
        <div className="flex-1">
          {user ? (
            <p className="font-[family-name:var(--font-display)] text-lg font-bold text-ink">
              {user.name}
            </p>
          ) : (
            <input
              value={hydrated ? name : ""}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tulis namamu…"
              className="w-full bg-transparent font-[family-name:var(--font-display)] text-lg font-bold text-ink outline-none placeholder:text-muted"
            />
          )}
          <p className="text-xs text-muted">
            {user ? user.email : "Mode tamu"} · Level {level}
          </p>
        </div>
      </header>

      {hydrated && !user && (
        <Link
          href="/login"
          className="mx-5 mt-3 rounded-xl bg-warn-soft px-4 py-2.5 text-center text-[11px] font-bold text-[#8A5C00]"
        >
          🔐 Login untuk simpan progres di cloud, kelas, battle &amp; sertifikat →
        </Link>
      )}

      <div className="mx-5 mt-4 grid grid-cols-3 gap-2.5">
        {[
          { label: "Bintang", value: `${total}/18`, emoji: "⭐" },
          { label: "Streak", value: `${hydrated ? streak : 0} hari`, emoji: "🔥" },
          { label: "Badge", value: `${hydrated ? badges.length : 0}/${BADGES.length}`, emoji: "🏅" },
        ].map((s) => (
          <div key={s.label} className="kira-card flex flex-col items-center p-3">
            <span className="text-xl">{s.emoji}</span>
            <span className="font-[family-name:var(--font-display)] text-base font-extrabold text-ink">
              {s.value}
            </span>
            <span className="text-[10px] text-muted">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="mx-5 mt-4">
        <ProgressBar
          value={(total / 18) * 100}
          label="Progres menuju sertifikat"
          right={`${Math.round((total / 18) * 100)}%`}
        />
      </div>

      <h2 className="px-5 pt-5 text-base font-extrabold text-ink">Progress</h2>
      <div className="mx-5 mt-2 flex flex-col gap-2">
        {LEVEL_ORDER.map((face, i) => {
          const locked = hydrated && i + 1 > level && (stars[face] ?? 0) === 0;
          return (
            <div key={face} className="kira-card flex items-center gap-3 px-3.5 py-2.5">
              <span
                className="h-6 w-6 flex-none -rotate-6 rounded-lg border border-black/10"
                style={{ background: FACES[face].color }}
              />
              <div className="flex-1">
                <p className="font-[family-name:var(--font-display)] text-[13px] font-bold text-ink">
                  {FACES[face].label}
                </p>
                <p className="text-[10px] text-muted">Level {i + 1}</p>
              </div>
              {locked ? <span>🔒</span> : <Stars count={hydrated ? (stars[face] ?? 0) : 0} />}
            </div>
          );
        })}
      </div>

      {/* Kelas Saya */}
      {user && classes.length > 0 && (
        <>
          <h2 className="px-5 pt-5 text-base font-extrabold text-ink">Kelas Saya</h2>
          <div className="mx-5 mt-2 flex flex-col gap-2">
            {classes.map((c) => (
              <div key={c.id} className="kira-card flex items-center gap-2 px-3.5 py-3">
                <div className="flex-1">
                  <p className="font-[family-name:var(--font-display)] text-[13px] font-bold text-ink">
                    📚 {c.name}
                  </p>
                  <p className="text-[10.5px] text-muted">
                    {c.teacherName}
                    {c.school && ` · ${c.school}`}
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (confirm(`Keluar dari kelas ${c.name}?`)) leaveClass(c.id, user.id);
                  }}
                  className="kira-pill bg-[#FCE9EA] text-[#B03540]"
                >
                  Keluar
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Sertifikat */}
      {hydrated && (final.done || certNo) && (
        <>
          <h2 className="px-5 pt-5 text-base font-extrabold text-ink">Sertifikat</h2>
          <Link href="/certificate" className="kira-card mx-5 mt-2 flex items-center gap-2 px-3.5 py-3">
            <span className="text-xl">🎓</span>
            <span className="flex-1 font-[family-name:var(--font-mono)] text-xs font-bold text-ink">
              {certNo ?? "Sertifikat lokal"}
            </span>
            <span className="kira-pill bg-ungu-soft text-ungu">Lihat →</span>
          </Link>
        </>
      )}

      {/* Statistik */}
      <h2 className="px-5 pt-5 text-base font-extrabold text-ink">Statistik</h2>
      <div className="kira-card mx-5 mt-2 flex flex-col gap-1.5 p-4">
        {[
          ["🧩 Total solve", `${hydrated ? totalSolves : 0} kali`],
          ["❓ Quiz rata-rata", `${hydrated ? quizAvg : "—"}/3`],
          ["🐍 Playground runs", `${hydrated ? playgroundRuns : 0}`],
          ["⚔️ Battle", `${hydrated ? battlesWon : 0} menang · ${hydrated ? battlesPlayed - battlesWon : 0} kalah`],
          ["📅 Daily challenge", `${hydrated ? dailyDates.length : 0} selesai · streak ${hydrated ? dailyStreak(dailyDates) : 0}`],
          ["🏆 Final Challenge", hydrated && final.done ? `⭐ ${final.stars}/18` : "belum"],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">{k}</span>
            <span className="font-bold text-ink">{v}</span>
          </div>
        ))}
      </div>

      <div className="mx-5 mb-4 mt-5 flex flex-col gap-2">
        {user && (
          <button
            onClick={() => {
              if (confirm("Logout dari KIRA? Progres tetap tersimpan di cloud & lokal.")) signOut();
            }}
            className="kira-btn kira-btn-ghost w-full"
          >
            Logout
          </button>
        )}
        <button
          onClick={() => {
            if (confirm("Yakin reset semua progres belajar di perangkat ini?")) resetProgress();
          }}
          className="text-center font-[family-name:var(--font-display)] text-xs font-semibold text-danger"
        >
          Reset progres lokal
        </button>
      </div>

      <div className="mt-auto" />
      <BottomNav />
    </main>
  );
}
