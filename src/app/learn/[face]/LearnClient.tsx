"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FACES,
  FACE_BANNER,
  FACE_TAGLINE,
  LEVEL_ORDER,
  type FaceKey,
} from "@/lib/constants";
import AppBar from "@/components/ui/AppBar";

function CodeProgram({ program }: { program: string }) {
  const lines = program.split("\n");
  return (
    <pre className="overflow-x-auto rounded-2xl bg-code-bg p-3.5 font-[family-name:var(--font-mono)] text-[11.5px] leading-relaxed text-[#D4D4D4]">
      {lines.map((ln, i) => (
        <div key={i}>
          <span className="mr-3 select-none text-[#4E4960]">{i + 1}</span>
          {ln}
        </div>
      ))}
    </pre>
  );
}

export default function LearnClient({ face }: { face: FaceKey }) {
  const router = useRouter();
  const data = FACES[face];
  const banner = FACE_BANNER[face];
  const level = LEVEL_ORDER.indexOf(face) + 1;

  return (
    <main className="flex flex-1 flex-col bg-ground pb-5">
      <AppBar
        title="Learn"
        pill={`Level ${level}`}
        pillClass="bg-teal-soft text-teal-deep"
        onBack={() => router.push("/home")}
      />

      <div className="flex flex-col gap-2.5 px-4">
        {/* Banner konsep dengan warna sisi */}
        <div
          className="flex items-center gap-3 rounded-3xl p-3.5"
          style={{
            background: `linear-gradient(115deg, ${banner.from}, ${banner.to})`,
            boxShadow: `0 8px 20px ${banner.to}55`,
          }}
        >
          <span className="grid h-11 w-11 flex-none -rotate-6 place-items-center rounded-2xl bg-white/15 text-xl">
            {banner.icon}
          </span>
          <div className="flex-1">
            <h2
              className="font-[family-name:var(--font-display)] text-lg font-extrabold leading-tight"
              style={{ color: banner.text }}
            >
              {data.label}
            </h2>
            <p className="text-[10.5px] font-semibold" style={{ color: banner.sub }}>
              {FACE_TAGLINE[face]}
            </p>
          </div>
          <span
            className="rounded-lg px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px]"
            style={{ color: banner.text, background: "rgba(255,255,255,.18)" }}
          >
            {data.concept}
          </span>
        </div>
        <span className="font-[family-name:var(--font-display)] text-[10px] font-bold tracking-[0.12em] text-muted">
          KODE DI RUBIK-MU
        </span>
        <div
          className="mx-auto grid grid-cols-3 gap-1.5 rounded-2xl p-2"
          style={{ background: data.color }}
        >
          {data.tiles.map((tile, i) => (
            <div
              key={i}
              className="grid h-[58px] w-[78px] place-items-center rounded-lg bg-[#23202E] font-[family-name:var(--font-mono)] text-[10.5px]"
              style={{ color: tile.syntaxColor }}
            >
              {tile.text}
            </div>
          ))}
        </div>

        <span className="mt-1 font-[family-name:var(--font-display)] text-[10px] font-bold tracking-[0.12em] text-muted">
          PROGRAM LENGKAP
        </span>
        <CodeProgram program={data.program} />

        <span className="mt-1 font-[family-name:var(--font-display)] text-[10px] font-bold tracking-[0.12em] text-muted">
          OUTPUT
        </span>
        <pre className="overflow-x-auto rounded-xl bg-out-bg p-3 font-[family-name:var(--font-mono)] text-[11px] leading-relaxed text-[#7EE2A8]">
          {data.output}
        </pre>

        <div className="flex gap-2.5 rounded-2xl bg-teal-soft p-3.5 text-xs leading-relaxed text-[#114D4D]">
          <span className="text-base">💡</span>
          <span>{data.explanation}</span>
        </div>

        {/* Placeholder video pembelajaran — user akan isi link YouTube */}
        <div className="grid h-36 place-items-center rounded-2xl border-2 border-dashed border-line bg-surface text-center">
          <div>
            <p className="text-2xl">🎬</p>
            <p className="font-[family-name:var(--font-display)] text-xs font-bold text-muted">
              Video pembelajaran segera hadir
            </p>
          </div>
        </div>
      </div>

      <div className="mt-auto flex gap-2.5 px-4 pt-4">
        <Link href={`/playground?face=${face}`} className="kira-btn kira-btn-teal flex-1 text-[13px]">
          Coba di Playground
        </Link>
        <Link href={`/quiz/${level}`} className="kira-btn kira-btn-ungu flex-1 text-[13px]">
          Mulai Quiz →
        </Link>
      </div>
    </main>
  );
}
