"use client";

// Scan 6 sisi — UI kamera gelap ala native.
// PENTING: ini Rubik KODE — hasil identifikasi ditampilkan sebagai teks kode
// (chip monospace), warna sisi hanya titik kecil penanda asal.
// Video selalu dirender supaya stream bisa di-attach kapan pun (fix bug kamera).
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FACES, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import { useCubeStore } from "@/store/useCubeStore";
import Icon from "@/components/ui/Icon";

const FACE_LABEL: Record<FaceKey, string> = {
  front: "depan",
  back: "belakang",
  right: "kanan",
  left: "kiri",
  top: "atas",
  bottom: "bawah",
};

export default function ScanPage() {
  const router = useRouter();
  const { scan, setTile, setScanProgress, resetScan } = useCubeStore();
  const [faceIdx, setFaceIdx] = useState(0);
  const [cameraState, setCameraState] = useState<"loading" | "on" | "denied">("loading");
  const [captured, setCaptured] = useState(false);
  const [editingTile, setEditingTile] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const face = LEVEL_ORDER[faceIdx];
  const center = FACES[face].tiles[4].text;

  // Kamera: video SELALU ada di DOM; stream di-attach begitu siap.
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
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        setCameraState("on");
      } catch {
        if (!cancelled) setCameraState("denied");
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
    <main className="flex flex-1 flex-col bg-[#0B0B0F] text-white">
      {/* Nav */}
      <div className="z-20 flex h-12 items-center px-2 pt-3">
        <button
          onClick={() => router.push("/home")}
          aria-label="Tutup"
          className="flex h-10 w-10 items-center justify-center text-white/80"
        >
          <Icon name="x" className="h-5 w-5" strokeWidth={2} />
        </button>
        <div className="flex-1 text-center">
          <p className="text-[15px] font-semibold">Scan Rubik</p>
          <p className="text-[11px] text-white/45">
            Sisi {faceIdx + 1} dari 6 — {FACE_LABEL[face]}
          </p>
        </div>
        <button
          onClick={() => {
            resetScan();
            setFaceIdx(0);
            setCaptured(false);
          }}
          aria-label="Ulangi scan"
          className="flex h-10 w-10 items-center justify-center text-white/60"
        >
          <Icon name="refresh" className="h-5 w-5" />
        </button>
      </div>

      {/* Progress sisi */}
      <div className="z-20 flex justify-center gap-1.5 pb-2">
        {LEVEL_ORDER.map((f, i) => (
          <span
            key={f}
            className={`h-[3px] w-8 rounded-full ${
              i < faceIdx ? "bg-white" : i === faceIdx ? "bg-white/80" : "bg-white/20"
            }`}
          />
        ))}
      </div>

      {/* Viewport kamera */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            cameraState === "on" && !captured ? "opacity-100" : "opacity-0"
          }`}
        />
        {cameraState !== "on" && (
          <div className="absolute inset-0 bg-gradient-to-b from-[#131318] to-[#0B0B0F]" />
        )}
        {captured && <div className="absolute inset-0 bg-[#0B0B0F]/92" />}

        {/* Petunjuk */}
        {!captured && (
          <div className="z-10 mb-5 rounded-full bg-black/55 px-4 py-2 backdrop-blur">
            <p className="text-[13px] font-medium">
              Sisi {FACE_LABEL[face]} — tile tengah{" "}
              <span className="font-[family-name:var(--font-mono)] text-[#8FE3D9]">{center}</span>
            </p>
          </div>
        )}

        {/* Reticle / hasil */}
        {!captured ? (
          <div className="relative z-10 h-[248px] w-[248px]">
            {/* bracket sudut tipis */}
            {[
              "left-0 top-0 border-l-2 border-t-2 rounded-tl-xl",
              "right-0 top-0 border-r-2 border-t-2 rounded-tr-xl",
              "bottom-0 left-0 border-b-2 border-l-2 rounded-bl-xl",
              "bottom-0 right-0 border-b-2 border-r-2 rounded-br-xl",
            ].map((cls) => (
              <span key={cls} className={`absolute h-8 w-8 border-white/90 ${cls}`} />
            ))}
            {/* garis grid hairline */}
            {[1, 2].map((i) => (
              <span key={`h${i}`} className="absolute left-3 right-3 h-px bg-white/30" style={{ top: `${(i * 100) / 3}%` }} />
            ))}
            {[1, 2].map((i) => (
              <span key={`v${i}`} className="absolute bottom-3 top-3 w-px bg-white/30" style={{ left: `${(i * 100) / 3}%` }} />
            ))}
            <span className="animate-scanline absolute left-2 right-2 h-px bg-gradient-to-r from-transparent via-[#8FE3D9] to-transparent" />
          </div>
        ) : (
          <div className="z-10 w-full max-w-[330px] px-3">
            <p className="mb-2.5 text-center text-[13px] font-medium text-white/60">
              Periksa hasil — ketuk tile yang salah
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {scan[face].map((home, i) => (
                <button
                  key={i}
                  disabled={i === 4}
                  onClick={() => setEditingTile(editingTile === i ? null : i)}
                  className={`flex h-[68px] flex-col items-center justify-center gap-1 rounded-xl border font-[family-name:var(--font-mono)] transition-colors ${
                    editingTile === i
                      ? "border-[#8FE3D9] bg-white/12"
                      : "border-white/12 bg-white/[0.06]"
                  } ${i === 4 ? "opacity-90" : ""}`}
                >
                  <span className="text-[11px] leading-none text-white">
                    {FACES[home].tiles[i].text}
                  </span>
                  <span className="flex items-center gap-1">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: FACES[home].color, outline: "1px solid rgba(255,255,255,.25)" }}
                    />
                    <span className="text-[8px] uppercase tracking-wide text-white/40">
                      {FACES[home].concept}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            {/* Picker koreksi: pilih sisi asal berdasarkan KODE */}
            {editingTile !== null && (
              <div className="mt-3 overflow-hidden rounded-2xl bg-[#17171C]">
                <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-white/40">
                  Tile #{editingTile + 1} — kode ini milik sisi:
                </p>
                {LEVEL_ORDER.map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setTile(face, editingTile, f);
                      setEditingTile(null);
                    }}
                    className="flex w-full items-center gap-3 border-t border-white/5 px-4 py-2.5 text-left"
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: FACES[f].color, outline: "1px solid rgba(255,255,255,.2)" }} />
                    <span className="flex-1">
                      <span className="block text-[13px] font-medium text-white">
                        {FACES[f].label}
                      </span>
                      <span className="font-[family-name:var(--font-mono)] text-[10px] text-white/40">
                        {FACES[f].tiles[editingTile].text}
                      </span>
                    </span>
                    {scan[face][editingTile] === f && (
                      <Icon name="check" className="h-4 w-4 text-[#8FE3D9]" strokeWidth={2.4} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {cameraState === "denied" && !captured && (
          <p className="z-10 mt-5 max-w-[260px] text-center text-[12px] leading-relaxed text-white/50">
            Kamera tidak tersedia atau izin ditolak. Kamu tetap bisa lanjut — ketuk
            tombol rana lalu isi tile secara manual.
          </p>
        )}
      </div>

      {/* Kontrol bawah */}
      <div className="z-20 flex items-center justify-center gap-10 px-6 pb-9 pt-4">
        <button
          onClick={() => router.push("/verify?demo=1")}
          className="w-16 text-center text-[12px] font-medium text-white/55"
        >
          Demo
        </button>
        {!captured ? (
          <button
            onClick={() => setCaptured(true)}
            aria-label="Ambil gambar"
            className="grid h-[68px] w-[68px] place-items-center rounded-full border-[3.5px] border-white active:scale-95"
          >
            <span className="h-[54px] w-[54px] rounded-full bg-white transition-transform active:scale-90" />
          </button>
        ) : (
          <button onClick={confirmFace} className="btn btn-teal px-7">
            {faceIdx + 1 >= 6 ? "Selesai — verifikasi" : `Lanjut sisi ${FACE_LABEL[LEVEL_ORDER[faceIdx + 1]]}`}
          </button>
        )}
        <button
          onClick={() => setCaptured(true)}
          className="w-16 text-center text-[12px] font-medium text-white/55"
        >
          Manual
        </button>
      </div>
    </main>
  );
}
