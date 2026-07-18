"use client";

// Progress game: level, bintang, streak, badge, statistik — persist ke localStorage.
// Saat login, di-sync dua arah dengan Supabase (lihat lib/db.ts).
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { LEVEL_ORDER, todayWIB, type FaceKey } from "@/lib/constants";

export interface FinalResult {
  done: boolean;
  stars: number; // 0-18 quiz marathon
  seconds: number; // waktu solve full cube
}

interface GameState {
  name: string;
  stars: Partial<Record<FaceKey, number>>; // 0-3 per sisi
  solvedFaces: FaceKey[];
  solveSeconds: Partial<Record<FaceKey, number>>; // waktu solve tercepat per sisi
  onboardingDone: boolean;
  lastPlayedISO: string | null;
  streak: number;
  // statistik & badge
  playgroundRuns: number;
  totalSolves: number;
  battlesPlayed: number;
  battlesWon: number;
  battleWinStreak: number;
  funfactsRead: FaceKey[];
  dailyDates: string[]; // tanggal WIB daily challenge selesai
  badges: string[];
  final: FinalResult;
  certNo: string | null;
  // actions
  setName: (n: string) => void;
  setStars: (face: FaceKey, stars: number) => void;
  markSolved: (face: FaceKey, seconds?: number) => void;
  markOnboardingDone: () => void;
  touchStreak: () => void;
  incPlaygroundRuns: () => void;
  markFunfactRead: (face: FaceKey) => void;
  recordDaily: (date: string) => void;
  recordBattle: (won: boolean) => void;
  setFinal: (r: FinalResult) => void;
  setCertNo: (no: string) => void;
  addBadges: (ids: string[]) => void;
  resetProgress: () => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      name: "",
      stars: {},
      solvedFaces: [],
      solveSeconds: {},
      onboardingDone: false,
      lastPlayedISO: null,
      streak: 0,
      playgroundRuns: 0,
      totalSolves: 0,
      battlesPlayed: 0,
      battlesWon: 0,
      battleWinStreak: 0,
      funfactsRead: [],
      dailyDates: [],
      badges: [],
      final: { done: false, stars: 0, seconds: 0 },
      certNo: null,
      setName: (n) => set({ name: n }),
      setStars: (face, stars) =>
        set((s) => ({
          stars: { ...s.stars, [face]: Math.max(s.stars[face] ?? 0, stars) },
        })),
      markSolved: (face, seconds) =>
        set((s) => ({
          solvedFaces: s.solvedFaces.includes(face)
            ? s.solvedFaces
            : [...s.solvedFaces, face],
          totalSolves: s.totalSolves + 1,
          solveSeconds:
            seconds !== undefined &&
            (s.solveSeconds[face] === undefined || seconds < s.solveSeconds[face]!)
              ? { ...s.solveSeconds, [face]: seconds }
              : s.solveSeconds,
        })),
      markOnboardingDone: () => set({ onboardingDone: true }),
      touchStreak: () => {
        const today = new Date().toDateString();
        const last = get().lastPlayedISO;
        if (last === today) return;
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        set((s) => ({
          lastPlayedISO: today,
          streak: last === yesterday ? s.streak + 1 : 1,
        }));
      },
      incPlaygroundRuns: () => set((s) => ({ playgroundRuns: s.playgroundRuns + 1 })),
      markFunfactRead: (face) =>
        set((s) => ({
          funfactsRead: s.funfactsRead.includes(face)
            ? s.funfactsRead
            : [...s.funfactsRead, face],
        })),
      recordDaily: (date) =>
        set((s) => ({
          dailyDates: s.dailyDates.includes(date) ? s.dailyDates : [...s.dailyDates, date],
        })),
      recordBattle: (won) =>
        set((s) => ({
          battlesPlayed: s.battlesPlayed + 1,
          battlesWon: s.battlesWon + (won ? 1 : 0),
          battleWinStreak: won ? s.battleWinStreak + 1 : 0,
        })),
      setFinal: (r) => set({ final: r }),
      setCertNo: (no) => set({ certNo: no }),
      addBadges: (ids) =>
        set((s) => ({ badges: [...new Set([...s.badges, ...ids])] })),
      resetProgress: () =>
        set({
          stars: {},
          solvedFaces: [],
          solveSeconds: {},
          lastPlayedISO: null,
          streak: 0,
          playgroundRuns: 0,
          totalSolves: 0,
          battlesPlayed: 0,
          battlesWon: 0,
          battleWinStreak: 0,
          funfactsRead: [],
          dailyDates: [],
          badges: [],
          final: { done: false, stars: 0, seconds: 0 },
          certNo: null,
        }),
    }),
    { name: "kira-game" }
  )
);

/** Level tertinggi yang terbuka (1-6). Level N terbuka jika level N-1 punya ≥1 bintang. */
export function unlockedLevel(stars: Partial<Record<FaceKey, number>>): number {
  let level = 1;
  for (let i = 0; i < LEVEL_ORDER.length; i++) {
    if ((stars[LEVEL_ORDER[i]] ?? 0) >= 1) level = i + 2;
    else break;
  }
  return Math.min(level, 6);
}

export function totalStars(stars: Partial<Record<FaceKey, number>>): number {
  return LEVEL_ORDER.reduce((sum, f) => sum + (stars[f] ?? 0), 0);
}

export function allDone(stars: Partial<Record<FaceKey, number>>): boolean {
  return LEVEL_ORDER.every((f) => (stars[f] ?? 0) >= 1);
}

/** Cek badge yang layak tapi belum dimiliki — panggil setelah aksi penting. */
export function pendingBadges(s: {
  solvedFaces: FaceKey[];
  solveSeconds: Partial<Record<FaceKey, number>>;
  stars: Partial<Record<FaceKey, number>>;
  streak: number;
  playgroundRuns: number;
  battlesPlayed: number;
  funfactsRead: FaceKey[];
  dailyDates: string[];
  final: FinalResult;
  badges: string[];
}): string[] {
  const earned: string[] = [];
  const has = (id: string) => s.badges.includes(id);
  if (!has("first_solve") && s.solvedFaces.length >= 1) earned.push("first_solve");
  if (
    !has("speed_demon") &&
    Object.values(s.solveSeconds).some((sec) => sec !== undefined && sec < 120)
  )
    earned.push("speed_demon");
  if (!has("perfect_score") && Object.values(s.stars).some((st) => st === 3))
    earned.push("perfect_score");
  if (!has("full_stack") && LEVEL_ORDER.every((f) => (s.stars[f] ?? 0) === 3))
    earned.push("full_stack");
  if (!has("streak_master") && s.streak >= 7) earned.push("streak_master");
  if (!has("code_ninja") && s.playgroundRuns >= 10) earned.push("code_ninja");
  if (!has("social_solver") && s.battlesPlayed >= 3) earned.push("social_solver");
  if (!has("explorer") && s.funfactsRead.length >= 6) earned.push("explorer");
  if (!has("challenger") && s.final.done) earned.push("challenger");
  if (!has("daily_grinder") && s.dailyDates.length >= 5) earned.push("daily_grinder");
  return earned;
}

/** Streak daily challenge (hari beruntun sampai hari ini, zona WIB). */
export function dailyStreak(dates: string[]): number {
  const set = new Set(dates);
  let streak = 0;
  const oneDay = 86400000;
  let t = Date.now() + 7 * 3600 * 1000;
  if (!set.has(todayWIB())) t -= oneDay; // hari ini belum — hitung dari kemarin
  for (;;) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (set.has(d)) {
      streak++;
      t -= oneDay;
    } else break;
  }
  return streak;
}
