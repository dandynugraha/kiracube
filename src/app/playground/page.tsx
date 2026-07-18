"use client";

// Playground — editor Python + eksekusi via Pyodide (Web Worker, timeout 8s).
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FACES, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import { runPython, warmupPyodide } from "@/lib/pyodide";
import { useGameStore } from "@/store/useGameStore";
import AppBar from "@/components/ui/AppBar";
import BottomNav from "@/components/ui/BottomNav";

function PlaygroundInner() {
  const router = useRouter();
  const params = useSearchParams();
  const faceParam = params.get("face");
  const face: FaceKey =
    faceParam && faceParam in FACES ? (faceParam as FaceKey) : "front";
  const data = FACES[face];

  const [code, setCode] = useState(data.program);
  const [output, setOutput] = useState<string | null>(null);
  const [status, setStatus] = useState<"warming" | "ready" | "running">("warming");
  const [runOk, setRunOk] = useState(true);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  // Reset editor saat pindah sisi (pola derived-state saat render)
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
    if (status === "running") return;
    setStatus("running");
    setOutput(null);
    const res = await runPython(code);
    setOutput(res.output);
    setRunOk(res.ok);
    setStatus("ready");
    useGameStore.getState().incPlaygroundRuns(); // badge Code Ninja
  };

  const lines = code.split("\n").length;

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <AppBar
        title="Playground"
        pill={
          status === "ready"
            ? "🐍 Python siap"
            : status === "running"
              ? "⚙️ Menjalankan…"
              : "⏳ Memuat Python…"
        }
        onBack={() => router.push("/home")}
      />

      <div className="flex flex-1 flex-col gap-2.5 px-4 pb-3">
        <button
          onClick={() => setChallengeIdx((challengeIdx + 1) % data.challenges.length)}
          className="rounded-2xl border-[1.5px] border-dashed border-[#C990C9] bg-ungu-soft px-3.5 py-2.5 text-left text-xs font-bold text-ungu-deep"
        >
          🎯 Tantangan: {data.challenges[challengeIdx]}{" "}
          <span className="font-normal opacity-60">(tap untuk ganti)</span>
        </button>

        {/* Chrome bar editor ala IDE */}
        <div className="flex items-center gap-2 rounded-t-2xl bg-code-bg2 px-3.5 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
          <span className="flex-1 pl-1 font-[family-name:var(--font-mono)] text-[10px] text-[#8F87A0]">
            main.py
          </span>
          <span className="text-[11px]">🐍</span>
        </div>

        {/* Editor */}
        <div className="-mt-2.5 flex overflow-hidden bg-code-bg">
          <pre
            aria-hidden
            className="select-none py-3 pl-3 text-right font-[family-name:var(--font-mono)] text-[12px] leading-[1.65] text-[#4E4960]"
          >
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
            className="w-full resize-none bg-transparent p-3 font-[family-name:var(--font-mono)] text-[12px] leading-[1.65] text-[#E8E6F0] outline-none"
            aria-label="Editor kode Python"
          />
        </div>
        <div className="-mt-2.5 flex items-center justify-between rounded-b-2xl bg-code-bg2 px-3 py-2">
          <button
            onClick={run}
            disabled={status !== "ready"}
            className="kira-btn kira-btn-teal px-5 py-1.5 text-xs"
          >
            {status === "running" ? "⚙️ Jalan…" : "▶ Jalankan"}
          </button>
          <button
            onClick={() => {
              setCode(data.program);
              setOutput(null);
            }}
            className="font-[family-name:var(--font-display)] text-xs font-semibold text-[#8F87A0]"
          >
            ↺ Reset kode
          </button>
        </div>

        {status === "warming" && (
          <p className="text-center text-[11px] text-muted">
            Memuat Python interpreter (±5-10 detik pertama kali)…
          </p>
        )}

        {output !== null && (
          <>
            <span className="font-[family-name:var(--font-display)] text-[10px] font-bold tracking-[0.12em] text-muted">
              OUTPUT
            </span>
            <pre
              className={`overflow-x-auto rounded-xl p-3 font-[family-name:var(--font-mono)] text-[11.5px] leading-relaxed ${
                runOk ? "bg-out-bg text-[#7EE2A8]" : "bg-[#2A1215] text-[#F0A0A8]"
              }`}
            >
              {output}
            </pre>
            {runOk && (
              <div className="rounded-xl bg-success-soft px-3.5 py-2.5 text-xs font-bold text-[#135F38]">
                🎉 Keren — kode kamu jalan! Coba utak-atik lagi atau lanjut quiz.
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex gap-2.5 px-4 pb-3">
        <Link href={`/learn/${face}`} className="kira-btn kira-btn-ghost flex-1 text-[13px]">
          ‹ Learn
        </Link>
        <Link href={`/funfact/${face}`} className="kira-btn kira-btn-ungu flex-[2] text-[13px]">
          Lanjut → Fun Fact
        </Link>
      </div>
      <p className="pb-2 text-center text-[10px] text-muted">
        Alur level: Solve → Playground → Fun Fact → Quiz{" "}
        <Link href={`/quiz/${LEVEL_ORDER.indexOf(face) + 1}`} className="font-bold text-ungu">
          (langsung quiz)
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
