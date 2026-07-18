"use client";

// Provider global: auth Supabase, pengawas badge, notifikasi assignment guru.
import { useEffect, useRef } from "react";
import { initAuth, pushStats } from "@/lib/db";
import { useGameStore, pendingBadges } from "@/store/useGameStore";
import { useUserStore } from "@/store/useUserStore";
import { BADGES } from "@/lib/constants";
import NotificationHost from "./NotificationHost";

export default function AppProviders({ children }: { children: React.ReactNode }) {
  const notifiedAssignments = useRef<Set<string>>(new Set());

  // Auth lifecycle
  useEffect(() => initAuth(), []);

  // Pengawas badge: tiap perubahan game store, cek badge baru → unlock + notif
  useEffect(() => {
    const check = () => {
      const g = useGameStore.getState();
      const earned = pendingBadges(g);
      if (earned.length) {
        g.addBadges(earned);
        for (const id of earned) {
          const b = BADGES.find((x) => x.id === id);
          if (b)
            useUserStore
              .getState()
              .notify(`🏅 Badge unlocked: ${b.emoji} ${b.name}!`, "/achievements");
        }
        pushStats();
      }
    };
    check();
    return useGameStore.subscribe(check);
  }, []);

  // Notifikasi assignment guru
  useEffect(() => {
    return useUserStore.subscribe((s, prev) => {
      if (s.classes === prev.classes) return;
      for (const c of s.classes) {
        if (c.assignedLevel) {
          const key = `${c.id}:${c.assignedLevel}`;
          if (!notifiedAssignments.current.has(key)) {
            notifiedAssignments.current.add(key);
            s.notify(
              `📢 ${c.teacherName} assign: kerjakan Level ${c.assignedLevel}!`,
              "/solve"
            );
          }
        }
      }
    });
  }, []);

  return (
    <>
      <NotificationHost />
      {children}
    </>
  );
}
