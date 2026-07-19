"use client";

// Quiz — 3 soal, timer 30 detik, auto-next 2 detik, shuffle saat ulang.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FACES, LEVEL_ORDER } from "@/lib/constants";
import { useGameStore } from "@/store/useGameStore";
import { pushFaceProgress } from "@/lib/db";
import AppBar from "@/components/ui/AppBar";
import Stars from "@/components/ui/Stars";
import Confetti from "@/components/ui/Confetti";
import Icon from "@/components/ui/Icon";

const TIME_PER_QUESTION = 30;

export default function QuizClient({ level }: { level: number }) {
  const router = useRouter();
  const face = LEVEL_ORDER[level - 1];
  const data = FACES[face];
  const setStars = useGameStore((s) => s.setStars);

  const [qIndex, setQIndex] = useState(0);
  const [order, setOrder] = useState<number[]>([0, 1, 2]);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_QUESTION);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const quiz = data.quizzes[order[qIndex] ?? qIndex];
  const answered = selected !== null;
  const isCorrect = answered && selected === quiz.correct;

  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const [prevQ, setPrevQ] = useState(qIndex);
  if (prevQ !== qIndex) {
    setPrevQ(qIndex);
    setTimeLeft(TIME_PER_QUESTION);
  }

  useEffect(() => {
    if (finished) return;
    stopTimer();
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          stopTimer();
          setSelected((sel) => (sel === null ? -1 : sel));
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return stopTimer;
  }, [qIndex, finished, stopTimer]);

  useEffect(() => {
    if (answered) stopTimer();
  }, [answered, stopTimer]);

  const choose = (i: number) => {
    if (answered) return;
    setSelected(i);
    if (i === quiz.correct) setCorrectCount((c) => c + 1);
  };

  const next = useCallback(() => {
    setQIndex((qi) => {
      if (qi + 1 >= data.quizzes.length) {
        setCorrectCount((cc) => {
          if (cc > 0) {
            setStars(face, cc);
            pushFaceProgress(face);
          }
          return cc;
        });
        setFinished(true);
        return qi;
      }
      setSelected(null);
      return qi + 1;
    });
  }, [data.quizzes.length, face, setStars]);

  useEffect(() => {
    if (!answered || finished) return;
    const t = setTimeout(next, 2000);
    return () => clearTimeout(t);
  }, [answered, finished, next]);

  const retry = () => {
    const shuffled = [...Array(data.quizzes.length).keys()].sort(() => Math.random() - 0.5);
    setOrder(shuffled);
    setQIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  };

  // ---- Hasil ----
  if (finished) {
    const earned = correctCount;
    const passed = earned >= 1;
    const nextLevel = level + 1;
    return (
      <main className="flex flex-1 flex-col bg-ground">
        {passed && <Confetti />}
        <AppBar title={`Hasil quiz · ${data.label}`} onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <span
            className={`grid h-16 w-16 place-items-center rounded-full ${
              passed ? "bg-green-soft text-green" : "bg-amber-soft text-amber"
            }`}
          >
            <Icon name={passed ? "check" : "refresh"} className="h-8 w-8" strokeWidth={2.4} />
          </span>
          <h2 className="mt-4 text-[26px] font-bold tracking-tight text-label">
            {earned === 3
              ? "Sempurna"
              : earned === 2
                ? "Hebat"
                : earned === 1
                  ? "Lulus"
                  : "Belum berhasil"}
          </h2>
          <p className="mt-1 text-[14px] text-secondary">
            {earned} dari {data.quizzes.length} soal benar
            {earned === 0 && " — ulangi level ini, kamu pasti bisa"}
          </p>
          <div className="mt-3">
            <Stars count={earned} className="h-7 w-7" />
          </div>
          {passed && (
            <p className="mt-4 rounded-xl bg-green-soft px-4 py-2.5 text-[13px] font-semibold text-green">
              {nextLevel <= 6
                ? `Level ${nextLevel} — ${FACES[LEVEL_ORDER[nextLevel - 1]].label} terbuka`
                : "Semua level selesai — Final Challenge menantimu"}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 px-5 pb-9">
          {passed &&
            (nextLevel <= 6 ? (
              <Link href="/home" className="btn btn-primary w-full">
                Lanjut ke level {nextLevel}
              </Link>
            ) : (
              <Link href="/final" className="btn btn-primary w-full">
                Ke Final Challenge
              </Link>
            ))}
          <button onClick={retry} className="btn btn-secondary w-full">
            Coba lagi
          </button>
        </div>
      </main>
    );
  }

  // ---- Soal ----
  const timerPct = (timeLeft / TIME_PER_QUESTION) * 100;
  return (
    <main className="flex flex-1 flex-col bg-ground">
      {isCorrect && <Confetti count={12} />}
      <AppBar
        title={`Quiz · ${data.label}`}
        right={
          <span
            className={`tag font-[family-name:var(--font-mono)] ${
              timeLeft <= 10 ? "bg-red-soft text-red" : "bg-fillgray text-secondary"
            }`}
          >
            {String(timeLeft).padStart(2, "0")}
          </span>
        }
        onBack={() => router.push("/home")}
      />

      {/* progress soal + timer */}
      <div className="flex gap-1.5 px-5 pt-1">
        {data.quizzes.map((_, i) => (
          <span
            key={i}
            className={`h-[4px] flex-1 rounded-full ${
              i < qIndex ? "bg-accent" : i === qIndex ? "bg-teal" : "bg-[#E3E3E8]"
            }`}
          />
        ))}
      </div>
      <div className="mx-5 mt-2 h-[3px] overflow-hidden rounded-full bg-[#E3E3E8]">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-linear ${
            timeLeft <= 10 ? "bg-red" : "bg-teal"
          }`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      <div className="card mx-4 mt-4 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">
          Soal {qIndex + 1} dari {data.quizzes.length}
        </p>
        <p className="mt-1.5 text-[17px] font-semibold leading-snug text-label">{quiz.question}</p>
      </div>

      <div className="mt-3 flex flex-col gap-2 px-4">
        {quiz.options.map((opt, i) => {
          const showCorrect = answered && i === quiz.correct;
          const showWrong = answered && selected === i && i !== quiz.correct;
          return (
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={answered}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors ${
                showCorrect
                  ? "border-green bg-green-soft"
                  : showWrong
                    ? "border-red bg-red-soft"
                    : "border-black/8 bg-surface"
              }`}
            >
              <span
                className={`grid h-7 w-7 flex-none place-items-center rounded-lg text-[13px] font-bold ${
                  showCorrect
                    ? "bg-green text-white"
                    : showWrong
                      ? "bg-red text-white"
                      : "bg-fillgray text-secondary"
                }`}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1 font-[family-name:var(--font-mono)] text-[13.5px] text-label">
                {opt}
              </span>
              {showCorrect && <Icon name="check" className="h-5 w-5 text-green" strokeWidth={2.6} />}
              {showWrong && <Icon name="x" className="h-5 w-5 text-red" strokeWidth={2.4} />}
            </button>
          );
        })}
      </div>

      {answered && (
        <p
          className={`mx-4 mt-3 rounded-xl px-4 py-3 text-[13px] font-medium ${
            isCorrect ? "bg-green-soft text-green" : "bg-amber-soft text-[#8a5c00]"
          }`}
        >
          {isCorrect
            ? "Benar. Lanjut otomatis…"
            : selected === -1
              ? `Waktu habis. Jawaban yang benar: ${quiz.options[quiz.correct]}.`
              : `Belum tepat. Jawaban yang benar: ${quiz.options[quiz.correct]}. Dari salah kita belajar.`}
        </p>
      )}

      <div className="mt-auto px-4 pb-8 pt-4">
        <button onClick={next} disabled={!answered} className="btn btn-primary w-full">
          {qIndex + 1 >= data.quizzes.length ? "Lihat hasil" : "Soal berikutnya"}
        </button>
      </div>
    </main>
  );
}
