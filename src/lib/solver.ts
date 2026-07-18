// Kociemba solver wrapper (cubejs) — lazy init karena initSolver ±3-5 detik.
import type { FaceKey } from "./constants";
import { FACE_MAPPING, LEVEL_ORDER } from "./constants";

// cubejs tidak punya types resmi
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CubeJS = any;

let CubeCtor: CubeJS | null = null;
let solverReady = false;
let initPromise: Promise<void> | null = null;

async function loadCube(): Promise<CubeJS> {
  if (!CubeCtor) {
    const mod = await import("cubejs");
    CubeCtor = mod.default ?? mod;
  }
  return CubeCtor;
}

/** Inisialisasi solver (pruning tables). Panggil sekali, tampilkan loading di UI. */
export async function initSolver(): Promise<void> {
  if (solverReady) return;
  if (!initPromise) {
    initPromise = (async () => {
      const Cube = await loadCube();
      Cube.initSolver();
      solverReady = true;
    })();
  }
  return initPromise;
}

export function isSolverReady(): boolean {
  return solverReady;
}

/** String facelet cube dalam keadaan solved (URFDLB, masing-masing 9). */
export const SOLVED_FACELETS =
  "UUUUUUUUU" + "RRRRRRRRR" + "FFFFFFFFF" + "DDDDDDDDD" + "LLLLLLLLL" + "BBBBBBBBB";

/** Buat scramble acak; kembalikan facelet string + urutan scramble. */
export async function randomScramble(moveCount = 12): Promise<{
  facelets: string;
  scramble: string[];
}> {
  const Cube = await loadCube();
  const cube = new Cube();
  const faces = ["U", "D", "L", "R", "F", "B"];
  const suffixes = ["", "'", "2"];
  const scramble: string[] = [];
  let lastFace = "";
  while (scramble.length < moveCount) {
    const f = faces[Math.floor(Math.random() * faces.length)];
    if (f === lastFace) continue;
    lastFace = f;
    scramble.push(f + suffixes[Math.floor(Math.random() * suffixes.length)]);
  }
  cube.move(scramble.join(" "));
  return { facelets: cube.asString(), scramble };
}

/** Solve dari facelet string → daftar langkah ("R", "U'", "F2", ...). */
export async function solveFacelets(facelets: string): Promise<string[]> {
  await initSolver();
  const Cube = await loadCube();
  const cube = Cube.fromString(facelets);
  if (cube.isSolved()) return [];
  const solution: string = cube.solve();
  return solution.trim().split(/\s+/).filter(Boolean);
}

/** Terapkan satu langkah ke facelet string, kembalikan state baru. */
export async function applyMove(facelets: string, move: string): Promise<string> {
  const Cube = await loadCube();
  const cube = Cube.fromString(facelets);
  cube.move(move);
  return cube.asString();
}

/** Cek sisi mana saja yang sudah seragam (selesai). */
export function completedFaces(facelets: string): FaceKey[] {
  const order = ["U", "R", "F", "D", "L", "B"];
  const done: FaceKey[] = [];
  for (let i = 0; i < 6; i++) {
    const face = facelets.slice(i * 9, i * 9 + 9);
    if (face.split("").every((c) => c === face[4])) {
      const faceKey = (Object.keys(FACE_MAPPING) as FaceKey[]).find(
        (k) => FACE_MAPPING[k] === order[i]
      );
      if (faceKey) done.push(faceKey);
    }
  }
  return done;
}

/** Susun facelet string dari hasil scan: tiap posisi berisi FaceKey asal tile. */
export function faceletsFromScan(scan: Record<FaceKey, FaceKey[]>): string {
  // Urutan facelet cubejs: U R F D L B
  const order: FaceKey[] = ["top", "right", "front", "bottom", "left", "back"];
  let s = "";
  for (const face of order) {
    for (const homeFace of scan[face]) {
      s += FACE_MAPPING[homeFace];
    }
  }
  return s;
}

/** Validasi hasil scan: tiap warna harus muncul tepat 9 kali & center sesuai. */
export function validateScan(scan: Record<FaceKey, FaceKey[]>): string | null {
  const counts = new Map<FaceKey, number>();
  for (const face of LEVEL_ORDER) {
    const tiles = scan[face];
    if (!tiles || tiles.length !== 9) return `Sisi ${face} belum lengkap (9 tile).`;
    for (const t of tiles) counts.set(t, (counts.get(t) ?? 0) + 1);
    if (tiles[4] !== face)
      return `Tile tengah sisi ${face} harus tile asli sisi itu (center tidak berpindah).`;
  }
  for (const face of LEVEL_ORDER) {
    if ((counts.get(face) ?? 0) !== 9)
      return `Jumlah tile ${face} = ${counts.get(face) ?? 0}, harusnya 9. Ada tile dobel/kurang.`;
  }
  return null;
}
