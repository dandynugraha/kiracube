"use client";

// Profil — identitas, progres, kelas, sertifikat, statistik, keluar.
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
import Icon from "@/components/ui/Icon";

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
      <header className="flex items-center gap-3.5 px-5 pt-8">
        {user?.avatarUrl ? (
          <Image src={user.avatarUrl} alt="" width={64} height={64} unoptimized className="rounded-full" />
        ) : (
          <div className="grid h-16 w-16 place-items-center rounded-full bg-accent text-[24px] font-bold text-white">
            {(displayName || "K").charAt(0).toUpperCase()}
          </div>
        )}
        <div className="flex-1">
          {user ? (
            <p className="text-[20px] font-bold tracking-tight text-label">{user.name}</p>
          ) : (
            <input
              value={hydrated ? name : ""}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tulis namamu"
              className="w-full bg-transparent text-[20px] font-bold tracking-tight text-label outline-none placeholder:text-tertiary"
            />
          )}
          <p className="text-[13px] text-secondary">
            {user ? user.email : "Mode tamu"} · Level {level}
          </p>
        </div>
      </header>

      {hydrated && !user && (
        <Link href="/login" className="mx-4 mt-4 flex items-center gap-2.5 rounded-xl bg-accent-soft px-4 py-3">
          <Icon name="lock" className="h-4.5 w-4.5 flex-none text-accent" />
          <span className="flex-1 text-[13px] font-semibold text-accent">
            Masuk untuk simpan progres di cloud, kelas, battle, dan sertifikat
          </span>
          <Icon name="chevronRight" className="h-4 w-4 text-accent" />
        </Link>
      )}

      <div className="mx-4 mt-4 grid grid-cols-3 gap-2.5">
        {[
          { label: "Bintang", value: `${total}/18`, icon: "star", tint: "text-amber" },
          { label: "Streak", value: `${hydrated ? streak : 0} hari`, icon: "flame", tint: "text-red" },
          { label: "Badge", value: `${hydrated ? badges.length : 0}/${BADGES.length}`, icon: "medal", tint: "text-teal" },
        ].map((s) => (
          <div key={s.label} className="card flex flex-col items-center gap-1 p-3.5">
            <Icon name={s.icon} className={`h-5.5 w-5.5 ${s.tint}`} />
            <span className="text-[16px] font-bold tabular-nums text-label">{s.value}</span>
            <span className="text-[11px] text-secondary">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="mx-5 mt-4">
        <ProgressBar
          value={(total / 18) * 100}
          label="Menuju sertifikat"
          right={`${Math.round((total / 18) * 100)}%`}
        />
      </div>

      <p className="section-label pt-6">Progres</p>
      <div className="card mx-4 mt-2">
        {LEVEL_ORDER.map((face, i) => {
          const locked = hydrated && i + 1 > level && (stars[face] ?? 0) === 0;
          return (
            <div key={face} className="list-row">
              <span
                className="h-2.5 w-2.5 flex-none rounded-full"
                style={{ background: FACES[face].color, outline: "1px solid rgba(0,0,0,.12)" }}
              />
              <span className="flex-1">
                <span className={`block text-[15px] font-medium ${locked ? "text-tertiary" : "text-label"}`}>
                  {FACES[face].label}
                </span>
                <span className="text-[12px] text-secondary">Level {i + 1}</span>
              </span>
              {locked ? (
                <Icon name="lock" className="h-4 w-4 text-tertiary" />
              ) : (
                <Stars count={hydrated ? (stars[face] ?? 0) : 0} />
              )}
            </div>
          );
        })}
      </div>

      {user && classes.length > 0 && (
        <>
          <p className="section-label pt-6">Kelas saya</p>
          <div className="card mx-4 mt-2">
            {classes.map((c) => (
              <div key={c.id} className="list-row">
                <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-teal-soft text-teal">
                  <Icon name="book" className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="block text-[15px] font-medium text-label">{c.name}</span>
                  <span className="text-[12px] text-secondary">
                    {c.teacherName}
                    {c.school && ` · ${c.school}`}
                  </span>
                </span>
                <button
                  onClick={() => {
                    if (confirm(`Keluar dari kelas ${c.name}?`)) leaveClass(c.id, user.id);
                  }}
                  className="text-[13px] font-semibold text-red"
                >
                  Keluar
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {hydrated && (final.done || certNo) && (
        <>
          <p className="section-label pt-6">Sertifikat</p>
          <Link href="/certificate" className="card mx-4 mt-2 flex items-center gap-3 p-4">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-accent-soft text-accent">
              <Icon name="doc" className="h-5.5 w-5.5" />
            </span>
            <span className="flex-1 font-[family-name:var(--font-mono)] text-[13px] font-medium text-label">
              {certNo ?? "Sertifikat lokal"}
            </span>
            <Icon name="chevronRight" className="h-4 w-4 text-tertiary" />
          </Link>
        </>
      )}

      <p className="section-label pt-6">Statistik</p>
      <div className="card mx-4 mt-2">
        {[
          ["Total solve", `${hydrated ? totalSolves : 0} kali`],
          ["Rata-rata quiz", `${hydrated ? quizAvg : "—"} dari 3`],
          ["Playground dijalankan", `${hydrated ? playgroundRuns : 0} kali`],
          ["Battle", `${hydrated ? battlesWon : 0} menang · ${hydrated ? battlesPlayed - battlesWon : 0} kalah`],
          ["Tantangan harian", `${hydrated ? dailyDates.length : 0} selesai · streak ${hydrated ? dailyStreak(dailyDates) : 0}`],
          ["Final Challenge", hydrated && final.done ? `${final.stars}/18 benar` : "belum"],
        ].map(([k, v]) => (
          <div key={k} className="list-row justify-between">
            <span className="text-[14px] text-secondary">{k}</span>
            <span className="text-[14px] font-semibold tabular-nums text-label">{v}</span>
          </div>
        ))}
      </div>

      <div className="mx-4 mb-5 mt-6 flex flex-col gap-2.5">
        {user && (
          <button
            onClick={() => {
              if (confirm("Keluar dari KIRA? Progres tetap tersimpan di cloud dan perangkat.")) signOut();
            }}
            className="btn btn-secondary w-full gap-2"
          >
            <Icon name="logout" className="h-4.5 w-4.5" />
            Keluar
          </button>
        )}
        <button
          onClick={() => {
            if (confirm("Reset semua progres belajar di perangkat ini?")) resetProgress();
          }}
          className="py-1 text-center text-[13px] font-medium text-red"
        >
          Reset progres lokal
        </button>
      </div>

      <div className="mt-auto" />
      <BottomNav />
    </main>
  );
}
