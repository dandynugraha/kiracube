"use client";

// Quiz — 3 soal pilihan ganda, timer 30 detik, feedback edukatif, skor bintang.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FACES, LEVEL_ORDER } from "@/lib/constants";
import { useGameStore } from "@/store/useGameStore";
import { pushFaceProgress } from "@/lib/db";
import AppBar from "@/components/ui/AppBar";
import Stars from "@/components/ui/Stars";
import Confetti from "@/components/ui/Confetti";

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

  // Reset timer saat pindah soal (pola derived-state saat render)
  const [prevQ, setPrevQ] = useState(qIndex);
  if (prevQ !== qIndex) {
    setPrevQ(qIndex);
    setTimeLeft(TIME_PER_QUESTION);
  }

  // Timer per soal
  useEffect(() => {
    if (finished) return;
    stopTimer();
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          stopTimer();
          setSelected((sel) => (sel === null ? -1 : sel)); // -1 = kehabisan waktu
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
            pushFaceProgress(face); // sync ke Supabase (no-op saat guest)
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

  // Auto-next 2 detik setelah menjawab (sesuai flow)
  useEffect(() => {
    if (!answered || finished) return;
    const t = setTimeout(next, 2000);
    return () => clearTimeout(t);
  }, [answered, finished, next]);

  const retry = () => {
    // soal di-shuffle saat mengulang (sesuai flow)
    const shuffled = [...Array(data.quizzes.length).keys()].sort(() => Math.random() - 0.5);
    setOrder(shuffled);
    setQIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  };

  // ---- Hasil akhir ----
  if (finished) {
    const earned = correctCount;
    const passed = earned >= 1;
    const nextLevel = level + 1;
    return (
      <main className="flex flex-1 flex-col bg-ground">
        {passed && <Confetti />}
        <AppBar title={`Hasil Quiz — ${data.label}`} onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="text-5xl">{passed ? "🎉" : "💪"}</p>
          <h2 className="mt-3 text-2xl font-extrabold text-ink">
            {earned === 3
              ? "Sempurna! 🌟"
              : earned === 2
                ? "Hebat!"
                : earned === 1
                  ? "Lulus — ayo asah lagi!"
                  : "Belum berhasil. Ulangi level ini!"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Kamu menjawab {correctCount} dari {data.quizzes.length} soal dengan benar.
          </p>
          <div className="mt-3 text-3xl">
            <Stars count={earned} />
          </div>
          {passed && nextLevel <= 6 && (
            <p className="mt-3 rounded-xl bg-success-soft px-4 py-2 text-xs font-bold text-[#135F38]">
              🔓 Level {nextLevel} ({FACES[LEVEL_ORDER[nextLevel - 1]].label}) terbuka!
            </p>
          )}
          {passed && nextLevel > 6 && (
            <p className="mt-3 rounded-xl bg-success-soft px-4 py-2 text-xs font-bold text-[#135F38]">
              🏆 Semua level selesai — Final Challenge menantimu!
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 px-5 pb-8">
          {passed ? (
            nextLevel <= 6 ? (
              <Link href="/home" className="kira-btn kira-btn-ungu w-full">
                Lanjut ke Level {nextLevel} →
              </Link>
            ) : (
              <Link href="/final" className="kira-btn kira-btn-ungu w-full">
                🏆 Ke Final Challenge →
              </Link>
            )
          ) : null}
          <button onClick={retry} className="kira-btn kira-btn-ghost w-full">
            🔁 Coba Lagi
          </button>
        </div>
      </main>
    );
  }

  // ---- Soal ----
  const timerPct = (timeLeft / TIME_PER_QUESTION) * 100;
  return (
    <main className="flex flex-1 flex-col bg-ground">
      {isCorrect && <Confetti count={14} />}
      <div className="flex items-center gap-3 px-4 pt-5">
        <div className="relative grid h-14 w-14 flex-none place-items-center">
          <svg width="56" height="56" className="-rotate-90">
            <circle cx="28" cy="28" r="23" fill="#fff" stroke="#EFE8F0" strokeWidth="5" />
            <circle
              cx="28"
              cy="28"
              r="23"
              fill="none"
              stroke={timeLeft <= 10 ? "#D64550" : "#008080"}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 23}
              strokeDashoffset={2 * Math.PI * 23 * (1 - timerPct / 100)}
              className="transition-all duration-1000 ease-linear"
            />
          </svg>
          <span
            className={`absolute font-[family-name:var(--font-display)] text-base font-extrabold ${
              timeLeft <= 10 ? "text-danger" : "text-teal"
            }`}
          >
            {timeLeft}
          </span>
        </div>
        <div className="flex-1">
          <h1 className="font-[family-name:var(--font-display)] text-[15px] font-bold text-ink">
            Quiz — {data.label}
          </h1>
          <p className="text-[11px] text-muted">
            Soal {qIndex + 1} dari {data.quizzes.length} · benar semua = ⭐⭐⭐
          </p>
        </div>
      </div>

      {/* Progress per soal */}
      <div className="mt-2.5 flex gap-1.5 px-4">
        {data.quizzes.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${
              i < qIndex ? "bg-ungu" : i === qIndex ? "bg-teal" : "bg-[#EFE8F0]"
            }`}
          />
        ))}
      </div>

      <div className="kira-card mx-4 mt-4 p-4">
        <span className="font-[family-name:var(--font-display)] text-[10px] font-bold tracking-[0.13em] text-ungu">
          SOAL {qIndex + 1}
        </span>
        <p className="mt-1 font-[family-name:var(--font-display)] text-[15px] font-bold leading-snug text-ink">
          {quiz.question}
        </p>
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
              className={`flex items-center gap-2.5 rounded-2xl border-[1.5px] px-3.5 py-3 text-left font-[family-name:var(--font-mono)] text-[12.5px] transition-colors ${
                showCorrect
                  ? "border-success bg-success-soft"
                  : showWrong
                    ? "border-danger bg-[#FCE9EA]"
                    : "border-line bg-surface"
              }`}
            >
              <span
                className={`grid h-6 w-6 flex-none place-items-center rounded-lg font-[family-name:var(--font-display)] text-xs font-bold ${
                  showCorrect
                    ? "bg-success text-white"
                    : showWrong
                      ? "bg-danger text-white"
                      : "bg-[#F3EDF4] text-muted"
                }`}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1 text-ink">{opt}</span>
              {showCorrect && <span className="font-bold text-success">✓</span>}
              {showWrong && <span className="font-bold text-danger">✗</span>}
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={`mx-4 mt-3 rounded-2xl px-3.5 py-2.5 text-xs font-bold ${
            isCorrect ? "bg-success-soft text-[#135F38]" : "bg-warn-soft text-[#8a5c00]"
          }`}
        >
          {isCorrect
            ? "🎉 Benar! Kamu makin paham."
            : selected === -1
              ? `⏱️ Waktu habis! Jawaban yang benar: ${quiz.options[quiz.correct]}.`
              : `❌ Belum tepat. Jawaban yang benar: ${quiz.options[quiz.correct]}. Nggak apa-apa, dari salah kita belajar!`}
        </div>
      )}

      <div className="mt-auto px-4 pb-7 pt-4">
        <button
          onClick={next}
          disabled={!answered}
          className="kira-btn kira-btn-ungu w-full"
        >
          {qIndex + 1 >= data.quizzes.length ? "Lihat Hasil →" : "Soal berikutnya →"}
        </button>
      </div>
    </main>
  );
}
