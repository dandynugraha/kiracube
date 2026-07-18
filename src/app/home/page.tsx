"use client";

// Home v3 — Lanjut Belajar, Daily Challenge, Battle/Badge, Join Kelas, Mode Guru,
// plus Peta Belajar 6 level (fitur lama dipertahankan).
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { FACES, LEVEL_ORDER, getDailyChallenge, todayWIB } from "@/lib/constants";
import { useGameStore, unlockedLevel, totalStars, allDone, dailyStreak } from "@/store/useGameStore";
import { useUserStore } from "@/store/useUserStore";
import { useHydrated } from "@/lib/useHydrated";
import BottomNav from "@/components/ui/BottomNav";
import Stars from "@/components/ui/Stars";

function ClassTimerChip() {
  const classes = useUserStore((s) => s.classes);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const active = classes.find((c) => c.timerMinutes && c.timerStartedAt);
  if (!active || now === 0) return null;
  const end = new Date(active.timerStartedAt!).getTime() + active.timerMinutes! * 60000;
  const left = Math.max(0, Math.floor((end - now) / 1000));
  if (left === 0) return null;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <span className="kira-pill bg-[#FCE9EA] text-[#B03540]">
      ⏱ {mm}:{ss} — {active.name}
    </span>
  );
}

export default function HomePage() {
  const { name, stars, streak, solvedFaces, badges, dailyDates, touchStreak } = useGameStore();
  const user = useUserStore((s) => s.user);
  const classes = useUserStore((s) => s.classes);
  const notifs = useUserStore((s) => s.notifs);
  const markAllRead = useUserStore((s) => s.markAllRead);
  const hydrated = useHydrated();
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    touchStreak();
  }, [touchStreak]);

  const level = hydrated ? unlockedLevel(stars) : 1;
  const total = hydrated ? totalStars(stars) : 0;
  const done = hydrated && allDone(stars);
  const targetFace = LEVEL_ORDER[Math.min(level, 6) - 1];
  const neverScanned = hydrated && solvedFaces.length === 0 && total === 0;
  const unread = notifs.filter((n) => !n.read).length;
  const daily = getDailyChallenge();
  const dailyDone = hydrated && dailyDates.includes(todayWIB());
  const displayName = user?.name || name;
  const assigned = classes.find((c) => c.assignedLevel);

  return (
    <main className="flex flex-1 flex-col bg-ground">
      {/* Header */}
      <header className="flex items-center gap-2.5 px-5 pt-6">
        {user?.avatarUrl ? (
          <Image
            src={user.avatarUrl}
            alt=""
            width={40}
            height={40}
            unoptimized
            className="rounded-full"
          />
        ) : (
          <div className="grid h-10 w-10 place-items-center rounded-full bg-ungu font-[family-name:var(--font-display)] text-base font-extrabold text-white">
            {(displayName || "K").charAt(0).toUpperCase()}
          </div>
        )}
        <div className="flex-1">
          <h1 className="text-base font-bold leading-tight text-ink">
            Halo{displayName ? `, ${displayName.split(" ")[0]}` : ""}! 👋
          </h1>
          <p className="text-[11px] text-muted">
            ⭐ {total}/18 bintang · 🔥 {hydrated ? streak : 0} hari · 🏅{" "}
            {hydrated ? badges.length : 0}/10
          </p>
        </div>
        <button
          onClick={() => {
            setShowNotifs(!showNotifs);
            markAllRead();
          }}
          aria-label="Notifikasi"
          className="relative grid h-9 w-9 place-items-center rounded-xl bg-[#F1EAF2] text-base"
        >
          🔔
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-danger text-[9px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>
      </header>

      {showNotifs && (
        <div className="kira-card mx-4 mt-2 max-h-52 overflow-y-auto p-3">
          {notifs.length === 0 ? (
            <p className="text-center text-xs text-muted">Belum ada notifikasi 🤫</p>
          ) : (
            notifs.map((n) => (
              <Link
                key={n.id}
                href={n.href ?? "#"}
                className="block border-b border-line py-2 text-xs font-semibold text-ink last:border-0"
              >
                {n.text}
              </Link>
            ))
          )}
        </div>
      )}

      <div className="flex flex-col gap-2.5 px-4 pt-3">
        {/* Guest banner */}
        {hydrated && !user && (
          <Link
            href="/login"
            className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-[11px] font-bold text-[#8A5C00]"
          >
            🔓 Login untuk unlock kelas, battle, leaderboard &amp; sertifikat →
          </Link>
        )}

        {/* Assignment guru */}
        {assigned && (
          <Link
            href="/solve"
            className="rounded-xl bg-[#E8EDF8] px-3.5 py-2.5 text-[11px] font-bold text-navy"
          >
            📢 {assigned.teacherName} assign: kerjakan Level {assigned.assignedLevel} —{" "}
            {FACES[LEVEL_ORDER[assigned.assignedLevel! - 1]].label}!
          </Link>
        )}
        <ClassTimerChip />

        {/* Lanjut Belajar */}
        <Link
          href={neverScanned ? "/scan" : done ? "/final" : "/solve"}
          className="relative flex flex-col gap-2 overflow-hidden rounded-3xl p-4 text-white shadow-[0_10px_24px_rgba(128,0,128,.3)]"
          style={{ background: "linear-gradient(140deg, #800080, #274482)" }}
        >
          <span aria-hidden className="absolute -top-4 right-[-10px] h-16 w-16 -rotate-[14deg] rounded-2xl bg-white/10" />
          <span className="font-[family-name:var(--font-display)] text-[13px] font-extrabold tracking-wide">
            {neverScanned ? "📷 SCAN RUBIK PERTAMA" : done ? "🏆 FINAL CHALLENGE" : "▶ LANJUT BELAJAR"}
          </span>
          <span className="text-xs font-bold text-[#E8D9F0]">
            {neverScanned
              ? "Mulai petualangan coding-mu di sini!"
              : done
                ? "Semua level beres — waktunya tantangan akhir!"
                : `Level ${level} — ${FACES[targetFace].label} · sisi ${targetFace}`}
          </span>
          <span className="h-2 w-full overflow-hidden rounded-full bg-white/20">
            <span
              className="block h-full rounded-full bg-[#3FDBDB] transition-all"
              style={{ width: `${Math.round((total / 18) * 100)}%` }}
            />
          </span>
        </Link>

        {/* Daily Challenge */}
        <Link
          href="/daily"
          className="flex flex-col gap-1 rounded-3xl border-[1.5px] border-[#B8E0E0] bg-teal-soft p-3.5"
        >
          <span className="font-[family-name:var(--font-display)] text-[11px] font-extrabold tracking-wide text-teal-deep">
            📅 DAILY CHALLENGE {dailyDone && "✓ selesai!"}
          </span>
          <span className="text-[13px] font-bold text-[#114D4D]">&ldquo;{daily.title}&rdquo;</span>
          <span className="flex items-center gap-2">
            <span className="kira-pill bg-teal text-white">
              {dailyDone ? "Lihat →" : "Mulai →"}
            </span>
            <span className="text-[10.5px] font-semibold text-[#5F8A8A]">
              🔥 streak {hydrated ? dailyStreak(dailyDates) : 0} hari
            </span>
          </span>
        </Link>

        {/* Battle + Badge */}
        <div className="flex gap-2.5">
          <Link href="/battle" className="kira-card flex flex-1 flex-col items-start gap-0.5 p-3.5">
            <span className="text-xl">⚔️</span>
            <span className="font-[family-name:var(--font-display)] text-[13px] font-bold text-ink">
              Battle
            </span>
            <span className="text-[10px] text-muted">Tantang temanmu!</span>
          </Link>
          <Link
            href="/achievements"
            className="kira-card flex flex-1 flex-col items-start gap-0.5 p-3.5"
          >
            <span className="text-xl">🏅</span>
            <span className="font-[family-name:var(--font-display)] text-[13px] font-bold text-ink">
              Badge
            </span>
            <span className="text-[10px] text-muted">
              {hydrated ? badges.length : 0}/10 unlocked
            </span>
          </Link>
        </div>

        {/* Join Kelas */}
        <Link href="/join-class" className="kira-card flex flex-col gap-0.5 p-3.5">
          <span className="font-[family-name:var(--font-display)] text-[13px] font-bold text-ink">
            📎 Join Kelas
          </span>
          <span className="text-[10.5px] text-muted">
            {classes.length > 0
              ? `Tergabung di ${classes.length} kelas · ${classes.map((c) => c.name).join(", ")}`
              : "Masukin kode / scan QR dari gurumu"}
          </span>
        </Link>

        {/* Mode Guru */}
        <Link href="/teacher" className="kira-card flex flex-col gap-0.5 p-3.5">
          <span className="font-[family-name:var(--font-display)] text-[13px] font-bold text-ink">
            👨‍🏫 Mode Guru
          </span>
          <span className="text-[10.5px] text-muted">Buat kelas &amp; monitor progres siswa</span>
        </Link>
      </div>

      {/* Peta Belajar */}
      <h2 className="px-5 pt-5 text-base font-extrabold text-ink">Peta Belajarmu</h2>
      <div className="relative mx-5 mt-2 flex flex-col gap-3 pb-5">
        <div className="absolute bottom-2 left-1/2 top-0 -translate-x-1/2 border-l-[3px] border-dashed border-[#E4D6E6]" />
        {LEVEL_ORDER.map((face, i) => {
          const data = FACES[face];
          const faceStars = stars[face] ?? 0;
          const state = !hydrated
            ? i === 0
              ? "now"
              : "lock"
            : faceStars >= 1
              ? "done"
              : i + 1 === level
                ? "now"
                : "lock";
          const rightSide = i % 2 === 1;
          const inner = (
            <div className={`relative z-10 flex items-center gap-3 ${rightSide ? "flex-row-reverse text-right" : ""}`}>
              <div
                className={`grid h-14 w-14 flex-none -rotate-6 place-items-center rounded-2xl font-[family-name:var(--font-display)] text-lg font-extrabold ${
                  state === "done"
                    ? "border-[3px] border-teal text-teal"
                    : state === "now"
                      ? "text-white shadow-[0_0_0_5px_#F0DDF0,0_8px_18px_rgba(128,0,128,.4)]"
                      : "border-[3px] border-[#E7DFE8] text-[#B9B0BC]"
                }`}
                style={{
                  background: state === "now" ? "#800080" : state === "done" ? data.color : "#F0ECF0",
                }}
              >
                {state === "done" ? (
                  <span style={{ color: face === "front" ? "#008080" : ["back"].includes(face) ? "#4A4A00" : "#fff" }}>✓</span>
                ) : (
                  i + 1
                )}
              </div>
              <div className={`flex flex-col ${rightSide ? "items-end" : "items-start"}`}>
                <span className={`font-[family-name:var(--font-display)] text-[13px] font-bold ${state === "lock" ? "text-[#B9B0BC]" : "text-ink"}`}>
                  {data.label}
                </span>
                {state === "done" && (
                  <span className="text-[11px] text-muted">
                    <Stars count={faceStars} /> · Level {i + 1}
                  </span>
                )}
                {state === "now" && <span className="kira-pill mt-1 bg-ungu text-white">Lanjut →</span>}
                {state === "lock" && (
                  <span className="text-[11px] text-[#B9B0BC]">Selesaikan level {i} dulu 🔒</span>
                )}
              </div>
            </div>
          );
          return state === "lock" ? (
            <div key={face} className={rightSide ? "self-end" : "self-start"}>{inner}</div>
          ) : (
            <Link key={face} href={state === "now" ? "/solve" : `/learn/${face}`} className={rightSide ? "self-end" : "self-start"}>
              {inner}
            </Link>
          );
        })}
      </div>

      <div className="mt-auto" />
      <BottomNav />
    </main>
  );
}
