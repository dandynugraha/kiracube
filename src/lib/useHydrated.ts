"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/** True hanya setelah hydration di client — pola pure pengganti setState-in-effect. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
