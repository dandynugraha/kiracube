"use client";

// 2D cube net (6 sisi dibentangkan) untuk halaman verify.
// Tiap tile menampilkan teks kode + warna sisi-asal tile; bisa di-tap untuk koreksi.

import { FACES, LEVEL_ORDER, STICKER_TEXT_DARK, FACE_MAPPING, type FaceKey } from "@/lib/constants";
import type { ScanData } from "@/store/useCubeStore";

function tileTextFor(home: FaceKey, index: number): string {
  return FACES[home].tiles[index]?.text ?? "?";
}

function FaceGrid({
  face,
  tiles,
  onTileTap,
  small = false,
}: {
  face: FaceKey;
  tiles: FaceKey[];
  onTileTap?: (face: FaceKey, index: number) => void;
  small?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="font-[family-name:var(--font-display)] text-[10px] font-bold uppercase tracking-wider text-muted">
        {FACES[face].label}
      </span>
      <div
        className="grid grid-cols-3 gap-[3px] rounded-lg p-[4px]"
        style={{ background: "#14121C" }}
      >
        {tiles.map((home, i) => {
          const dark = STICKER_TEXT_DARK.has(FACE_MAPPING[home]);
          return (
            <button
              key={i}
              onClick={() => onTileTap?.(face, i)}
              disabled={!onTileTap || i === 4}
              className={`grid place-items-center rounded-[5px] font-[family-name:var(--font-mono)] leading-none ${
                small ? "h-8 w-8 text-[6.5px]" : "h-11 w-11 text-[8px]"
              } ${onTileTap && i !== 4 ? "cursor-pointer active:scale-95" : ""} ${
                i === 4 ? "ring-1 ring-white/40" : ""
              }`}
              style={{
                background: FACES[home].color,
                color: dark ? "#333" : "#fff",
              }}
              aria-label={`Tile ${i + 1} sisi ${face}: ${tileTextFor(home, i)}`}
            >
              {tileTextFor(home, i)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Net layout:      [top]
 *             [left][front][right][back]
 *                   [bottom]           */
export default function CubeNet({
  scan,
  onTileTap,
}: {
  scan: ScanData;
  onTileTap?: (face: FaceKey, index: number) => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2 overflow-x-auto py-2">
      <FaceGrid face="top" tiles={scan.top} onTileTap={onTileTap} small />
      <div className="flex items-start gap-2">
        {(["left", "front", "right", "back"] as FaceKey[]).map((f) => (
          <FaceGrid key={f} face={f} tiles={scan[f]} onTileTap={onTileTap} small />
        ))}
      </div>
      <FaceGrid face="bottom" tiles={scan.bottom} onTileTap={onTileTap} small />
      <p className="mt-1 text-center text-[11px] text-muted">
        Urutan: atas → (kiri·depan·kanan·belakang) → bawah. Tile tengah terkunci.
      </p>
      {LEVEL_ORDER.length === 0 && null}
    </div>
  );
}
