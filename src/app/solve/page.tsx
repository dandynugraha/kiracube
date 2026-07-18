"use client";

// Solve Guide — 3D cube + langkah demi langkah dari solver Kociemba.
// Level system: saat sisi target level aktif jadi seragam (atau cube full solved),
// tampilkan perayaan + buka Learn/Quiz sisi tersebut.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  FACES,
  LEVEL_ORDER,
  MOVE_LABELS,
  type FaceKey,
} from "@/lib/constants";
import {
  initSolver,
  solveFacelets,
  applyMove,
  completedFaces,
  randomScramble,
} from "@/lib/solver";
import { useGameStore, unlockedLevel } from "@/store/useGameStore";
import { pushFaceProgress } from "@/lib/db";
import AppBar from "@/components/ui/AppBar";
import ProgressBar from "@/components/ui/ProgressBar";
import Confetti from "@/components/ui/Confetti";

const Cube3D = dynamic(() => import("@/components/cube/Cube3D"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[300px] place-items-center text-sm text-muted">
      Memuat cube 3D…
    </div>
  ),
});

type Phase = "loading" | "solving" | "ready" | "animating" | "celebrate" | "alreadySolved";

export default function SolvePage() {
  const router = useRouter();
  const { stars, markSolved } = useGameStore();
  const level = unlockedLevel(stars);
  const targetFace: FaceKey = LEVEL_ORDER[Math.min(level, 6) - 1];

  const [phase, setPhase] = useState<Phase>("loading");
  const [facelets, setFacelets] = useState<string | null>(null);
  const [solution, setSolution] = useState<string[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [animMove, setAnimMove] = useState<string | null>(null);
  const [celebrateFace, setCelebrateFace] = useState<FaceKey | null>(null);
  const [fullSolved, setFullSolved] = useState(false);
  const celebratedRef = useRef<Set<string>>(new Set());
  const startTimeRef = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(0);

  // Timer solve (untuk statistik + badge Speed Demon)
  useEffect(() => {
    const t = setInterval(() => {
      if (startTimeRef.current)
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Ambil state dari verify; kalau tidak ada, scramble demo.
  useEffect(() => {
    (async () => {
      let f = sessionStorage.getItem("kira-facelets");
      if (!f) {
        const { facelets } = await randomScramble(10);
        f = facelets;
      }
      setFacelets(f);
      setPhase("solving");
      await initSolver();
      const moves = await solveFacelets(f);
      setSolution(moves);
      setStepIndex(0);
      startTimeRef.current = Date.now();
      setPhase(moves.length === 0 ? "alreadySolved" : "ready");
    })();
  }, []);

  const currentMove = solution[stepIndex] ?? null;
  const progress = solution.length
    ? Math.round((stepIndex / solution.length) * 100)
    : 100;

  const doStep = useCallback(() => {
    if (!currentMove || phase !== "ready") return;
    setPhase("animating");
    setAnimMove(currentMove);
  }, [currentMove, phase]);

  const onAnimDone = useCallback(async () => {
    if (!facelets || !animMove) return;
    const next = await applyMove(facelets, animMove);
    setAnimMove(null);
    setFacelets(next);
    const newIndex = stepIndex + 1;
    setStepIndex(newIndex);

    const done = completedFaces(next);
    const isFullySolved = done.length === 6;
    const targetJustDone =
      done.includes(targetFace) && !celebratedRef.current.has(targetFace);

    const seconds = startTimeRef.current
      ? Math.floor((Date.now() - startTimeRef.current) / 1000)
      : undefined;

    if (isFullySolved || targetJustDone) {
      celebratedRef.current.add(targetFace);
      markSolved(targetFace, seconds);
      pushFaceProgress(targetFace);
      setCelebrateFace(targetFace);
      setFullSolved(isFullySolved);
      setPhase("celebrate");
    } else {
      setPhase(newIndex >= solution.length ? "celebrate" : "ready");
      if (newIndex >= solution.length) {
        // solusi habis = cube solved penuh
        markSolved(targetFace, seconds);
        pushFaceProgress(targetFace);
        setCelebrateFace(targetFace);
        setFullSolved(true);
      }
    }
  }, [facelets, animMove, stepIndex, solution.length, targetFace, markSolved]);

  const skipToSolved = useCallback(async () => {
    if (!facelets) return;
    let f = facelets;
    for (let i = stepIndex; i < solution.length; i++) {
      f = await applyMove(f, solution[i]);
    }
    setFacelets(f);
    setStepIndex(solution.length);
    celebratedRef.current.add(targetFace);
    markSolved(targetFace); // tanpa waktu — skip tidak dihitung Speed Demon
    pushFaceProgress(targetFace);
    setCelebrateFace(targetFace);
    setFullSolved(true);
    setPhase("celebrate");
  }, [facelets, stepIndex, solution, targetFace, markSolved]);

  const faceData = celebrateFace ? FACES[celebrateFace] : null;
  const moveLabel = currentMove ? MOVE_LABELS[currentMove] ?? currentMove : "";
  const encouragements = useMemo(
    () => [
      "Kamu pasti bisa! 💪",
      "Pelan-pelan, yang penting paham arah putarnya.",
      "Mantap, terus lanjut!",
      "Sedikit lagi — jangan menyerah!",
      "Keren! Tanganmu makin terlatih.",
    ],
    []
  );

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <AppBar
        title={`Solve — Level ${Math.min(level, 6)}`}
        pill={`⏱ ${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`}
        pillClass="bg-teal-soft text-teal-deep"
        onBack={() => router.push("/home")}
      />

      <div className="px-4 pb-1">
        <ProgressBar
          value={progress}
          label={
            solution.length
              ? `Langkah ${Math.min(stepIndex + 1, solution.length)} dari ${solution.length}`
              : "—"
          }
          right={`${progress}%`}
        />
      </div>

      <div className="flex flex-1 flex-col justify-center px-4">
        {/* Panggung gelap supaya cube-nya pop */}
        <div
          className="relative overflow-hidden rounded-[28px] shadow-[0_16px_34px_rgba(38,26,64,.35)]"
          style={{ background: "linear-gradient(160deg, #1D1A26 0%, #274482 100%)" }}
        >
          {facelets ? (
            <Cube3D
              facelets={facelets}
              animMove={animMove}
              onAnimDone={onAnimDone}
              height={290}
            />
          ) : (
            <div className="grid h-[290px] place-items-center text-sm text-white/60">
              Menyiapkan cube…
            </div>
          )}
          <p className="pb-2 text-center text-[10px] text-white/55">
            🌀 geser untuk memutar tampilan
          </p>
        </div>
      </div>

      <div className="px-4 pb-5 pt-2">
        {phase === "loading" || phase === "solving" ? (
          <div className="kira-card p-4 text-center">
            <p className="font-[family-name:var(--font-display)] text-sm font-bold text-ink">
              {phase === "loading" ? "Menyiapkan cube…" : "🧠 Menghitung solusi terbaik…"}
            </p>
            <p className="mt-1 text-xs text-muted">
              Solver Kociemba butuh beberapa detik saat pertama kali.
            </p>
          </div>
        ) : phase === "alreadySolved" ? (
          <div className="kira-card p-4 text-center">
            <p className="text-2xl">🎉</p>
            <p className="font-[family-name:var(--font-display)] text-sm font-bold">
              Cube-mu sudah tersusun sempurna!
            </p>
            <Link href="/scan" className="kira-btn kira-btn-teal mt-3 w-full">
              Scan ulang / acak dulu
            </Link>
          </div>
        ) : phase === "celebrate" && faceData && celebrateFace ? (
          <>
            <Confetti />
            <div className="kira-card border-teal p-4 text-center">
              <p className="text-3xl">🎉</p>
              <h2 className="mt-1 text-lg font-extrabold text-ink">
                {fullSolved
                  ? "Seluruh cube tersusun — luar biasa!"
                  : `Sisi ${faceData.label} selesai!`}
              </h2>
              <p className="mt-1 text-xs text-muted">
                Konsep <b>{faceData.label}</b> sekarang terbuka. Pelajari lalu taklukkan
                quiz-nya untuk membuka level berikutnya!
              </p>
              <div className="mt-3 flex gap-2">
                <Link href={`/learn/${celebrateFace}`} className="kira-btn kira-btn-ungu flex-1">
                  Pelajari Konsepnya →
                </Link>
              </div>
              {!fullSolved && stepIndex < solution.length && (
                <button
                  onClick={() => setPhase("ready")}
                  className="mt-2 w-full text-center font-[family-name:var(--font-display)] text-xs font-semibold text-muted"
                >
                  atau lanjut solve sisi berikutnya ↓
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="kira-card p-4">
            <span className="font-[family-name:var(--font-display)] text-[10px] font-bold tracking-[0.14em] text-teal">
              LANGKAH {stepIndex + 1} · PUTAR
            </span>
            <div className="mt-1.5 flex items-center gap-3">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-ungu-soft font-[family-name:var(--font-display)] text-xl font-extrabold text-ungu">
                {currentMove}
              </span>
              <p className="font-[family-name:var(--font-display)] text-sm font-bold leading-snug text-ink">
                {moveLabel}
              </p>
            </div>
            <div className="mt-2 rounded-lg bg-teal-soft px-3 py-1.5 text-[11px] font-bold text-teal-deep">
              {encouragements[stepIndex % encouragements.length]}
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={skipToSolved} className="kira-btn kira-btn-ghost flex-1 text-xs">
                ⏭ Langsung solved
              </button>
              <button
                onClick={doStep}
                disabled={phase !== "ready"}
                className="kira-btn kira-btn-teal flex-[2]"
              >
                Sudah kuputar ✓
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
