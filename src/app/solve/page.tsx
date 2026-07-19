"use client";

// Solve Guide — 3D cube + langkah Kociemba + timer. Gaya iOS, tanpa emoji.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { FACES, LEVEL_ORDER, MOVE_LABELS, type FaceKey } from "@/lib/constants";
import { initSolver, solveFacelets, applyMove, completedFaces, randomScramble } from "@/lib/solver";
import { useGameStore, unlockedLevel } from "@/store/useGameStore";
import { pushFaceProgress } from "@/lib/db";
import AppBar from "@/components/ui/AppBar";
import ProgressBar from "@/components/ui/ProgressBar";
import Confetti from "@/components/ui/Confetti";
import Icon from "@/components/ui/Icon";

const Cube3D = dynamic(() => import("@/components/cube/Cube3D"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[290px] place-items-center text-[13px] text-white/50">
      Memuat cube 3D…
    </div>
  ),
});

type Phase = "loading" | "solving" | "ready" | "animating" | "celebrate" | "alreadySolved";

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const CHEERS = [
  "Pelan-pelan — yang penting arah putarnya benar.",
  "Bagus, lanjutkan ritmenya.",
  "Tanganmu mulai terbiasa. Terus.",
  "Sedikit lagi menuju sisi berikutnya.",
  "Fokus di sisi yang diputar, sisanya ikut beres.",
];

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

  useEffect(() => {
    const t = setInterval(() => {
      if (startTimeRef.current)
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, []);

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
  const progress = solution.length ? Math.round((stepIndex / solution.length) * 100) : 100;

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
    const targetJustDone = done.includes(targetFace) && !celebratedRef.current.has(targetFace);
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
    for (let i = stepIndex; i < solution.length; i++) f = await applyMove(f, solution[i]);
    setFacelets(f);
    setStepIndex(solution.length);
    celebratedRef.current.add(targetFace);
    markSolved(targetFace);
    pushFaceProgress(targetFace);
    setCelebrateFace(targetFace);
    setFullSolved(true);
    setPhase("celebrate");
  }, [facelets, stepIndex, solution, targetFace, markSolved]);

  const faceData = celebrateFace ? FACES[celebrateFace] : null;
  const moveLabel = currentMove ? MOVE_LABELS[currentMove] ?? currentMove : "";
  const cheers = useMemo(() => CHEERS, []);

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <AppBar
        title={`Solve · Level ${Math.min(level, 6)}`}
        right={
          <span className="tag bg-fillgray font-[family-name:var(--font-mono)] text-secondary">
            {fmt(elapsed)}
          </span>
        }
        onBack={() => router.push("/home")}
      />

      <div className="px-5 pb-1">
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
        <div className="overflow-hidden rounded-[24px] bg-[#17171C] shadow-[0_14px_36px_rgba(16,16,20,0.3)]">
          {facelets ? (
            <Cube3D facelets={facelets} animMove={animMove} onAnimDone={onAnimDone} height={280} />
          ) : (
            <div className="grid h-[280px] place-items-center text-[13px] text-white/50">
              Menyiapkan cube…
            </div>
          )}
          <p className="pb-2.5 text-center text-[11px] text-white/40">
            geser untuk memutar tampilan
          </p>
        </div>
      </div>

      <div className="px-4 pb-6 pt-3">
        {phase === "loading" || phase === "solving" ? (
          <div className="card p-4 text-center">
            <p className="text-[15px] font-semibold text-label">
              {phase === "loading" ? "Menyiapkan cube…" : "Menghitung solusi terbaik…"}
            </p>
            <p className="mt-1 text-[12px] text-secondary">
              Solver Kociemba butuh beberapa detik saat pertama kali.
            </p>
          </div>
        ) : phase === "alreadySolved" ? (
          <div className="card flex flex-col items-center gap-2 p-5 text-center">
            <Icon name="check" className="h-8 w-8 text-green" strokeWidth={2.4} />
            <p className="text-[15px] font-semibold">Cube-mu sudah tersusun sempurna.</p>
            <Link href="/scan" className="btn btn-teal mt-1 w-full">
              Scan ulang atau acak dulu
            </Link>
          </div>
        ) : phase === "celebrate" && faceData && celebrateFace ? (
          <>
            <Confetti />
            <div className="card flex flex-col items-center p-5 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-green-soft text-green">
                <Icon name="check" className="h-7 w-7" strokeWidth={2.6} />
              </span>
              <h2 className="mt-3 text-[20px] font-bold tracking-tight text-label">
                {fullSolved ? "Seluruh cube tersusun" : `Sisi ${faceData.label} selesai`}
              </h2>
              <p className="mt-1 text-[13px] leading-snug text-secondary">
                Waktu {fmt(elapsed)}. Konsep {faceData.label} sekarang terbuka — pelajari,
                lalu taklukkan quiznya untuk membuka level berikutnya.
              </p>
              <Link href={`/learn/${celebrateFace}`} className="btn btn-primary mt-4 w-full">
                Pelajari konsepnya
              </Link>
              {!fullSolved && stepIndex < solution.length && (
                <button onClick={() => setPhase("ready")} className="mt-2 text-[13px] font-medium text-secondary">
                  atau lanjut solve sisi berikutnya
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-teal">
              Langkah {stepIndex + 1} · putar
            </p>
            <div className="mt-2 flex items-center gap-3.5">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-accent-soft font-[family-name:var(--font-mono)] text-[19px] font-bold text-accent">
                {currentMove}
              </span>
              <p className="text-[15px] font-semibold leading-snug text-label">{moveLabel}</p>
            </div>
            <p className="mt-2.5 rounded-lg bg-teal-soft px-3 py-2 text-[12px] font-medium text-teal">
              {cheers[stepIndex % cheers.length]}
            </p>
            <div className="mt-3.5 flex gap-2">
              <button onClick={skipToSolved} className="btn btn-secondary flex-1 text-[14px]">
                Langsung solved
              </button>
              <button onClick={doStep} disabled={phase !== "ready"} className="btn btn-teal flex-[2]">
                Sudah kuputar
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
