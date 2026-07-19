"use client";

// Tantangan harian — editor kosong, submit, leaderboard, streak.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getDailyChallenge, todayWIB } from "@/lib/constants";
import { runPython, warmupPyodide } from "@/lib/pyodide";
import { useGameStore, dailyStreak } from "@/store/useGameStore";
import { useUserStore } from "@/store/useUserStore";
import { submitDaily, dailyLeaderboard, type DailyEntry } from "@/lib/db";
import { useHydrated } from "@/lib/useHydrated";
import AppBar from "@/components/ui/AppBar";
import Confetti from "@/components/ui/Confetti";
import Icon from "@/components/ui/Icon";

export default function DailyPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const user = useUserStore((s) => s.user);
  const { dailyDates, recordDaily } = useGameStore();
  const challenge = getDailyChallenge();
  const today = todayWIB();
  const doneToday = hydrated && dailyDates.includes(today);

  const [code, setCode] = useState(challenge.starter);
  const [output, setOutput] = useState<string | null>(null);
  const [runOk, setRunOk] = useState(true);
  const [status, setStatus] = useState<"warming" | "ready" | "running">("warming");
  const [submitted, setSubmitted] = useState(false);
  const [board, setBoard] = useState<DailyEntry[]>([]);
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = Date.now();
    warmupPyodide(() => setStatus("ready"));
  }, []);

  useEffect(() => {
    dailyLeaderboard(today).then(setBoard).catch(() => {});
  }, [today, submitted]);

  const run = async () => {
    if (status !== "ready") return;
    setStatus("running");
    const res = await runPython(code);
    setOutput(res.output);
    setRunOk(res.ok);
    setStatus("ready");
    useGameStore.getState().incPlaygroundRuns();
  };

  const submit = async () => {
    const seconds = Math.floor((Date.now() - openedAt.current) / 1000);
    recordDaily(today);
    setSubmitted(true);
    await submitDaily(today, seconds, code);
  };

  const streak = hydrated ? dailyStreak(dailyDates) : 0;
  const lines = code.split("\n").length;
  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <main className="flex flex-1 flex-col bg-ground pb-8">
      {(submitted || doneToday) && <Confetti count={14} />}
      <AppBar
        title="Tantangan harian"
        right={
          <span className="tag bg-amber-soft text-amber">
            <Icon name="flame" className="h-3.5 w-3.5" />
            {streak}
          </span>
        }
        onBack={() => router.push("/home")}
      />

      <div className="flex flex-col gap-3 px-4">
        {/* Kartu tantangan */}
        <div className="overflow-hidden rounded-2xl bg-[#17171C] p-5 text-white">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#8FE3D9]">
            <Icon name="calendar" className="h-4 w-4" />
            {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <p className="mt-2 text-[17px] font-semibold leading-snug">{challenge.title}</p>
          <p className="mt-2 rounded-lg bg-white/[0.08] px-3 py-2 text-[12px] text-white/65">
            Petunjuk: {challenge.hint}
          </p>
        </div>

        {/* Editor */}
        <div className="overflow-hidden rounded-2xl shadow-[0_8px_24px_rgba(16,16,20,0.18)]">
          <div className="flex items-center gap-2 bg-code-chrome px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
            <span className="flex-1 pl-1.5 font-[family-name:var(--font-mono)] text-[11px] text-[#6E6E7A]">
              tantangan.py
            </span>
          </div>
          <div className="flex bg-code-bg">
            <pre aria-hidden className="select-none py-3.5 pl-3.5 text-right font-[family-name:var(--font-mono)] text-[12.5px] leading-[1.7] text-[#4A4A55]">
              {Array.from({ length: lines }, (_, i) => i + 1).join("\n")}
            </pre>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              rows={Math.max(6, lines + 1)}
              className="w-full resize-none bg-transparent p-3.5 font-[family-name:var(--font-mono)] text-[12.5px] leading-[1.7] text-[#E8E8F0] outline-none"
              aria-label="Editor tantangan harian"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={run} disabled={status !== "ready"} className="btn btn-teal flex-1 gap-1.5 text-[14px]">
            <Icon name="play" className="h-4 w-4" filled />
            {status === "running" ? "Menjalankan…" : status === "warming" ? "Memuat…" : "Jalankan"}
          </button>
          <button
            onClick={submit}
            disabled={output === null || !runOk || submitted || doneToday}
            className="btn btn-primary flex-1 text-[14px]"
          >
            {submitted || doneToday ? "Tersubmit" : "Submit"}
          </button>
        </div>

        {output !== null && (
          <pre className={`overflow-x-auto rounded-2xl p-4 font-[family-name:var(--font-mono)] text-[12px] leading-relaxed ${runOk ? "bg-out-bg text-[#7EE2A8]" : "bg-[#2A1215] text-[#F0A0A8]"}`}>
            {output}
          </pre>
        )}

        {(submitted || doneToday) && (
          <p className="rounded-xl bg-green-soft px-4 py-2.5 text-[13px] font-medium text-green">
            Tantangan hari ini selesai. Kembali besok untuk tantangan baru.
          </p>
        )}

        {/* Leaderboard */}
        <div className="card">
          <p className="px-4 pb-1 pt-3.5 text-[11px] font-semibold uppercase tracking-wide text-teal">
            Leaderboard hari ini
          </p>
          {!user ? (
            <p className="px-4 pb-4 pt-1 text-[13px] text-secondary">
              Masuk dengan email untuk ikut leaderboard.
            </p>
          ) : board.length === 0 ? (
            <p className="px-4 pb-4 pt-1 text-[13px] text-secondary">
              Belum ada yang submit — jadilah yang pertama.
            </p>
          ) : (
            board.map((e, i) => (
              <div key={e.userId} className={`list-row ${e.userId === user.id ? "bg-accent-soft/60" : ""}`}>
                <span className={`w-6 text-[14px] font-bold ${i === 0 ? "text-amber" : "text-secondary"}`}>
                  {i + 1}
                </span>
                <span className={`flex-1 text-[14px] font-medium ${e.userId === user.id ? "text-accent" : "text-label"}`}>
                  {e.name} {e.userId === user.id && "(kamu)"}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[12px] text-secondary">
                  {fmt(e.seconds)}
                </span>
              </div>
            ))
          )}
        </div>

        {hydrated && dailyDates.length < 5 && (
          <p className="text-center text-[12px] text-secondary">
            {5 - dailyDates.length} tantangan lagi menuju badge Daily Grinder
          </p>
        )}
      </div>
    </main>
  );
}
