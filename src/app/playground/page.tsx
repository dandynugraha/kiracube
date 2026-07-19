"use client";

// Playground — editor Python (Pyodide worker, timeout) dengan chrome ala IDE.
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FACES, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import { runPython, warmupPyodide } from "@/lib/pyodide";
import { useGameStore } from "@/store/useGameStore";
import AppBar from "@/components/ui/AppBar";
import BottomNav from "@/components/ui/BottomNav";
import Icon from "@/components/ui/Icon";

function PlaygroundInner() {
  const router = useRouter();
  const params = useSearchParams();
  const faceParam = params.get("face");
  const face: FaceKey = faceParam && faceParam in FACES ? (faceParam as FaceKey) : "front";
  const data = FACES[face];

  const [code, setCode] = useState(data.program);
  const [output, setOutput] = useState<string | null>(null);
  const [status, setStatus] = useState<"warming" | "ready" | "running">("warming");
  const [runOk, setRunOk] = useState(true);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const [prevFace, setPrevFace] = useState(face);
  if (prevFace !== face) {
    setPrevFace(face);
    setCode(FACES[face].program);
    setOutput(null);
  }

  useEffect(() => {
    warmupPyodide(() => setStatus("ready"));
  }, []);

  const run = async () => {
    if (status !== "ready") return;
    setStatus("running");
    setOutput(null);
    const res = await runPython(code);
    setOutput(res.output);
    setRunOk(res.ok);
    setStatus("ready");
    useGameStore.getState().incPlaygroundRuns();
  };

  const lines = code.split("\n").length;

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <AppBar
        title="Playground"
        right={
          <span className={`tag ${status === "ready" ? "bg-green-soft text-green" : "bg-fillgray text-secondary"}`}>
            {status === "ready" ? "Python siap" : status === "running" ? "Menjalankan…" : "Memuat…"}
          </span>
        }
        onBack={() => router.push("/home")}
      />

      <div className="flex flex-1 flex-col gap-3 px-4 pb-3">
        {/* Tantangan */}
        <button
          onClick={() => setChallengeIdx((challengeIdx + 1) % data.challenges.length)}
          className="card flex items-center gap-3 p-3.5 text-left"
        >
          <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-accent-soft text-accent">
            <Icon name="target" className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-secondary">
              Tantangan · ketuk untuk ganti
            </span>
            <span className="text-[13.5px] font-medium leading-snug text-label">
              {data.challenges[challengeIdx]}
            </span>
          </span>
        </button>

        {/* Editor + chrome */}
        <div className="overflow-hidden rounded-2xl shadow-[0_8px_24px_rgba(16,16,20,0.18)]">
          <div className="flex items-center gap-2 bg-code-chrome px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
            <span className="flex-1 pl-1.5 font-[family-name:var(--font-mono)] text-[11px] text-[#6E6E7A]">
              main.py
            </span>
            <span className="font-[family-name:var(--font-mono)] text-[10px] text-[#4A4A55]">
              {data.concept.toLowerCase()}
            </span>
          </div>
          <div className="flex bg-code-bg">
            <pre aria-hidden className="select-none py-3.5 pl-3.5 text-right font-[family-name:var(--font-mono)] text-[12.5px] leading-[1.7] text-[#4A4A55]">
              {Array.from({ length: lines }, (_, i) => i + 1).join("\n")}
            </pre>
            <textarea
              ref={editorRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              rows={Math.max(6, lines + 1)}
              className="w-full resize-none bg-transparent p-3.5 font-[family-name:var(--font-mono)] text-[12.5px] leading-[1.7] text-[#E8E8F0] outline-none"
              aria-label="Editor kode Python"
            />
          </div>
          <div className="flex items-center justify-between bg-code-chrome px-3.5 py-2.5">
            <button
              onClick={run}
              disabled={status !== "ready"}
              className="btn btn-teal gap-1.5 px-5 py-2 text-[14px]"
            >
              <Icon name="play" className="h-4 w-4" filled />
              Jalankan
            </button>
            <button
              onClick={() => {
                setCode(data.program);
                setOutput(null);
              }}
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#8A8A96]"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>

        {status === "warming" && (
          <p className="text-center text-[12px] text-secondary">
            Memuat Python interpreter — sekitar 5–10 detik saat pertama kali.
          </p>
        )}

        {output !== null && (
          <>
            <p className="section-label">Output</p>
            <pre
              className={`overflow-x-auto rounded-2xl p-4 font-[family-name:var(--font-mono)] text-[12px] leading-relaxed ${
                runOk ? "bg-out-bg text-[#7EE2A8]" : "bg-[#2A1215] text-[#F0A0A8]"
              }`}
            >
              {output}
            </pre>
            {runOk && (
              <p className="rounded-xl bg-green-soft px-4 py-2.5 text-[13px] font-medium text-green">
                Kode kamu jalan. Coba utak-atik lagi, atau lanjut ke fun fact.
              </p>
            )}
          </>
        )}
      </div>

      <div className="flex gap-2.5 px-4 pb-2">
        <Link href={`/learn/${face}`} className="btn btn-secondary flex-1 text-[14px]">
          Kembali
        </Link>
        <Link href={`/funfact/${face}`} className="btn btn-primary flex-[2] text-[14px]">
          Lanjut: fun fact
        </Link>
      </div>
      <p className="pb-2 text-center text-[11px] text-tertiary">
        Solve → Playground → Fun fact → Quiz ·{" "}
        <Link href={`/quiz/${LEVEL_ORDER.indexOf(face) + 1}`} className="font-semibold text-accent">
          langsung quiz
        </Link>
      </p>
      <BottomNav />
    </main>
  );
}

export default function PlaygroundPage() {
  return (
    <Suspense>
      <PlaygroundInner />
    </Suspense>
  );
}
