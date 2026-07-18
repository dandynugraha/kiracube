"use client";

// Battle 1v1 — realtime via Supabase channel (broadcast).
// Race: 3 langkah putaran + quiz 3 soal. Skor = waktu×0.4 + quiz×0.6.
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { FACES, LEVEL_ORDER, MOVE_LABELS } from "@/lib/constants";
import { createBattle, joinBattle, finishBattle, type BattleRow } from "@/lib/db";
import { useUserStore } from "@/store/useUserStore";
import { useGameStore } from "@/store/useGameStore";
import { useHydrated } from "@/lib/useHydrated";
import { BASE_PATH } from "@/lib/assets";
import AppBar from "@/components/ui/AppBar";
import Confetti from "@/components/ui/Confetti";

const RACE_MOVES = ["R", "U'", "F2"];
type Phase = "lobby" | "waiting" | "countdown" | "race" | "done";

interface OppState {
  name: string;
  progress: number;
  score: number | null;
}

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function BattleInner() {
  const router = useRouter();
  const params = useSearchParams();
  const user = useUserStore((s) => s.user);
  const hydrated = useHydrated();
  const { battlesWon, battlesPlayed, battleWinStreak, recordBattle } = useGameStore();

  const [phase, setPhase] = useState<Phase>("lobby");
  const [level, setLevel] = useState(1);
  const [battle, setBattle] = useState<BattleRow | null>(null);
  const [joinCode, setJoinCode] = useState(params.get("code") ?? "");
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(3);
  const [opp, setOpp] = useState<OppState>({ name: "Lawan", progress: 0, score: null });
  // race state
  const [step, setStep] = useState(0); // 0-2 moves, 3-5 quiz
  const [selected, setSelected] = useState<number | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [myScore, setMyScore] = useState<number | null>(null);
  const raceStart = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const isCreatorRef = useRef(false);

  const totalSteps = RACE_MOVES.length + 3;
  const face = LEVEL_ORDER[(battle?.level ?? level) - 1];

  useEffect(() => {
    if (phase !== "race") return;
    const t = setInterval(
      () => setElapsed(Math.floor((Date.now() - raceStart.current) / 1000)),
      500
    );
    return () => clearInterval(t);
  }, [phase]);

  const startCountdown = useCallback(() => {
    setPhase("countdown");
    let c = 3;
    setCountdown(c);
    const t = setInterval(() => {
      c--;
      if (c <= 0) {
        clearInterval(t);
        raceStart.current = Date.now();
        setPhase("race");
      } else setCountdown(c);
    }, 1000);
  }, []);

  const openChannel = useCallback(
    (code: string, myName: string) => {
      const sb = getSupabase();
      const ch = sb.channel(`battle-${code}`, { config: { broadcast: { self: false } } });
      ch.on("broadcast", { event: "join" }, ({ payload }) => {
        setOpp((o) => ({ ...o, name: payload.name }));
        // creator menyambut & memulai
        if (isCreatorRef.current) {
          ch.send({ type: "broadcast", event: "start", payload: { name: myName } });
          startCountdown();
        }
      });
      ch.on("broadcast", { event: "start" }, ({ payload }) => {
        if (payload?.name) setOpp((o) => ({ ...o, name: payload.name }));
        startCountdown();
      });
      ch.on("broadcast", { event: "progress" }, ({ payload }) => {
        setOpp((o) => ({ ...o, progress: payload.progress }));
      });
      ch.on("broadcast", { event: "finish" }, ({ payload }) => {
        setOpp((o) => ({ ...o, progress: 100, score: payload.score }));
      });
      ch.subscribe();
      channelRef.current = ch;
      return ch;
    },
    [startCountdown]
  );

  useEffect(() => {
    return () => {
      channelRef.current?.unsubscribe();
    };
  }, []);

  const doCreate = async () => {
    if (!user) return;
    setError(null);
    try {
      const b = await createBattle(user.id, user.name, level);
      isCreatorRef.current = true;
      setBattle(b);
      openChannel(b.code, user.name);
      setPhase("waiting");
    } catch {
      setError("Gagal membuat battle. Cek koneksi & setup Supabase.");
    }
  };

  const doJoin = async (code: string) => {
    if (!user || code.length !== 4) return;
    setError(null);
    try {
      const b = await joinBattle(code, user.id, user.name);
      if (!b) {
        setError(`Battle ${code} tidak ditemukan / sudah penuh.`);
        return;
      }
      isCreatorRef.current = b.creatorId === user.id;
      setBattle(b);
      const ch = openChannel(b.code, user.name);
      if (!isCreatorRef.current) {
        setOpp((o) => ({ ...o, name: b.creatorName }));
        // beri jeda subscribe lalu umumkan kedatangan
        setTimeout(() => {
          ch.send({ type: "broadcast", event: "join", payload: { name: user.name } });
        }, 800);
        setPhase("waiting");
      }
    } catch {
      setError("Gagal join battle.");
    }
  };

  const broadcastProgress = (s: number) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "progress",
      payload: { progress: Math.round((s / totalSteps) * 100) },
    });
  };

  const finishRace = async (correct: number) => {
    // eslint-disable-next-line react-hooks/purity -- hanya dipanggil dari event/timeout, bukan render
    const seconds = Math.floor((Date.now() - raceStart.current) / 1000);
    // skor: kecepatan (max 100, -1/detik) × 0.4 + quiz (0-100) × 0.6
    const score = Math.round(Math.max(0, 100 - seconds) * 0.4 + (correct / 3) * 100 * 0.6);
    setMyScore(score);
    channelRef.current?.send({ type: "broadcast", event: "finish", payload: { score } });
    if (battle) {
      try {
        await finishBattle(battle.id, isCreatorRef.current, score);
      } catch {
        /* offline */
      }
    }
    setPhase("done");
  };

  const answerQuiz = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    const q = FACES[face].quizzes[step - RACE_MOVES.length];
    const ok = i === q.correct;
    const newCorrect = quizCorrect + (ok ? 1 : 0);
    if (ok) setQuizCorrect(newCorrect);
    setTimeout(() => {
      setSelected(null);
      const next = step + 1;
      setStep(next);
      broadcastProgress(next);
      if (next >= totalSteps) finishRace(newCorrect);
    }, 700);
  };

  // hasil battle tercatat sekali
  const recordedRef = useRef(false);
  useEffect(() => {
    if (phase === "done" && myScore !== null && opp.score !== null && !recordedRef.current) {
      recordedRef.current = true;
      recordBattle(myScore >= opp.score);
    }
  }, [phase, myScore, opp.score, recordBattle]);

  // ---------- RENDER ----------

  if (hydrated && !user) {
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar title="⚔️ Battle Mode" onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <p className="text-5xl">🔐</p>
          <p className="text-sm font-semibold text-muted">
            Battle butuh login — biar lawan tahu siapa yang mereka hadapi 😎
          </p>
          <Link href="/login" className="kira-btn kira-btn-ungu">
            Login dengan Google →
          </Link>
        </div>
      </main>
    );
  }

  if (phase === "lobby") {
    return (
      <main className="flex flex-1 flex-col bg-ground pb-6">
        <AppBar title="⚔️ Battle Mode" onBack={() => router.push("/home")} />
        <div className="flex flex-col gap-2.5 px-4">
          <div
            className="flex flex-col items-center gap-1 rounded-3xl p-4 text-center text-white"
            style={{ background: "linear-gradient(140deg, #B90000, #800080)" }}
          >
            <span className="text-3xl">⚔️</span>
            <span className="font-[family-name:var(--font-display)] text-sm font-bold">
              Siapa paling cepat solve + quiz?
            </span>
            <span className="text-[10.5px] text-white/75">
              Skor = kecepatan × 0.4 + quiz × 0.6
            </span>
          </div>

          <div className="kira-card flex flex-col gap-2 p-4">
            <span className="font-[family-name:var(--font-display)] text-xs font-bold text-ink">
              Pilih level battle:
            </span>
            <div className="flex gap-1.5">
              {LEVEL_ORDER.map((f, i) => (
                <button
                  key={f}
                  onClick={() => setLevel(i + 1)}
                  aria-label={`Level ${i + 1}`}
                  className={`grid h-11 flex-1 place-items-center rounded-xl font-[family-name:var(--font-display)] text-sm font-extrabold ${
                    level === i + 1 ? "ring-[3px] ring-ungu" : ""
                  }`}
                  style={{
                    background: FACES[f].color,
                    color: ["front", "back"].includes(f) ? "#4A4A00" : "#fff",
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <button onClick={doCreate} className="kira-btn kira-btn-ungu w-full">
              🎯 Buat Battle — {FACES[LEVEL_ORDER[level - 1]].label}
            </button>
          </div>

          <div className="kira-card flex flex-col gap-2 p-4">
            <span className="font-[family-name:var(--font-display)] text-xs font-bold text-ink">
              🔗 Join battle teman:
            </span>
            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                placeholder="kode 4 digit"
                className="flex-1 rounded-xl border-[1.5px] border-line bg-surface px-3.5 py-2.5 text-center font-[family-name:var(--font-display)] text-lg font-extrabold tracking-[0.3em] outline-none focus:border-ungu"
              />
              <button
                onClick={() => doJoin(joinCode)}
                disabled={joinCode.length !== 4}
                className="kira-btn kira-btn-teal px-5 text-sm"
              >
                Join
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-[#FCE9EA] px-4 py-2.5 text-xs font-bold text-[#B03540]">
              {error}
            </p>
          )}

          <div className="kira-card flex flex-col gap-1.5 p-4">
            <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-teal-deep">
              📊 STATISTIK BATTLE-MU
            </span>
            <p className="text-xs font-semibold text-ink">
              🏆 {hydrated ? battlesWon : 0} menang dari {hydrated ? battlesPlayed : 0} battle
            </p>
            {hydrated && battleWinStreak >= 2 && (
              <p className="text-xs font-bold text-[#A86E00]">
                🔥 {battleWinStreak} menang berturut-turut!
              </p>
            )}
          </div>
        </div>
      </main>
    );
  }

  if (phase === "waiting") {
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar title="⚔️ Menunggu Lawan" onBack={() => setPhase("lobby")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <p className="animate-pop text-5xl">⏳</p>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold text-ink">
            Kode battle:{" "}
            <span className="tracking-[0.3em] text-ungu">{battle?.code}</span>
          </p>
          <p className="text-xs text-muted">
            Level {battle?.level} — {FACES[LEVEL_ORDER[(battle?.level ?? 1) - 1]].label}.
            Bagikan kode/link ke lawanmu!
          </p>
          <button
            onClick={() => {
              navigator.clipboard.writeText(
                `⚔️ Aku menantangmu battle KIRA! Join: ${window.location.origin}${BASE_PATH}/battle/?code=${battle?.code}`
              );
              useUserStore.getState().notify("📋 Link battle tersalin — kirim ke temanmu!");
            }}
            className="kira-btn kira-btn-ungu"
          >
            📋 Copy link tantangan
          </button>
          <p className="text-[11px] text-muted">Menunggu lawan join…</p>
        </div>
      </main>
    );
  }

  if (phase === "countdown") {
    return (
      <main
        className="flex flex-1 flex-col items-center justify-center gap-3 text-white"
        style={{ background: "linear-gradient(165deg, #B90000, #800080)" }}
      >
        <p className="text-sm font-bold">⚔️ vs {opp.name}</p>
        <p className="animate-pop font-[family-name:var(--font-display)] text-8xl font-extrabold" key={countdown}>
          {countdown}
        </p>
        <p className="text-xs text-white/70">Bersiap…</p>
      </main>
    );
  }

  if (phase === "race") {
    const isQuizPhase = step >= RACE_MOVES.length;
    const q = isQuizPhase ? FACES[face].quizzes[step - RACE_MOVES.length] : null;
    const myPct = Math.round((step / totalSteps) * 100);
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar
          title={`⚔️ vs ${opp.name}`}
          pill={`⏱ ${fmt(elapsed)}`}
          pillClass="bg-[#FCE9EA] text-[#B03540]"
          onBack={() => router.push("/home")}
        />
        <div className="flex flex-col gap-1.5 px-4">
          {[
            { label: `Kamu`, pct: myPct, color: "#800080" },
            { label: opp.name, pct: opp.progress, color: "#B90000" },
          ].map((p) => (
            <div key={p.label} className="flex items-center gap-2">
              <span className="w-16 truncate text-[10px] font-bold text-muted">{p.label}</span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EFE8F0]">
                <span
                  className="block h-full rounded-full transition-all duration-500"
                  style={{ width: `${p.pct}%`, background: p.color }}
                />
              </span>
              <span className="w-8 text-right text-[10px] font-bold text-muted">{p.pct}%</span>
            </div>
          ))}
        </div>

        {!isQuizPhase ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-[11px] font-bold tracking-wide text-teal">
              PUTARAN {step + 1}/{RACE_MOVES.length}
            </p>
            <span className="grid h-20 w-20 place-items-center rounded-3xl bg-ungu-soft font-[family-name:var(--font-display)] text-4xl font-extrabold text-ungu">
              {RACE_MOVES[step]}
            </span>
            <p className="font-[family-name:var(--font-display)] text-base font-bold text-ink">
              {MOVE_LABELS[RACE_MOVES[step]]}
            </p>
            <button
              onClick={() => {
                const next = step + 1;
                setStep(next);
                broadcastProgress(next);
              }}
              className="kira-btn kira-btn-teal w-full"
            >
              Sudah kuputar ✓
            </button>
          </div>
        ) : (
          q && (
            <>
              <div className="kira-card mx-4 mt-4 p-4">
                <span className="font-[family-name:var(--font-display)] text-[10px] font-bold tracking-[0.13em] text-ungu">
                  QUIZ {step - RACE_MOVES.length + 1}/3
                </span>
                <p className="mt-1 font-[family-name:var(--font-display)] text-[15px] font-bold text-ink">
                  {q.question}
                </p>
              </div>
              <div className="mt-3 flex flex-col gap-2 px-4">
                {q.options.map((opt, i) => {
                  const showCorrect = selected !== null && i === q.correct;
                  const showWrong = selected === i && i !== q.correct;
                  return (
                    <button
                      key={i}
                      onClick={() => answerQuiz(i)}
                      disabled={selected !== null}
                      className={`flex items-center gap-2.5 rounded-2xl border-[1.5px] px-3.5 py-3 text-left font-[family-name:var(--font-mono)] text-[12.5px] ${
                        showCorrect
                          ? "border-success bg-success-soft"
                          : showWrong
                            ? "border-danger bg-[#FCE9EA]"
                            : "border-line bg-surface"
                      }`}
                    >
                      <span className="grid h-6 w-6 flex-none place-items-center rounded-lg bg-[#F3EDF4] font-[family-name:var(--font-display)] text-xs font-bold text-muted">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="flex-1 text-ink">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )
        )}
      </main>
    );
  }

  // done
  const iWon = myScore !== null && opp.score !== null && myScore >= opp.score;
  const waitingOpp = opp.score === null;
  return (
    <main className="flex flex-1 flex-col bg-ground">
      {!waitingOpp && iWon && <Confetti />}
      <AppBar title="⚔️ Hasil Battle" onBack={() => router.push("/home")} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-7 text-center">
        <p className="animate-pop text-6xl">{waitingOpp ? "⏳" : iWon ? "🏆" : "😤"}</p>
        <h2 className="text-2xl font-extrabold text-ink">
          {waitingOpp ? "Menunggu lawan selesai…" : iWon ? "Kamu menang!" : `${opp.name} menang!`}
        </h2>
        <div className="flex w-full flex-col gap-2">
          <div className="kira-card flex items-center gap-2 border-ungu p-3.5">
            <span className="flex-1 text-left text-sm font-bold text-ink">Kamu</span>
            <span className="font-[family-name:var(--font-display)] text-xl font-extrabold text-ungu">
              {myScore ?? "…"}
            </span>
          </div>
          <div className="kira-card flex items-center gap-2 p-3.5">
            <span className="flex-1 text-left text-sm font-bold text-ink">{opp.name}</span>
            <span className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[#B90000]">
              {opp.score ?? "…"}
            </span>
          </div>
        </div>
      </div>
      <div className="flex gap-2 px-5 pb-8">
        <button
          onClick={() => {
            channelRef.current?.unsubscribe();
            channelRef.current = null;
            recordedRef.current = false;
            setBattle(null);
            setStep(0);
            setQuizCorrect(0);
            setMyScore(null);
            setOpp({ name: "Lawan", progress: 0, score: null });
            setPhase("lobby");
          }}
          className="kira-btn kira-btn-ghost flex-1"
        >
          🔄 Rematch
        </button>
        <Link href="/home" className="kira-btn kira-btn-ungu flex-1">
          🏠 Home
        </Link>
      </div>
    </main>
  );
}

export default function BattlePage() {
  return (
    <Suspense>
      <BattleInner />
    </Suspense>
  );
}
