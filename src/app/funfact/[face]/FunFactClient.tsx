"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FACES, FUN_FACTS, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import { useGameStore } from "@/store/useGameStore";
import AppBar from "@/components/ui/AppBar";

export default function FunFactClient({ face }: { face: FaceKey }) {
  const router = useRouter();
  const data = FACES[face];
  const ff = FUN_FACTS[face];
  const level = LEVEL_ORDER.indexOf(face) + 1;
  const markFunfactRead = useGameStore((s) => s.markFunfactRead);

  // Badge Explorer: tandai fun fact ini sudah dibaca
  useEffect(() => {
    markFunfactRead(face);
  }, [face, markFunfactRead]);

  return (
    <main className="flex flex-1 flex-col bg-ground pb-5">
      <AppBar
        title={`Fun Fact — ${data.label}`}
        pill={`Level ${level}`}
        pillClass="bg-teal-soft text-teal-deep"
        onBack={() => router.push(`/playground?face=${face}`)}
      />

      <div className="flex flex-1 flex-col gap-3 px-4">
        <div
          className="flex flex-col gap-1.5 rounded-3xl p-4 text-white"
          style={{ background: "linear-gradient(140deg, #800080, #4B2470)" }}
        >
          <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-[#E2A3E2]">
            💡 TAU NGGAK?
          </span>
          <p className="text-sm font-bold leading-relaxed">{ff.fact}</p>
        </div>

        <div className="kira-card flex flex-col gap-2.5 p-4">
          <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-teal-deep">
            🌍 DI DUNIA NYATA
          </span>
          {ff.useCases.map((uc, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 flex-none place-items-center rounded-xl bg-teal-soft text-sm">
                {uc.emoji}
              </span>
              <span className="text-xs font-semibold text-ink">{uc.text}</span>
            </div>
          ))}
        </div>

        {/* Placeholder video — link YouTube diisi nanti */}
        <div className="grid place-items-center gap-1 rounded-3xl border-2 border-dashed border-line bg-surface py-6 text-center">
          <span className="text-2xl">🎥</span>
          <span className="font-[family-name:var(--font-display)] text-xs font-bold text-muted">
            Video penjelasan segera hadir
          </span>
        </div>
      </div>

      <div className="px-4 pt-3">
        <Link href={`/quiz/${level}`} className="kira-btn kira-btn-ungu w-full">
          Mulai Quiz →
        </Link>
      </div>
    </main>
  );
}
