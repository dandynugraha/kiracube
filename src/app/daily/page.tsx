"use client";

// Daily Challenge — tantangan baru tiap hari (00:00 WIB), editor kosong,
// leaderboard harian (login) + streak counter.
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
    <main className="flex flex-1 flex-col bg-ground pb-6">
      {(submitted || doneToday) && <Confetti count={16} />}
      <AppBar title="📅 Daily Challenge" onBack={() => router.push("/home")} />

      <div className="flex flex-col gap-2.5 px-4">
        <div
          className="flex flex-col gap-1.5 rounded-3xl p-4 text-white"
          style={{ background: "linear-gradient(140deg, #008080, #274482)" }}
        >
          <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-[#7FDBDB]">
            💪 TANTANGAN HARI INI
          </span>
          <p className="text-sm font-bold">{challenge.title}</p>
          <span className="rounded-lg bg-white/12 px-2.5 py-1.5 text-[11px] font-semibold text-[#D9F2F2]" style={{ background: "rgba(255,255,255,.12)" }}>
            💡 Hint: {challenge.hint}
          </span>
        </div>

        {/* Editor */}
        <div className="flex overflow-hidden rounded-2xl bg-code-bg">
          <pre aria-hidden className="select-none py-3 pl-3 text-right font-[family-name:var(--font-mono)] text-[12px] leading-[1.65] text-[#4E4960]">
            {Array.from({ length: lines }, (_, i) => i + 1).join("\n")}
          </pre>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            rows={Math.max(6, lines + 1)}
            className="w-full resize-none bg-transparent p-3 font-[family-name:var(--font-mono)] text-[12px] leading-[1.65] text-[#E8E6F0] outline-none"
            aria-label="Editor tantangan harian"
          />
        </div>

        <div className="flex gap-2">
          <button onClick={run} disabled={status !== "ready"} className="kira-btn kira-btn-teal flex-1 py-2.5 text-[13px]">
            {status === "running" ? "⚙️ Jalan…" : status === "warming" ? "⏳ Memuat…" : "▶ Jalankan"}
          </button>
          <button
            onClick={submit}
            disabled={output === null || !runOk || submitted || doneToday}
            className="kira-btn kira-btn-ungu flex-1 py-2.5 text-[13px]"
          >
            {submitted || doneToday ? "✓ Tersubmit" : "Submit ✓"}
          </button>
        </div>

        {output !== null && (
          <pre className={`overflow-x-auto rounded-xl p-3 font-[family-name:var(--font-mono)] text-[11.5px] leading-relaxed ${runOk ? "bg-out-bg text-[#7EE2A8]" : "bg-[#2A1215] text-[#F0A0A8]"}`}>
            {output}
          </pre>
        )}

        {(submitted || doneToday) && (
          <div className="rounded-xl bg-success-soft px-3.5 py-2.5 text-xs font-bold text-[#135F38]">
            🎉 Tantangan hari ini selesai! Kembali lagi besok untuk tantangan baru.
          </div>
        )}

        {/* Leaderboard harian */}
        <div className="kira-card flex flex-col gap-2 p-4">
          <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-teal-deep">
            📊 LEADERBOARD HARI INI
          </span>
          {!user ? (
            <p className="text-xs text-muted">Login untuk masuk leaderboard 🔐</p>
          ) : board.length === 0 ? (
            <p className="text-xs text-muted">Belum ada yang submit — jadilah yang pertama! 🥇</p>
          ) : (
            board.map((e, i) => (
              <div
                key={e.userId}
                className={`flex items-center gap-2 rounded-lg px-2 py-1 ${e.userId === user.id ? "bg-ungu-soft" : ""}`}
              >
                <span className="w-5 font-[family-name:var(--font-display)] text-sm font-extrabold" style={{ color: i === 0 ? "#D98E04" : "#7A7284" }}>
                  {i + 1}.
                </span>
                <span className={`flex-1 text-xs font-bold ${e.userId === user.id ? "text-ungu" : "text-ink"}`}>
                  {e.name} {e.userId === user.id && "(kamu)"}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[11px] text-ink">{fmt(e.seconds)}</span>
              </div>
            ))
          )}
        </div>

        <div className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-[11px] font-bold text-[#8A5C00]">
          🔥 Streak daily: {streak} hari!{" "}
          {hydrated && dailyDates.length < 5 && `${5 - dailyDates.length} tantangan lagi → badge Daily Grinder 📅`}
        </div>
      </div>
    </main>
  );
}
