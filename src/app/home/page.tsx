"use client";

// Beranda — large title, kartu Lanjut Belajar, daily challenge, grup fitur,
// peta 6 level. Gaya iOS: grouped list, hairline, satu aksen.
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { FACES, LEVEL_ORDER, getDailyChallenge, todayWIB } from "@/lib/constants";
import { useGameStore, unlockedLevel, totalStars, allDone, dailyStreak } from "@/store/useGameStore";
import { useUserStore } from "@/store/useUserStore";
import { useHydrated } from "@/lib/useHydrated";
import BottomNav from "@/components/ui/BottomNav";
import Stars from "@/components/ui/Stars";
import Icon from "@/components/ui/Icon";

function ClassTimerBanner() {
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
    <div className="mx-4 flex items-center gap-2.5 rounded-xl bg-red-soft px-4 py-2.5">
      <Icon name="timer" className="h-4.5 w-4.5 flex-none text-red" />
      <p className="text-[13px] font-semibold text-red">
        {mm}:{ss} tersisa — {active.name}
      </p>
    </div>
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
  const neverStarted = hydrated && solvedFaces.length === 0 && total === 0;
  const unread = notifs.filter((n) => !n.read).length;
  const daily = getDailyChallenge();
  const dailyDone = hydrated && dailyDates.includes(todayWIB());
  const displayName = (user?.name || name || "").split(" ")[0];
  const assigned = classes.find((c) => c.assignedLevel);

  return (
    <main className="flex flex-1 flex-col bg-ground">
      {/* Header large-title */}
      <header className="flex items-end justify-between px-5 pb-1 pt-7">
        <div>
          <p className="text-[13px] font-medium text-secondary">
            {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="text-[30px] font-bold tracking-tight text-label">
            {displayName ? `Halo, ${displayName}` : "Halo"}
          </h1>
        </div>
        <div className="flex items-center gap-2 pb-1">
          <button
            onClick={() => {
              setShowNotifs(!showNotifs);
              markAllRead();
            }}
            aria-label="Notifikasi"
            className="card relative grid h-10 w-10 place-items-center rounded-full text-secondary"
          >
            <Icon name="bell" className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red px-1 text-[9px] font-bold text-white">
                {unread}
              </span>
            )}
          </button>
          {user?.avatarUrl ? (
            <Link href="/profile">
              <Image src={user.avatarUrl} alt="Profil" width={40} height={40} unoptimized className="rounded-full" />
            </Link>
          ) : (
            <Link
              href="/profile"
              className="grid h-10 w-10 place-items-center rounded-full bg-accent text-[15px] font-bold text-white"
            >
              {(displayName || "K").charAt(0).toUpperCase()}
            </Link>
          )}
        </div>
      </header>

      {/* Ringkasan */}
      <div className="flex items-center gap-3 px-5 pb-3">
        <span className="flex items-center gap-1 text-[13px] font-semibold text-secondary">
          <Icon name="star" filled className="h-4 w-4 text-amber" /> {total}/18
        </span>
        <span className="flex items-center gap-1 text-[13px] font-semibold text-secondary">
          <Icon name="flame" className="h-4 w-4 text-red" /> {hydrated ? streak : 0} hari
        </span>
        <span className="flex items-center gap-1 text-[13px] font-semibold text-secondary">
          <Icon name="medal" className="h-4 w-4 text-teal" /> {hydrated ? badges.length : 0}/10
        </span>
      </div>

      {showNotifs && (
        <div className="card mx-4 mb-2 max-h-52 overflow-y-auto">
          {notifs.length === 0 ? (
            <p className="p-4 text-center text-[13px] text-secondary">Belum ada notifikasi.</p>
          ) : (
            notifs.map((n) => (
              <Link key={n.id} href={n.href ?? "#"} className="list-row text-[13px] font-medium text-label">
                {n.text}
              </Link>
            ))
          )}
        </div>
      )}

      <div className="flex flex-col gap-3 pb-3">
        {hydrated && !user && (
          <Link href="/login" className="mx-4 flex items-center gap-2.5 rounded-xl bg-accent-soft px-4 py-3">
            <Icon name="lock" className="h-4.5 w-4.5 flex-none text-accent" />
            <span className="flex-1 text-[13px] font-semibold text-accent">
              Masuk untuk kelas, battle, leaderboard &amp; sertifikat
            </span>
            <Icon name="chevronRight" className="h-4 w-4 text-accent" />
          </Link>
        )}

        {assigned && (
          <Link href="/solve" className="mx-4 flex items-center gap-2.5 rounded-xl bg-teal-soft px-4 py-3">
            <Icon name="bell" className="h-4.5 w-4.5 flex-none text-teal" />
            <span className="flex-1 text-[13px] font-semibold text-teal">
              {assigned.teacherName}: kerjakan Level {assigned.assignedLevel} —{" "}
              {FACES[LEVEL_ORDER[assigned.assignedLevel! - 1]].label}
            </span>
            <Icon name="chevronRight" className="h-4 w-4 text-teal" />
          </Link>
        )}
        <ClassTimerBanner />

        {/* Kartu utama */}
        <Link
          href={neverStarted ? "/scan" : done ? "/final" : "/solve"}
          className="mx-4 block overflow-hidden rounded-2xl bg-[#17171C] p-5 text-white shadow-[0_10px_30px_rgba(16,16,20,0.25)]"
        >
          <p className="text-[12px] font-semibold uppercase tracking-wide text-white/45">
            {neverStarted ? "Mulai di sini" : done ? "Tantangan akhir" : "Lanjut belajar"}
          </p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <div>
              <p className="text-[20px] font-bold tracking-tight">
                {neverStarted
                  ? "Scan Rubik pertamamu"
                  : done
                    ? "Final Challenge"
                    : `Level ${level} — ${FACES[targetFace].label}`}
              </p>
              <p className="mt-0.5 text-[13px] text-white/55">
                {neverStarted
                  ? "Kenali cube-mu, mulai petualangan kode"
                  : done
                    ? "Full solve dan quiz marathon menantimu"
                    : `Solve sisi ${targetFace}, lalu pelajari konsepnya`}
              </p>
            </div>
            <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-white text-[#17171C]">
              <Icon name={neverStarted ? "camera" : "play"} className="h-5 w-5" strokeWidth={2} />
            </span>
          </div>
          <div className="mt-4 h-[5px] w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#8FE3D9] transition-all"
              style={{ width: `${Math.round((total / 18) * 100)}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] font-medium text-white/45">
            {total} dari 18 bintang terkumpul
          </p>
        </Link>

        {/* Daily challenge */}
        <Link href="/daily" className="card mx-4 flex items-center gap-3 p-4">
          <span className={`grid h-11 w-11 flex-none place-items-center rounded-xl ${dailyDone ? "bg-green-soft text-green" : "bg-teal-soft text-teal"}`}>
            <Icon name={dailyDone ? "check" : "calendar"} className="h-5.5 w-5.5" strokeWidth={2} />
          </span>
          <span className="flex-1">
            <span className="block text-[15px] font-semibold text-label">
              Tantangan harian {dailyDone && "— selesai"}
            </span>
            <span className="mt-0.5 block text-[13px] leading-snug text-secondary">
              {daily.title}
            </span>
          </span>
          <span className="tag bg-amber-soft text-amber">
            <Icon name="flame" className="h-3.5 w-3.5" />
            {hydrated ? dailyStreak(dailyDates) : 0}
          </span>
          <Icon name="chevronRight" className="h-4 w-4 flex-none text-tertiary" />
        </Link>

        {/* Grup fitur */}
        <div className="card mx-4">
          {(
            [
              { href: "/battle", icon: "bolt", tint: "text-red bg-red-soft", title: "Battle", sub: "Tantang temanmu 1 lawan 1" },
              { href: "/achievements", icon: "medal", tint: "text-amber bg-amber-soft", title: "Pencapaian", sub: `${hydrated ? badges.length : 0} dari 10 badge terbuka` },
              { href: "/join-class", icon: "users", tint: "text-teal bg-teal-soft", title: "Gabung kelas", sub: classes.length > 0 ? classes.map((c) => c.name).join(", ") : "Masukkan kode dari gurumu" },
              { href: "/teacher", icon: "book", tint: "text-accent bg-accent-soft", title: "Mode guru", sub: "Buat kelas dan pantau progres siswa" },
            ] as const
          ).map((r) => (
            <Link key={r.href} href={r.href} className="list-row">
              <span className={`grid h-9 w-9 flex-none place-items-center rounded-lg ${r.tint}`}>
                <Icon name={r.icon} className="h-5 w-5" />
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-medium text-label">{r.title}</span>
                <span className="block truncate text-[12px] text-secondary">{r.sub}</span>
              </span>
              <Icon name="chevronRight" className="h-4 w-4 flex-none text-tertiary" />
            </Link>
          ))}
        </div>

        {/* Peta level */}
        <p className="section-label pt-2">Peta belajar</p>
        <div className="card mx-4">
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
            const inner = (
              <>
                <span
                  className={`grid h-10 w-10 flex-none place-items-center rounded-xl text-[15px] font-bold ${
                    state === "done"
                      ? "bg-green-soft text-green"
                      : state === "now"
                        ? "bg-accent text-white"
                        : "bg-fillgray text-tertiary"
                  }`}
                >
                  {state === "done" ? <Icon name="check" className="h-5 w-5" strokeWidth={2.4} /> : i + 1}
                </span>
                <span className="flex-1">
                  <span className={`block text-[15px] font-medium ${state === "lock" ? "text-tertiary" : "text-label"}`}>
                    {data.label}
                  </span>
                  <span className="flex items-center gap-1.5 text-[12px] text-secondary">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: data.color, outline: "1px solid rgba(0,0,0,.12)" }}
                    />
                    sisi {face} · level {i + 1}
                  </span>
                </span>
                {state === "done" && <Stars count={faceStars} />}
                {state === "now" && (
                  <span className="tag bg-accent-soft text-accent">Lanjut</span>
                )}
                {state === "lock" && <Icon name="lock" className="h-4 w-4 text-tertiary" />}
              </>
            );
            return state === "lock" ? (
              <div key={face} className="list-row opacity-70">{inner}</div>
            ) : (
              <Link key={face} href={state === "now" ? "/solve" : `/learn/${face}`} className="list-row">
                {inner}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-auto" />
      <BottomNav />
    </main>
  );
}
