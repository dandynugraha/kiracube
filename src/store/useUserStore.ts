"use client";

// User & auth state (Supabase) + notifikasi in-app + kelas yang diikuti.
import { create } from "zustand";

export interface KiraUser {
  id: string;
  email: string | null;
  name: string;
  avatarUrl: string | null;
}

export interface KiraClass {
  id: string;
  code: string;
  name: string;
  teacherName: string;
  school: string | null;
  assignedLevel: number | null;
  timerMinutes: number | null;
  timerStartedAt: string | null;
}

export interface Notif {
  id: number;
  text: string;
  href?: string;
  read: boolean;
  ts: number;
}

interface UserState {
  user: KiraUser | null;
  authReady: boolean;
  classes: KiraClass[];
  notifs: Notif[];
  banner: Notif | null;
  setUser: (u: KiraUser | null) => void;
  setAuthReady: (b: boolean) => void;
  setClasses: (c: KiraClass[]) => void;
  notify: (text: string, href?: string) => void;
  dismissBanner: () => void;
  markAllRead: () => void;
}

let notifId = 0;

export const useUserStore = create<UserState>()((set) => ({
  user: null,
  authReady: false,
  classes: [],
  notifs: [],
  banner: null,
  setUser: (u) => set({ user: u }),
  setAuthReady: (b) => set({ authReady: b }),
  setClasses: (c) => set({ classes: c }),
  notify: (text, href) => {
    const n: Notif = { id: ++notifId, text, href, read: false, ts: Date.now() };
    set((s) => ({ notifs: [n, ...s.notifs].slice(0, 30), banner: n }));
  },
  dismissBanner: () => set({ banner: null }),
  markAllRead: () =>
    set((s) => ({ notifs: s.notifs.map((n) => ({ ...n, read: true })) })),
}));
