"use client";

// Rute callback lama (dipertahankan untuk kompatibilitas link).
// Login kini memakai kode email — halaman ini hanya meneruskan sesi bila ada.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import Icon from "@/components/ui/Icon";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    let tries = 0;
    const timer = setInterval(async () => {
      tries++;
      const { data } = await sb.auth.getSession();
      if (data.session) {
        clearInterval(timer);
        router.replace("/home");
      } else if (tries > 12) {
        clearInterval(timer);
        setFailed(true);
      }
    }, 400);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-ground px-8 text-center">
      {failed ? (
        <>
          <span className="grid h-14 w-14 place-items-center rounded-full bg-fillgray text-tertiary">
            <Icon name="lock" className="h-7 w-7" />
          </span>
          <p className="text-[14px] font-medium text-label">Sesi tidak ditemukan.</p>
          <button onClick={() => router.replace("/login")} className="btn btn-primary">
            Ke halaman masuk
          </button>
        </>
      ) : (
        <>
          <span className="animate-pulse-soft grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent">
            <Icon name="lock" className="h-7 w-7" />
          </span>
          <p className="text-[14px] font-medium text-secondary">Menyelesaikan masuk…</p>
        </>
      )}
    </main>
  );
}
