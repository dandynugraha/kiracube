"use client";

// Final Challenge — full solve (timer) lalu Quiz Marathon 18 soal / 10 menit.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { FACES, LEVEL_ORDER, MOVE_LABELS, type FaceKey } from "@/lib/constants";
import { initSolver, solveFacelets, applyMove, randomScramble } from "@/lib/solver";
import { useGameStore, allDone, totalStars } from "@/store/useGameStore";
import { useUserStore } from "@/store/useUserStore";
import { pushStats, issueCertificate } from "@/lib/db";
import { useHydrated } from "@/lib/useHydrated";
import AppBar from "@/components/ui/AppBar";
import ProgressBar from "@/components/ui/ProgressBar";
import Confetti from "@/components/ui/Confetti";
import Icon from "@/components/ui/Icon";

const Cube3D = dynamic(() => import("@/components/cube/Cube3D"), { ssr: false });

const MARATHON_SECONDS = 600;

interface MarathonQ {
  face: FaceKey;
  question: string;
  options: string[];
  correct: number;
}

type Phase = "intro" | "prep" | "solving" | "marathon" | "result";

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function FinalChallengePage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { stars, final, setFinal, setCertNo } = useGameStore();
  const user = useUserStore((s) => s.user);
  const classes = useUserStore((s) => s.classes);

  const [phase, setPhase] = useState<Phase>("intro");
  const [facelets, setFacelets] = useState<string | null>(null);
  const [solution, setSolution] = useState<string[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [animMove, setAnimMove] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const solveStart = useRef(0);
  const [solveSeconds, setSolveSeconds] = useState(0);
  const [questions, setQuestions] = useState<MarathonQ[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [marathonLeft, setMarathonLeft] = useState(MARATHON_SECONDS);
  const [elapsed, setElapsed] = useState(0);

  const unlocked = hydrated && allDone(stars);

  useEffect(() => {
    if (phase !== "solving") return;
    const t = setInterval(
      () => setElapsed(Math.floor((Date.now() - solveStart.current) / 1000)),
      1000
    );
    return () => clearInterval(t);
  }, [phase]);

  const finishMarathon = useCallback(
    async (finalCorrect?: number) => {
      const score = finalCorrect ?? correct;
      setFinal({ done: true, stars: score, seconds: solveSeconds });
      pushStats();
      if (user) {
        const cls = classes[0];
        const mode = cls
          ? `Kelas — ${cls.teacherName}${cls.school ? ` · ${cls.school}` : ""}`
          : "Belajar Mandiri";
        try {
          const cert = await issueCertificate(
            user.id,
            user.name,
            totalStars(useGameStore.getState().stars),
            mode
          );
          setCertNo(cert.certNo);
          useUserStore.getState().notify("Sertifikat kamu sudah terbit.", "/certificate");
        } catch {
          /* offline */
        }
      }
      setPhase("result");
    },
    [correct, solveSeconds, setFinal, user, classes, setCertNo]
  );

  useEffect(() => {
    if (phase !== "marathon") return;
    const t = setInterval(() => {
      setMarathonLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          finishMarathon();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, finishMarathon]);

  const buildQuestions = () =>
    LEVEL_ORDER.flatMap((face) => FACES[face].quizzes.map((q) => ({ face, ...q }))).sort(
      () => Math.random() - 0.5
    );

  const start = async () => {
    setPhase("prep");
    const { facelets: f } = await randomScramble(14);
    await initSolver();
    const moves = await solveFacelets(f);
    setFacelets(f);
    setSolution(moves);
    setStepIndex(0);
    solveStart.current = Date.now();
    setPhase("solving");
  };

  const doStep = () => {
    if (busy || !solution[stepIndex]) return;
    setBusy(true);
    setAnimMove(solution[stepIndex]);
  };

  const onAnimDone = useCallback(async () => {
    if (!facelets || !animMove) return;
    const next = await applyMove(facelets, animMove);
    setAnimMove(null);
    setFacelets(next);
    setBusy(false);
    const ni = stepIndex + 1;
    setStepIndex(ni);
    if (ni >= solution.length) {
      setSolveSeconds(Math.floor((Date.now() - solveStart.current) / 1000));
      setQuestions(buildQuestions());
      setQIdx(0);
      setCorrect(0);
      setMarathonLeft(MARATHON_SECONDS);
      setPhase("marathon");
    }
  }, [facelets, animMove, stepIndex, solution.length]);

  const skipSolve = async () => {
    if (!facelets) return;
    let f = facelets;
    for (let i = stepIndex; i < solution.length; i++) f = await applyMove(f, solution[i]);
    setFacelets(f);
    setStepIndex(solution.length);
    setSolveSeconds(Math.floor((Date.now() - solveStart.current) / 1000));
    setQuestions(buildQuestions());
    setPhase("marathon");
  };

  const answer = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    const ok = i === questions[qIdx].correct;
    const newCorrect = correct + (ok ? 1 : 0);
    if (ok) setCorrect(newCorrect);
    setTimeout(() => {
      setSelected(null);
      if (qIdx + 1 >= questions.length) finishMarathon(newCorrect);
      else setQIdx(qIdx + 1);
    }, 1200);
  };

  if (hydrated && !unlocked) {
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar title="Final Challenge" onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-fillgray text-tertiary">
            <Icon name="lock" className="h-8 w-8" />
          </span>
          <h2 className="text-[22px] font-bold text-label">Belum terbuka</h2>
          <p className="text-[14px] leading-relaxed text-secondary">
            Selesaikan semua 6 level dengan minimal satu bintang per quiz untuk membuka
            tantangan akhir.
          </p>
          <Link href="/home" className="btn btn-primary mt-2">
            Lanjut belajar
          </Link>
        </div>
      </main>
    );
  }

  if (phase === "intro" || phase === "prep") {
    return (
      <main className="flex flex-1 flex-col bg-[#101014] text-white">
        <AppBar title="" dark onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 pb-16 text-center">
          <span className="animate-rise grid h-20 w-20 place-items-center rounded-[22px] bg-amber/15 text-amber">
            <Icon name="trophy" className="h-10 w-10" strokeWidth={1.5} />
          </span>
          <div>
            <h1 className="text-[30px] font-bold tracking-tight">Final Challenge</h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-white/55">
              Solve seluruh cube dalam satu sesi, lalu taklukkan quiz marathon.
            </p>
          </div>

          <div className="w-full overflow-hidden rounded-2xl bg-white/[0.06]">
            {[
              { icon: "cube", text: "Full solve — waktumu dicatat" },
              { icon: "grid", text: "18 soal acak dari semua konsep" },
              { icon: "timer", text: "Batas waktu marathon 10 menit" },
              { icon: "doc", text: "Selesai: sertifikat KIRA terbit" },
            ].map((r, i) => (
              <div key={i} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-white/5" : ""}`}>
                <Icon name={r.icon} className="h-5 w-5 flex-none text-[#8FE3D9]" />
                <span className="text-[13.5px] font-medium text-white/85">{r.text}</span>
              </div>
            ))}
          </div>

          {hydrated && final.done && (
            <p className="text-[12px] font-medium text-white/45">
              Rekormu: {final.stars}/18 benar · solve {fmt(final.seconds)}
            </p>
          )}

          <button
            onClick={start}
            disabled={phase === "prep"}
            className="btn w-full bg-white text-[#101014]"
          >
            {phase === "prep" ? "Menyiapkan cube…" : "Mulai"}
          </button>
        </div>
      </main>
    );
  }

  if (phase === "solving") {
    const move = solution[stepIndex];
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar
          title="Final · full solve"
          right={
            <span className="tag bg-red-soft font-[family-name:var(--font-mono)] text-red">
              {fmt(elapsed)}
            </span>
          }
          onBack={() => router.push("/home")}
        />
        <div className="px-5 pb-1">
          <ProgressBar
            value={solution.length ? (stepIndex / solution.length) * 100 : 0}
            label={`Langkah ${Math.min(stepIndex + 1, solution.length)} dari ${solution.length}`}
          />
        </div>
        <div className="flex flex-1 flex-col justify-center px-4">
          <div className="overflow-hidden rounded-[24px] bg-[#17171C] shadow-[0_14px_36px_rgba(16,16,20,0.3)]">
            {facelets && (
              <Cube3D facelets={facelets} animMove={animMove} onAnimDone={onAnimDone} height={270} />
            )}
          </div>
        </div>
        <div className="px-4 pb-6 pt-3">
          <div className="card p-4">
            <div className="flex items-center gap-3.5">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-accent-soft font-[family-name:var(--font-mono)] text-[19px] font-bold text-accent">
                {move}
              </span>
              <p className="text-[15px] font-semibold text-label">{MOVE_LABELS[move] ?? move}</p>
            </div>
            <div className="mt-3.5 flex gap-2">
              <button onClick={skipSolve} className="btn btn-secondary flex-1 text-[14px]">
                Lewati
              </button>
              <button onClick={doStep} disabled={busy} className="btn btn-teal flex-[2]">
                Sudah kuputar
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (phase === "marathon") {
    const q = questions[qIdx];
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar
          title="Quiz marathon"
          right={
            <span
              className={`tag font-[family-name:var(--font-mono)] ${
                marathonLeft < 60 ? "bg-red-soft text-red" : "bg-fillgray text-secondary"
              }`}
            >
              {fmt(marathonLeft)}
            </span>
          }
          onBack={() => router.push("/home")}
        />
        <div className="px-5">
          <ProgressBar
            value={(qIdx / 18) * 100}
            label={`Soal ${qIdx + 1} dari 18 · ${FACES[q.face].label}`}
            right={`${correct} benar`}
          />
        </div>
        <div className="card mx-4 mt-3 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">
            {FACES[q.face].concept}
          </p>
          <p className="mt-1.5 text-[16px] font-semibold leading-snug text-label">{q.question}</p>
        </div>
        <div className="mt-3 flex flex-col gap-2 px-4">
          {q.options.map((opt, i) => {
            const showCorrect = selected !== null && i === q.correct;
            const showWrong = selected === i && i !== q.correct;
            return (
              <button
                key={i}
                onClick={() => answer(i)}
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
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <Confetti />
      <AppBar title="Hasil Final Challenge" onBack={() => router.push("/home")} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-7 text-center">
        <span className="animate-rise grid h-20 w-20 place-items-center rounded-full bg-amber-soft text-amber">
          <Icon name="trophy" className="h-10 w-10" strokeWidth={1.6} />
        </span>
        <h2 className="text-[26px] font-bold tracking-tight text-label">Luar biasa</h2>
        <p className="text-[14px] text-secondary">Kamu menyelesaikan Final Challenge KIRA.</p>
        <div className="mt-1 flex gap-2">
          <span className="tag bg-amber-soft text-amber">{final.stars}/18 benar</span>
          <span className="tag bg-teal-soft font-[family-name:var(--font-mono)] text-teal">
            solve {fmt(final.seconds)}
          </span>
        </div>
        {!user && (
          <p className="mt-2 rounded-xl bg-amber-soft px-4 py-3 text-[13px] font-medium text-[#8a5c00]">
            Masuk dengan email untuk menerbitkan sertifikat resmi dengan nomor unik dan QR
            verifikasi.
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2 px-5 pb-9">
        <Link href={user ? "/certificate" : "/login"} className="btn btn-primary w-full">
          {user ? "Lihat sertifikat" : "Masuk untuk sertifikat"}
        </Link>
        <button onClick={() => setPhase("intro")} className="btn btn-secondary w-full">
          Coba pecahkan rekor
        </button>
      </div>
    </main>
  );
}
