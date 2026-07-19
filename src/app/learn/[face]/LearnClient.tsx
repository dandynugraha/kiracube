"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FACES, FACE_TAGLINE, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";

function CodeProgram({ program }: { program: string }) {
  const lines = program.split("\n");
  return (
    <pre className="overflow-x-auto rounded-2xl bg-code-bg p-4 font-[family-name:var(--font-mono)] text-[12px] leading-relaxed text-[#D6D6DE]">
      {lines.map((ln, i) => (
        <div key={i}>
          <span className="mr-3.5 inline-block w-3 select-none text-right text-[#4A4A55]">
            {i + 1}
          </span>
          {ln}
        </div>
      ))}
    </pre>
  );
}

export default function LearnClient({ face }: { face: FaceKey }) {
  const router = useRouter();
  const data = FACES[face];
  const level = LEVEL_ORDER.indexOf(face) + 1;

  return (
    <main className="flex flex-1 flex-col bg-ground pb-6">
      <AppBar
        title="Pelajari"
        right={<span className="tag bg-fillgray text-secondary">Level {level}</span>}
        onBack={() => router.push("/home")}
      />

      <div className="flex flex-col gap-3 px-4">
        {/* Header konsep */}
        <div className="card flex items-center gap-3.5 p-4">
          <span
            className="grid h-12 w-12 flex-none place-items-center rounded-xl font-[family-name:var(--font-mono)] text-[13px] font-bold text-white"
            style={{ background: "#17171C" }}
          >
            {data.concept.slice(0, 3)}
          </span>
          <div className="flex-1">
            <h2 className="text-[19px] font-bold tracking-tight text-label">{data.label}</h2>
            <p className="text-[12.5px] text-secondary">{FACE_TAGLINE[face]}</p>
          </div>
          <span
            className="h-3 w-3 flex-none rounded-full"
            style={{ background: data.color, outline: "1px solid rgba(0,0,0,.12)" }}
            title={`sisi ${face}`}
          />
        </div>

        {/* Tile kode di cube */}
        <p className="section-label">Kode di Rubik-mu</p>
        <div className="mx-auto grid grid-cols-3 gap-1.5 rounded-2xl bg-[#17171C] p-2">
          {data.tiles.map((tile, i) => (
            <div
              key={i}
              className="grid h-[56px] w-[92px] place-items-center rounded-lg bg-white/[0.06] font-[family-name:var(--font-mono)] text-[11px]"
              style={{ color: tile.syntaxColor }}
            >
              {tile.text}
            </div>
          ))}
        </div>

        <p className="section-label">Program lengkap</p>
        <CodeProgram program={data.program} />

        <p className="section-label">Output</p>
        <pre className="overflow-x-auto rounded-2xl bg-out-bg p-4 font-[family-name:var(--font-mono)] text-[12px] leading-relaxed text-[#7EE2A8]">
          {data.output}
        </pre>

        <div className="card flex gap-3 p-4">
          <Icon name="sparkle" className="h-5 w-5 flex-none text-accent" />
          <p className="text-[13.5px] leading-relaxed text-label">{data.explanation}</p>
        </div>

        {/* Placeholder video */}
        <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#D1D1D6] py-5 text-secondary">
          <Icon name="play" className="h-5 w-5" />
          <span className="text-[13px] font-medium">Video penjelasan segera hadir</span>
        </div>
      </div>

      <div className="mt-auto flex gap-2.5 px-4 pt-4">
        <Link href={`/playground?face=${face}`} className="btn btn-teal flex-1">
          Coba di playground
        </Link>
        <Link href={`/quiz/${level}`} className="btn btn-secondary flex-1">
          Langsung quiz
        </Link>
      </div>
    </main>
  );
}
