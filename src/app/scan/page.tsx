"use client";

// Scan 6 sisi cube. Kamera + overlay grid 3x3; identifikasi tile dilakukan manual
// (dropdown per tile) — pipeline template matching bisa dicolok belakangan di
// lib/templateMatcher saat 54 foto template tersedia. Ada jalur cepat "pakai
// scramble acak" untuk demo tanpa cube fisik.

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FACES, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import { useCubeStore } from "@/store/useCubeStore";
import AppBar from "@/components/ui/AppBar";

const FACE_LABEL: Record<FaceKey, string> = {
  front: "DEPAN",
  back: "BELAKANG",
  right: "KANAN",
  left: "KIRI",
  top: "ATAS",
  bottom: "BAWAH",
};

export default function ScanPage() {
  const router = useRouter();
  const { scan, setTile, setScanProgress, resetScan } = useCubeStore();
  const [faceIdx, setFaceIdx] = useState(0);
  const [cameraOk, setCameraOk] = useState<boolean | null>(null);
  const [captured, setCaptured] = useState(false);
  const [editingTile, setEditingTile] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const face = LEVEL_ORDER[faceIdx];

  // Kamera
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraOk(true);
      } catch {
        setCameraOk(false);
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const confirmFace = useCallback(() => {
    setCaptured(false);
    setEditingTile(null);
    if (faceIdx + 1 >= 6) {
      setScanProgress(6);
      router.push("/verify");
    } else {
      setFaceIdx(faceIdx + 1);
      setScanProgress(faceIdx + 1);
    }
  }, [faceIdx, router, setScanProgress]);

  return (
    <main className="flex flex-1 flex-col bg-[#14121C] text-white">
      <AppBar
        dark
        title="Scan Rubik-mu"
        pill={`Sisi ${faceIdx + 1}/6`}
        pillClass="bg-white/10 text-[#7FDBDB]"
        onBack={() => router.push("/home")}
      />

      <div className="relative flex flex-1 flex-col items-center justify-center gap-4 overflow-hidden bg-[#1A1725] px-5">
        {cameraOk && (
          <video
            ref={videoRef}
            playsInline
            muted
            className="absolute inset-0 h-full w-full object-cover opacity-70"
          />
        )}

        <div className="relative z-10 rounded-xl border border-white/15 bg-white/10 px-4 py-2 font-[family-name:var(--font-display)] text-xs font-semibold backdrop-blur">
          📷 Arahkan ke sisi <b className="text-[#3FDBDB]">{FACE_LABEL[face]}</b> — tengahnya
          tile {FACES[face].label}
        </div>

        {/* Overlay grid 3x3: sebelum capture = bingkai; sesudah = tile hasil identifikasi */}
        <div className="relative z-10 rounded-md outline outline-[3.5px] outline-[#3FDBDB] shadow-[0_0_26px_rgba(63,219,219,.45)]">
          {/* bracket sudut viewfinder */}
          <span aria-hidden className="absolute -left-3 -top-3 h-7 w-7 rounded-tl-lg border-l-4 border-t-4 border-[#3FDBDB]" />
          <span aria-hidden className="absolute -right-3 -top-3 h-7 w-7 rounded-tr-lg border-r-4 border-t-4 border-[#3FDBDB]" />
          <span aria-hidden className="absolute -bottom-3 -left-3 h-7 w-7 rounded-bl-lg border-b-4 border-l-4 border-[#3FDBDB]" />
          <span aria-hidden className="absolute -bottom-3 -right-3 h-7 w-7 rounded-br-lg border-b-4 border-r-4 border-[#3FDBDB]" />
          <div className="grid grid-cols-3">
            {scan[face].map((home, i) => (
              <button
                key={i}
                disabled={!captured || i === 4}
                onClick={() => setEditingTile(editingTile === i ? null : i)}
                className={`grid h-[60px] w-[60px] place-items-center border-[1.5px] border-dashed border-white/40 font-[family-name:var(--font-mono)] text-[8px] leading-none ${
                  captured ? "border-solid" : ""
                } ${editingTile === i ? "ring-2 ring-ungu" : ""}`}
                style={
                  captured
                    ? {
                        background: FACES[home].color,
                        color: ["front", "back"].includes(home) ? "#333" : "#fff",
                      }
                    : undefined
                }
              >
                {captured ? FACES[home].tiles[i].text : ""}
              </button>
            ))}
          </div>
          {!captured && (
            <div className="animate-scanline absolute left-1 right-1 h-[3px] rounded bg-gradient-to-r from-transparent via-[#3FDBDB] to-transparent" />
          )}
        </div>

        {/* Dropdown koreksi tile */}
        {captured && editingTile !== null && (
          <div className="z-20 w-full max-w-xs rounded-2xl bg-[#221E2B] p-3 shadow-xl">
            <p className="mb-2 font-[family-name:var(--font-display)] text-xs font-bold text-white/80">
              Tile #{editingTile + 1} berasal dari sisi:
            </p>
            <div className="grid grid-cols-3 gap-2">
              {LEVEL_ORDER.map((f) => (
                <button
                  key={f}
                  onClick={() => {
                    setTile(face, editingTile, f);
                    setEditingTile(null);
                  }}
                  className="rounded-lg px-2 py-1.5 font-[family-name:var(--font-display)] text-[10px] font-bold"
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

        <p className="z-10 max-w-[240px] text-center text-[11px] text-white/50">
          {cameraOk === false
            ? "Kamera tidak tersedia — pakai mode manual: tap Capture lalu koreksi tiap tile."
            : captured
              ? "Tap tile yang salah untuk koreksi, lalu konfirmasi."
              : "Pastikan cahaya cukup dan 9 tile masuk bingkai."}
        </p>
      </div>

      <div className="flex items-center justify-center gap-8 bg-[#14121C] px-6 py-5">
        <button
          onClick={() => {
            resetScan();
            setFaceIdx(0);
            setCaptured(false);
          }}
          className="w-16 text-center font-[family-name:var(--font-display)] text-[11px] font-semibold text-white/50"
        >
          ↺ Ulangi
        </button>
        {!captured ? (
          <button
            onClick={() => setCaptured(true)}
            aria-label="Capture"
            className="grid h-16 w-16 place-items-center rounded-full border-4 border-white"
          >
            <span className="h-11 w-11 rounded-full bg-ungu shadow-[0_0_18px_rgba(201,95,201,.6)]" />
          </button>
        ) : (
          <button onClick={confirmFace} className="kira-btn kira-btn-teal">
            {faceIdx + 1 >= 6 ? "Selesai — Verifikasi ✓" : "Konfirmasi ✓"}
          </button>
        )}
        <button
          onClick={() => router.push("/verify?demo=1")}
          className="w-16 text-center font-[family-name:var(--font-display)] text-[11px] font-semibold text-white/50"
        >
          🎲 Demo acak
        </button>
      </div>
    </main>
  );
}
