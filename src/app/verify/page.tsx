"use client";

// Verify — cube net kode, koreksi per tile, validasi 54 tile, lalu solve.
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FACES, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import { useCubeStore } from "@/store/useCubeStore";
import { validateScan, faceletsFromScan, randomScramble } from "@/lib/solver";
import CubeNet from "@/components/cube/CubeNet";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";

function VerifyInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { scan, setTile } = useCubeStore();
  const [editing, setEditing] = useState<{ face: FaceKey; index: number } | null>(null);
  const [demoFacelets, setDemoFacelets] = useState<string | null>(null);
  const isDemo = params.get("demo") === "1";

  useEffect(() => {
    if (isDemo) randomScramble(10).then(({ facelets }) => setDemoFacelets(facelets));
  }, [isDemo]);

  const error = useMemo(() => (isDemo ? null : validateScan(scan)), [scan, isDemo]);

  const goSolve = () => {
    const facelets = isDemo && demoFacelets ? demoFacelets : faceletsFromScan(scan);
    sessionStorage.setItem("kira-facelets", facelets);
    router.push("/solve");
  };

  return (
    <main className="flex flex-1 flex-col bg-ground pb-8">
      <AppBar title="Verifikasi hasil scan" onBack={() => router.push("/scan")} />

      {isDemo ? (
        <div className="card mx-4 mt-2 flex items-center gap-3 p-4">
          <Icon name="sparkle" className="h-5 w-5 flex-none text-teal" />
          <p className="text-[13px] leading-snug text-secondary">
            Mode demo aktif — cube diacak {demoFacelets ? "dan siap disolve" : "sebentar…"}.
            Kamu tetap merasakan alur solve lengkap tanpa cube fisik.
          </p>
        </div>
      ) : (
        <>
          <p className="px-5 pt-1 text-[13px] text-secondary">
            Ketuk tile mana pun untuk koreksi. Tile tengah tiap sisi terkunci.
          </p>
          <div className="mx-2 mt-2">
            <CubeNet scan={scan} onTileTap={(face, index) => setEditing({ face, index })} />
          </div>
        </>
      )}

      {editing && (
        <div className="card mx-4 mt-2 overflow-hidden">
          <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-secondary">
            Sisi {editing.face} · tile #{editing.index + 1} — kode ini milik sisi:
          </p>
          {LEVEL_ORDER.map((f) => (
            <button
              key={f}
              onClick={() => {
                setTile(editing.face, editing.index, f);
                setEditing(null);
              }}
              className="list-row w-full text-left"
            >
              <span
                className="h-2.5 w-2.5 flex-none rounded-full"
                style={{ background: FACES[f].color, outline: "1px solid rgba(0,0,0,.15)" }}
              />
              <span className="flex-1">
                <span className="block text-[14px] font-medium text-label">{FACES[f].label}</span>
                <span className="font-[family-name:var(--font-mono)] text-[11px] text-secondary">
                  {FACES[f].tiles[editing.index].text}
                </span>
              </span>
              {scan[editing.face][editing.index] === f && (
                <Icon name="check" className="h-4.5 w-4.5 text-accent" strokeWidth={2.4} />
              )}
            </button>
          ))}
        </div>
      )}

      {error && !isDemo && (
        <p className="mx-4 mt-3 rounded-xl bg-amber-soft px-4 py-3 text-[13px] font-medium text-[#8a5c00]">
          {error}
        </p>
      )}

      <div className="mt-auto flex gap-2.5 px-4 pt-4">
        <button onClick={() => router.push("/scan")} className="btn btn-secondary flex-1">
          Scan ulang
        </button>
        <button
          onClick={goSolve}
          disabled={(!isDemo && !!error) || (isDemo && !demoFacelets)}
          className="btn btn-primary flex-[2]"
        >
          Solve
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
