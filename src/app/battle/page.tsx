"use client";

// Battle 1v1 realtime (Supabase broadcast). Race: 3 putaran + quiz 3 soal.
// Skor = kecepatan × 0.4 + quiz × 0.6.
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
import Icon from "@/components/ui/Icon";

const RACE_MOVES = ["R", "U'", "F2"];
type Phase = "lobby" | "waiting" | "countdown" | "race" | "done";

interface OppState {
  name: string;
  progress: number;
  score: number | null;
}

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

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
  const [step, setStep] = useState(0);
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
      setError("Gagal membuat battle. Periksa koneksi dan setup Supabase.");
    }
  };

  const doJoin = async (code: string) => {
    if (!user || code.length !== 4) return;
    setError(null);
    try {
      const b = await joinBattle(code, user.id, user.name);
      if (!b) {
        setError(`Battle ${code} tidak ditemukan atau sudah penuh.`);
        return;
      }
      isCreatorRef.current = b.creatorId === user.id;
      setBattle(b);
      const ch = openChannel(b.code, user.name);
      if (!isCreatorRef.current) {
        setOpp((o) => ({ ...o, name: b.creatorName }));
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
    // eslint-disable-next-line react-hooks/purity -- hanya dipanggil dari event/timeout
    const seconds = Math.floor((Date.now() - raceStart.current) / 1000);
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
        <AppBar title="Battle" onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-fillgray text-tertiary">
            <Icon name="lock" className="h-8 w-8" />
          </span>
          <p className="text-[14px] leading-relaxed text-secondary">
            Battle butuh akun — supaya lawan tahu siapa yang mereka hadapi.
          </p>
          <Link href="/login" className="btn btn-primary">
            Masuk dengan email
          </Link>
        </div>
      </main>
    );
  }

  if (phase === "lobby") {
    return (
      <main className="flex flex-1 flex-col bg-ground pb-8">
        <AppBar title="Battle" onBack={() => router.push("/home")} />
        <div className="flex flex-col gap-3 px-4">
          <div className="overflow-hidden rounded-2xl bg-[#17171C] p-5 text-white">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#F0A0A8]">
              <Icon name="bolt" className="h-4 w-4" />
              Satu lawan satu
            </p>
            <p className="mt-1.5 text-[18px] font-bold tracking-tight">
              Siapa paling cepat solve dan quiz?
            </p>
            <p className="mt-1 text-[12.5px] text-white/50">
              Skor akhir = kecepatan × 0.4 + quiz × 0.6
            </p>
          </div>

          <div className="card p-4">
            <p className="text-[14px] font-semibold text-label">Pilih level battle</p>
            <div className="mt-2.5 flex gap-1.5">
              {LEVEL_ORDER.map((f, i) => (
                <button
                  key={f}
                  onClick={() => setLevel(i + 1)}
                  aria-label={`Level ${i + 1} — ${FACES[f].label}`}
                  className={`relative grid h-11 flex-1 place-items-center rounded-xl text-[15px] font-bold transition-all ${
                    level === i + 1 ? "bg-accent text-white" : "bg-fillgray text-secondary"
                  }`}
                >
                  {i + 1}
                  <span
                    className="absolute bottom-1 h-1 w-4 rounded-full"
                    style={{ background: FACES[f].color }}
                  />
                </button>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-secondary">
              {FACES[LEVEL_ORDER[level - 1]].label} · sisi {LEVEL_ORDER[level - 1]}
            </p>
            <button onClick={doCreate} className="btn btn-primary mt-3 w-full">
              Buat battle
            </button>
          </div>

          <div className="card p-4">
            <p className="text-[14px] font-semibold text-label">Join battle teman</p>
            <div className="mt-2.5 flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                placeholder="0000"
                aria-label="Kode battle"
                className="flex-1 rounded-xl border border-black/8 bg-ground px-3.5 py-3 text-center font-[family-name:var(--font-mono)] text-[20px] font-medium tracking-[0.3em] outline-none placeholder:text-[#D8D8DC] focus:border-accent"
              />
              <button
                onClick={() => doJoin(joinCode)}
                disabled={joinCode.length !== 4}
                className="btn btn-teal px-6"
              >
                Join
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-soft px-4 py-3 text-[13px] font-medium text-red">
              {error}
            </p>
          )}

          <div className="card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-teal">
              Statistik battle-mu
            </p>
            <p className="mt-1.5 text-[14px] text-label">
              {hydrated ? battlesWon : 0} menang dari {hydrated ? battlesPlayed : 0} battle
            </p>
            {hydrated && battleWinStreak >= 2 && (
              <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-amber">
                <Icon name="flame" className="h-4 w-4" />
                {battleWinStreak} menang berturut-turut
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
        <AppBar title="Menunggu lawan" onBack={() => setPhase("lobby")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
          <span className="animate-pulse-soft grid h-16 w-16 place-items-center rounded-full bg-accent-soft text-accent">
            <Icon name="bolt" className="h-8 w-8" />
          </span>
          <div>
            <p className="text-[13px] text-secondary">Kode battle</p>
            <p className="font-[family-name:var(--font-mono)] text-[40px] font-semibold tracking-[0.3em] text-label">
              {battle?.code}
            </p>
          </div>
          <p className="text-[13px] text-secondary">
            Level {battle?.level} — {FACES[LEVEL_ORDER[(battle?.level ?? 1) - 1]].label}
          </p>
          <button
            onClick={() => {
              navigator.clipboard.writeText(
                `Aku menantangmu battle KIRA. Join: ${window.location.origin}${BASE_PATH}/battle/?code=${battle?.code}`
              );
              useUserStore.getState().notify("Link battle tersalin — kirim ke temanmu.");
            }}
            className="btn btn-primary gap-2"
          >
            <Icon name="share" className="h-4.5 w-4.5" />
            Salin link tantangan
          </button>
          <p className="text-[12px] text-tertiary">Menunggu lawan join…</p>
        </div>
      </main>
    );
  }

  if (phase === "countdown") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-[#101014] text-white">
        <p className="text-[14px] font-medium text-white/60">melawan {opp.name}</p>
        <p key={countdown} className="animate-rise text-[96px] font-bold tabular-nums tracking-tight">
          {countdown}
        </p>
        <p className="text-[13px] text-white/40">bersiap…</p>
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
          title={`vs ${opp.name}`}
          right={
            <span className="tag bg-red-soft font-[family-name:var(--font-mono)] text-red">
              {fmt(elapsed)}
            </span>
          }
          onBack={() => router.push("/home")}
        />
        <div className="flex flex-col gap-2 px-5">
          {[
            { label: "Kamu", pct: myPct, color: "var(--color-accent)" },
            { label: opp.name, pct: opp.progress, color: "var(--color-red)" },
          ].map((p) => (
            <div key={p.label} className="flex items-center gap-2.5">
              <span className="w-16 truncate text-[11px] font-semibold text-secondary">
                {p.label}
              </span>
              <span className="h-[6px] flex-1 overflow-hidden rounded-full bg-[#E3E3E8]">
                <span
                  className="block h-full rounded-full transition-all duration-500"
                  style={{ width: `${p.pct}%`, background: p.color }}
                />
              </span>
              <span className="w-9 text-right text-[11px] font-semibold tabular-nums text-secondary">
                {p.pct}%
              </span>
            </div>
          ))}
        </div>

        {!isQuizPhase ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-teal">
              Putaran {step + 1} dari {RACE_MOVES.length}
            </p>
            <span className="grid h-24 w-24 place-items-center rounded-[24px] bg-accent-soft font-[family-name:var(--font-mono)] text-[36px] font-bold text-accent">
              {RACE_MOVES[step]}
            </span>
            <p className="text-[16px] font-semibold text-label">{MOVE_LABELS[RACE_MOVES[step]]}</p>
            <button
              onClick={() => {
                const next = step + 1;
                setStep(next);
                broadcastProgress(next);
              }}
              className="btn btn-teal w-full"
            >
              Sudah kuputar
            </button>
          </div>
        ) : (
          q && (
            <>
              <div className="card mx-4 mt-4 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                  Quiz {step - RACE_MOVES.length + 1} dari 3
                </p>
                <p className="mt-1.5 text-[16px] font-semibold leading-snug text-label">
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
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left ${
                        showCorrect
                          ? "border-green bg-green-soft"
                          : showWrong
                            ? "border-red bg-red-soft"
                            : "border-black/8 bg-surface"
                      }`}
                    >
                      <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-fillgray text-[13px] font-bold text-secondary">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="flex-1 font-[family-name:var(--font-mono)] text-[13px] text-label">
                        {opt}
                      </span>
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

  // hasil
  const iWon = myScore !== null && opp.score !== null && myScore >= opp.score;
  const waitingOpp = opp.score === null;
  return (
    <main className="flex flex-1 flex-col bg-ground">
      {!waitingOpp && iWon && <Confetti />}
      <AppBar title="Hasil battle" onBack={() => router.push("/home")} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-7 text-center">
        <span
          className={`grid h-18 w-18 place-items-center rounded-full p-4 ${
            waitingOpp
              ? "animate-pulse-soft bg-fillgray text-tertiary"
              : iWon
                ? "bg-amber-soft text-amber"
                : "bg-fillgray text-secondary"
          }`}
        >
          <Icon name={waitingOpp ? "timer" : "trophy"} className="h-9 w-9" strokeWidth={1.6} />
        </span>
        <h2 className="text-[24px] font-bold tracking-tight text-label">
          {waitingOpp ? "Menunggu lawan selesai…" : iWon ? "Kamu menang" : `${opp.name} menang`}
        </h2>
        <div className="flex w-full flex-col gap-2">
          <div className="card flex items-center gap-2 border-accent p-4">
            <span className="flex-1 text-left text-[15px] font-semibold text-label">Kamu</span>
            <span className="text-[24px] font-bold tabular-nums text-accent">{myScore ?? "…"}</span>
          </div>
          <div className="card flex items-center gap-2 p-4">
            <span className="flex-1 text-left text-[15px] font-semibold text-label">{opp.name}</span>
            <span className="text-[24px] font-bold tabular-nums text-red">{opp.score ?? "…"}</span>
          </div>
        </div>
      </div>
      <div className="flex gap-2 px-5 pb-9">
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
          className="btn btn-secondary flex-1"
        >
          Tanding ulang
        </button>
        <Link href="/home" className="btn btn-primary flex-1">
          Beranda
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
