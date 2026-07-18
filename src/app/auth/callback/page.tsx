"use client";

// Auth callback client-side (GitHub Pages tidak punya API route).
// supabase-js (detectSessionInUrl) menukar code PKCE otomatis saat client dibuat.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sb = getSupabase();
    let tries = 0;
    const timer = setInterval(async () => {
      tries++;
      const { data } = await sb.auth.getSession();
      if (data.session) {
        clearInterval(timer);
        router.replace("/home");
      } else if (tries > 20) {
        clearInterval(timer);
        setError("Login gagal atau dibatalkan. Coba lagi ya.");
      }
    }, 400);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-ground px-8 text-center">
      {error ? (
        <>
          <p className="text-4xl">😅</p>
          <p className="text-sm font-semibold text-ink">{error}</p>
          <button onClick={() => router.replace("/login")} className="kira-btn kira-btn-ungu">
            Kembali ke Login
          </button>
        </>
      ) : (
        <>
          <p className="animate-pop text-4xl">🔐</p>
          <p className="font-[family-name:var(--font-display)] text-sm font-bold text-ink">
            Menyelesaikan login…
          </p>
        </>
      )}
    </main>
  );
}
