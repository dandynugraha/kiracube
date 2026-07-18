"use client";

// Verify — tampilkan cube net hasil scan, user koreksi, validasi, lalu solve.
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FACES, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import { useCubeStore } from "@/store/useCubeStore";
import { validateScan, faceletsFromScan, randomScramble } from "@/lib/solver";
import CubeNet from "@/components/cube/CubeNet";
import AppBar from "@/components/ui/AppBar";

function VerifyInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { scan, setTile } = useCubeStore();
  const [editing, setEditing] = useState<{ face: FaceKey; index: number } | null>(null);
  const [demoFacelets, setDemoFacelets] = useState<string | null>(null);
  const isDemo = params.get("demo") === "1";

  // Mode demo: pakai scramble acak yang pasti valid & solvable
  useEffect(() => {
    if (isDemo) {
      randomScramble(10).then(({ facelets }) => setDemoFacelets(facelets));
    }
  }, [isDemo]);

  const error = useMemo(() => (isDemo ? null : validateScan(scan)), [scan, isDemo]);

  const goSolve = () => {
    const facelets = isDemo && demoFacelets ? demoFacelets : faceletsFromScan(scan);
    sessionStorage.setItem("kira-facelets", facelets);
    router.push("/solve");
  };

  return (
    <main className="flex flex-1 flex-col bg-ground pb-6">
      <AppBar
        title="Verifikasi Hasil Scan"
        pill={isDemo ? "🎲 Demo" : "6/6 sisi"}
        onBack={() => router.push("/scan")}
      />

      {isDemo ? (
        <div className="mx-4 mt-2 rounded-2xl bg-teal-soft p-4 text-sm text-teal-deep">
          Mode demo aktif: cube diacak {demoFacelets ? "✓ siap" : "…"} — kamu tetap merasakan
          alur solve lengkap tanpa cube fisik.
        </div>
      ) : (
        <>
          <p className="px-5 pt-1 text-xs text-muted">
            Tap tile mana pun yang salah untuk koreksi. Tile tengah tiap sisi terkunci.
          </p>
          <div className="mx-2 mt-2">
            <CubeNet
              scan={scan}
              onTileTap={(face, index) => setEditing({ face, index })}
            />
          </div>
        </>
      )}

      {editing && (
        <div className="kira-card mx-4 mt-2 p-4">
          <p className="mb-2 font-[family-name:var(--font-display)] text-xs font-bold text-ink">
            Sisi {editing.face} · tile #{editing.index + 1} — pilih sisi asal:
          </p>
          <div className="grid grid-cols-3 gap-2">
            {LEVEL_ORDER.map((f) => (
              <button
                key={f}
                onClick={() => {
                  setTile(editing.face, editing.index, f);
                  setEditing(null);
                }}
                className="rounded-lg px-2 py-2 font-[family-name:var(--font-display)] text-[11px] font-bold"
                style={{
                  background: FACES[f].color,
                  color: ["front", "back"].includes(f) ? "#333" : "#fff",
                }}
              >
                {FACES[f].concept}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && !isDemo && (
        <div className="mx-4 mt-3 rounded-2xl bg-warn-soft px-4 py-3 text-xs font-semibold text-[#8a5c00]">
          ⚠️ {error}
        </div>
      )}

      <div className="mt-auto px-4 pt-4">
        <button
          onClick={goSolve}
          disabled={(!isDemo && !!error) || (isDemo && !demoFacelets)}
          className="kira-btn kira-btn-ungu w-full text-base"
        >
          Solve! 🚀
        </button>
      </div>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyInner />
    </Suspense>
  );
}
