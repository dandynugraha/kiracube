"use client";

// FINAL CHALLENGE — solve full cube (timer) lalu Quiz Marathon 18 soal / 10 menit.
// Selesai → sertifikat KIRA terbit otomatis.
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

const Cube3D = dynamic(() => import("@/components/cube/Cube3D"), { ssr: false });

const MARATHON_SECONDS = 600; // 10 menit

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
  // marathon
  const [questions, setQuestions] = useState<MarathonQ[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [marathonLeft, setMarathonLeft] = useState(MARATHON_SECONDS);
  const [elapsed, setElapsed] = useState(0);

  const unlocked = hydrated && allDone(stars);

  // timer solve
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
      const result = { done: true, stars: score, seconds: solveSeconds };
      setFinal(result);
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
          useUserStore.getState().notify("🎓 Sertifikat kamu sudah jadi!", "/certificate");
        } catch {
          /* offline */
        }
      }
      setPhase("result");
    },
    [correct, solveSeconds, setFinal, user, classes, setCertNo]
  );

  // timer marathon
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
      const secs = Math.floor((Date.now() - solveStart.current) / 1000);
      setSolveSeconds(secs);
      // susun 18 soal acak
      const all: MarathonQ[] = LEVEL_ORDER.flatMap((face) =>
        FACES[face].quizzes.map((q) => ({ face, ...q }))
      ).sort(() => Math.random() - 0.5);
      setQuestions(all);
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
    const all: MarathonQ[] = LEVEL_ORDER.flatMap((face) =>
      FACES[face].quizzes.map((q) => ({ face, ...q }))
    ).sort(() => Math.random() - 0.5);
    setQuestions(all);
    setPhase("marathon");
  };

  const answer = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    const isCorrect = i === questions[qIdx].correct;
    const newCorrect = correct + (isCorrect ? 1 : 0);
    if (isCorrect) setCorrect(newCorrect);
    setTimeout(() => {
      setSelected(null);
      if (qIdx + 1 >= questions.length) {
        finishMarathon(newCorrect);
      } else {
        setQIdx(qIdx + 1);
      }
    }, 1200);
  };

  // ---------- RENDER ----------

  if (hydrated && !unlocked) {
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar title="🏆 Final Challenge" onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
          <p className="text-5xl">🔒</p>
          <h2 className="text-xl font-extrabold text-ink">Belum terbuka</h2>
          <p className="text-sm text-muted">
            Selesaikan semua 6 level (quiz minimal ⭐) dulu untuk membuka Final Challenge.
          </p>
          <Link href="/home" className="kira-btn kira-btn-ungu mt-3">
            Lanjut Belajar →
          </Link>
        </div>
      </main>
    );
  }

  if (phase === "intro" || phase === "prep") {
    return (
      <main
        className="flex flex-1 flex-col items-center justify-center gap-3 px-7 text-center text-white"
        style={{ background: "linear-gradient(165deg, #2B1035, #0F1B3D)" }}
      >
        <div
          className="animate-pop grid h-24 w-24 -rotate-6 place-items-center rounded-3xl text-5xl shadow-2xl"
          style={{ background: "linear-gradient(140deg, #D98E04, #800080)" }}
        >
          🏆
        </div>
        <h1 className="text-3xl font-extrabold tracking-wide">FINAL CHALLENGE</h1>
        <p className="text-sm text-[#C9B8D6]">
          Solve semua 6 sisi sekaligus, lalu taklukkan Quiz Marathon!
        </p>
        <div className="flex gap-2">
          {["🧩 Full solve", "❓ 18 soal", "⏱ 10 menit"].map((c) => (
            <span key={c} className="kira-pill bg-white/12 text-white" style={{ background: "rgba(255,255,255,.12)" }}>
              {c}
            </span>
          ))}
        </div>
        <div className="mt-2 flex flex-col gap-1.5 text-left text-xs text-[#E8E0F0]">
          <span>1️⃣ Solve full cube — waktumu dicatat</span>
          <span>2️⃣ Quiz Marathon 18 soal acak dari semua konsep</span>
          <span>3️⃣ Sertifikat KIRA milikmu! 🎓</span>
        </div>
        {hydrated && final.done && (
          <p className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-[#7FDBDB]">
            Rekormu: ⭐ {final.stars}/18 · solve {fmt(final.seconds)} — coba pecahkan!
          </p>
        )}
        <button onClick={start} disabled={phase === "prep"} className="kira-btn mt-2 w-full bg-[#D98E04] text-white shadow-[0_5px_14px_rgba(217,142,4,.4)]">
          {phase === "prep" ? "🧠 Menyiapkan cube…" : "Mulai! 🚀"}
        </button>
        <button onClick={() => router.push("/home")} className="text-xs font-semibold text-white/60">
          ‹ Kembali
        </button>
      </main>
    );
  }

  if (phase === "solving") {
    const move = solution[stepIndex];
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar
          title="Final — Full Solve"
          pill={`⏱ ${fmt(elapsed)}`}
          pillClass="bg-[#FCE9EA] text-[#B03540]"
          onBack={() => router.push("/home")}
        />
        <div className="px-4 pb-1">
          <ProgressBar
            value={solution.length ? (stepIndex / solution.length) * 100 : 0}
            label={`Langkah ${Math.min(stepIndex + 1, solution.length)} dari ${solution.length}`}
            right={`${Math.round((stepIndex / Math.max(1, solution.length)) * 100)}%`}
          />
        </div>
        <div className="flex flex-1 flex-col justify-center px-4">
          <div
            className="overflow-hidden rounded-[28px] shadow-xl"
            style={{ background: "linear-gradient(160deg, #1D1A26, #274482)" }}
          >
            {facelets && (
              <Cube3D facelets={facelets} animMove={animMove} onAnimDone={onAnimDone} height={280} />
            )}
          </div>
        </div>
        <div className="px-4 pb-5 pt-2">
          <div className="kira-card p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-ungu-soft font-[family-name:var(--font-display)] text-xl font-extrabold text-ungu">
                {move}
              </span>
              <p className="font-[family-name:var(--font-display)] text-sm font-bold text-ink">
                {MOVE_LABELS[move] ?? move}
              </p>
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={skipSolve} className="kira-btn kira-btn-ghost flex-1 text-xs">
                ⏭ Skip
              </button>
              <button onClick={doStep} disabled={busy} className="kira-btn kira-btn-teal flex-[2]">
                Sudah kuputar ✓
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
          title="Quiz Marathon"
          pill={`⏱ ${fmt(marathonLeft)}`}
          pillClass={marathonLeft < 60 ? "bg-[#FCE9EA] text-[#B03540]" : "bg-teal-soft text-teal-deep"}
          onBack={() => router.push("/home")}
        />
        <div className="px-4">
          <ProgressBar
            value={(qIdx / 18) * 100}
            label={`Soal ${qIdx + 1} dari 18 · ${FACES[q.face].label}`}
            right={`✓ ${correct}`}
          />
        </div>
        <div className="kira-card mx-4 mt-3 p-4">
          <span className="font-[family-name:var(--font-display)] text-[10px] font-bold tracking-[0.13em] text-ungu">
            SOAL {qIdx + 1} · {FACES[q.face].concept}
          </span>
          <p className="mt-1 font-[family-name:var(--font-display)] text-[15px] font-bold leading-snug text-ink">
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
                onClick={() => answer(i)}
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
                {showCorrect && <span className="font-bold text-success">✓</span>}
                {showWrong && <span className="font-bold text-danger">✗</span>}
              </button>
            );
          })}
        </div>
      </main>
    );
  }

  // result
  return (
    <main className="flex flex-1 flex-col bg-ground">
      <Confetti />
      <AppBar title="🏆 Hasil Final Challenge" onBack={() => router.push("/home")} />
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-7 text-center">
        <p className="animate-pop text-6xl">🎓</p>
        <h2 className="text-2xl font-extrabold text-ink">Luar biasa!</h2>
        <p className="text-sm text-muted">Kamu menyelesaikan Final Challenge KIRA.</p>
        <div className="mt-2 flex gap-2">
          <span className="kira-pill bg-warn-soft text-[#A86E00]">⭐ {final.stars}/18 marathon</span>
          <span className="kira-pill bg-teal-soft text-teal-deep">⏱ solve {fmt(final.seconds)}</span>
        </div>
        {!user && (
          <p className="mt-2 rounded-xl bg-warn-soft px-4 py-2.5 text-[11px] font-bold text-[#8A5C00]">
            Login dulu untuk menerbitkan sertifikat resmi dengan nomor unik &amp; QR verifikasi 🔐
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2 px-5 pb-8">
        <Link href={user ? "/certificate" : "/login"} className="kira-btn kira-btn-ungu w-full">
          {user ? "🎓 Lihat Sertifikat →" : "Login untuk Sertifikat →"}
        </Link>
        <button onClick={() => setPhase("intro")} className="kira-btn kira-btn-ghost w-full">
          🔄 Coba pecahkan rekor
        </button>
      </div>
    </main>
  );
}
