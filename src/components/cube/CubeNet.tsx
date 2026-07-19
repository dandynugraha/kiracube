"use client";

// Cube net 2D versi KODE: tiap tile = chip teks kode monospace,
// titik kecil berwarna hanya sebagai penanda sisi asal.
import { FACES, type FaceKey } from "@/lib/constants";
import type { ScanData } from "@/store/useCubeStore";

function FaceGrid({
  face,
  tiles,
  onTileTap,
}: {
  face: FaceKey;
  tiles: FaceKey[];
  onTileTap?: (face: FaceKey, index: number) => void;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-secondary">
        {FACES[face].label}
      </span>
      <div className="grid grid-cols-3 gap-[3px] rounded-xl bg-[#17171C] p-[5px]">
        {tiles.map((home, i) => (
          <button
            key={i}
            onClick={() => onTileTap?.(face, i)}
            disabled={!onTileTap || i === 4}
            className={`relative grid h-12 w-[52px] place-items-center rounded-md bg-white/[0.07] font-[family-name:var(--font-mono)] text-[7.5px] leading-none text-white ${
              onTileTap && i !== 4 ? "active:bg-white/15" : ""
            } ${i === 4 ? "ring-1 ring-white/25" : ""}`}
            aria-label={`Tile ${i + 1} sisi ${face}: ${FACES[home].tiles[i].text}`}
          >
            {FACES[home].tiles[i].text}
            <span
              className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full"
              style={{ background: FACES[home].color, outline: "1px solid rgba(255,255,255,.25)" }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Layout:        [atas]
 *         [kiri][depan][kanan][belakang]
 *                [bawah]                  */
export default function CubeNet({
  scan,
  onTileTap,
}: {
  scan: ScanData;
  onTileTap?: (face: FaceKey, index: number) => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2 overflow-x-auto py-2">
      <FaceGrid face="top" tiles={scan.top} onTileTap={onTileTap} />
      <div className="flex items-start gap-2">
        {(["left", "front", "right", "back"] as FaceKey[]).map((f) => (
          <FaceGrid key={f} face={f} tiles={scan[f]} onTileTap={onTileTap} />
        ))}
      </div>
      <FaceGrid face="bottom" tiles={scan.bottom} onTileTap={onTileTap} />
    </div>
  );
}
