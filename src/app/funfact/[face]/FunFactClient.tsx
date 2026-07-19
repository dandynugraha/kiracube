"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FACES, FUN_FACTS, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import { useGameStore } from "@/store/useGameStore";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";

export default function FunFactClient({ face }: { face: FaceKey }) {
  const router = useRouter();
  const data = FACES[face];
  const ff = FUN_FACTS[face];
  const level = LEVEL_ORDER.indexOf(face) + 1;
  const markFunfactRead = useGameStore((s) => s.markFunfactRead);

  useEffect(() => {
    markFunfactRead(face); // badge Explorer
  }, [face, markFunfactRead]);

  return (
    <main className="flex flex-1 flex-col bg-ground pb-6">
      <AppBar
        title={`Fun fact · ${data.label}`}
        onBack={() => router.push(`/playground?face=${face}`)}
      />

      <div className="flex flex-1 flex-col gap-3 px-4">
        {/* Fakta utama */}
        <div className="overflow-hidden rounded-2xl bg-[#17171C] p-5 text-white">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#C9A0CF]">
            <Icon name="sparkle" className="h-4 w-4" />
            Tahukah kamu?
          </p>
          <p className="mt-2 text-[17px] font-semibold leading-relaxed">{ff.fact}</p>
        </div>

        {/* Dunia nyata */}
        <div className="card">
          <p className="px-4 pb-1 pt-3.5 text-[11px] font-semibold uppercase tracking-wide text-teal">
            Dipakai di dunia nyata
          </p>
          {ff.useCases.map((uc, i) => (
            <div key={i} className="list-row">
              <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-teal-soft text-teal">
                <Icon name="code" className="h-4.5 w-4.5" />
              </span>
              <span className="text-[13.5px] font-medium leading-snug text-label">{uc.text}</span>
            </div>
          ))}
        </div>

        {/* Placeholder video */}
        <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#D1D1D6] py-5 text-secondary">
          <Icon name="play" className="h-5 w-5" />
          <span className="text-[13px] font-medium">Video penjelasan segera hadir</span>
        </div>
      </div>

      <div className="px-4 pt-3">
        <Link href={`/quiz/${level}`} className="btn btn-primary w-full">
          Mulai quiz
        </Link>
      </div>
    </main>
  );
}
