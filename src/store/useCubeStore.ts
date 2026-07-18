"use client";

// State cube hasil scan + sesi solve berjalan.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { FaceKey } from "@/lib/constants";
import { LEVEL_ORDER } from "@/lib/constants";

/** Hasil scan: untuk tiap sisi fisik, 9 slot berisi sisi-asal tile yang terbaca. */
export type ScanData = Record<FaceKey, FaceKey[]>;

export function solvedScan(): ScanData {
  const s = {} as ScanData;
  for (const f of LEVEL_ORDER) s[f] = Array(9).fill(f);
  return s;
}

interface CubeState {
  scan: ScanData;
  scanProgress: number; // berapa sisi yang sudah dikonfirmasi (0-6)
  facelets: string | null; // state cube untuk solve session
  solution: string[]; // langkah tersisa
  stepIndex: number;
  setTile: (face: FaceKey, index: number, value: FaceKey) => void;
  setFace: (face: FaceKey, tiles: FaceKey[]) => void;
  setScanProgress: (n: number) => void;
  resetScan: () => void;
  startSolveSession: (facelets: string, solution: string[]) => void;
  advanceStep: (newFacelets: string) => void;
  backStep: (newFacelets: string) => void;
  clearSession: () => void;
}

export const useCubeStore = create<CubeState>()(
  persist(
    (set) => ({
      scan: solvedScan(),
      scanProgress: 0,
      facelets: null,
      solution: [],
      stepIndex: 0,
      setTile: (face, index, value) =>
        set((s) => {
          const tiles = [...s.scan[face]];
          tiles[index] = value;
          return { scan: { ...s.scan, [face]: tiles } };
        }),
      setFace: (face, tiles) =>
        set((s) => ({ scan: { ...s.scan, [face]: tiles } })),
      setScanProgress: (n) => set({ scanProgress: n }),
      resetScan: () => set({ scan: solvedScan(), scanProgress: 0 }),
      startSolveSession: (facelets, solution) =>
        set({ facelets, solution, stepIndex: 0 }),
      advanceStep: (newFacelets) =>
        set((s) => ({ facelets: newFacelets, stepIndex: s.stepIndex + 1 })),
      backStep: (newFacelets) =>
        set((s) => ({ facelets: newFacelets, stepIndex: Math.max(0, s.stepIndex - 1) })),
      clearSession: () => set({ facelets: null, solution: [], stepIndex: 0 }),
    }),
    { name: "kira-cube" }
  )
);
