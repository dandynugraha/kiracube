"use client";

// Login — Google OAuth via Supabase, atau lanjut sebagai tamu.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { asset } from "@/lib/assets";
import { signInWithGoogle } from "@/lib/db";
import { useUserStore } from "@/store/useUserStore";

export default function LoginPage() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) router.replace("/home");
  }, [user, router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-ground px-8">
      <div className="animate-pop grid h-28 w-28 place-items-center rounded-[26px] bg-white shadow-xl">
        <Image src={asset("/logo.png")} alt="Logo KIRA" width={92} height={92} unoptimized />
      </div>
      <h1 className="text-3xl font-extrabold text-ink">KIRA</h1>
      <p className="-mt-2 text-sm text-muted">Masuk untuk mulai belajar</p>

      <button
        onClick={async () => {
          setLoading(true);
          try {
            await signInWithGoogle();
          } catch {
            setLoading(false);
          }
        }}
        disabled={loading}
        className="mt-3 flex w-full items-center justify-center gap-2.5 rounded-2xl border-[1.5px] border-line bg-surface px-5 py-3.5 font-[family-name:var(--font-display)] text-[15px] font-bold text-ink shadow-lg active:scale-[0.98]"
      >
        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#F1EAF2] font-[family-name:var(--font-display)] text-sm font-extrabold text-[#4285F4]">
          G
        </span>
        {loading ? "Membuka Google…" : "Login dengan Google"}
      </button>

      <button
        onClick={() => router.push("/home")}
        className="mt-1 font-[family-name:var(--font-display)] text-sm font-semibold text-ungu"
      >
        atau lanjut tanpa login →
      </button>

      <p className="mt-2 rounded-xl bg-warn-soft px-4 py-2.5 text-center text-[11px] font-semibold text-[#8A5C00]">
        Mode tamu: bisa scan, solve, playground &amp; quiz. Login untuk join kelas, battle,
        leaderboard &amp; sertifikat.
      </p>
    </main>
  );
}
