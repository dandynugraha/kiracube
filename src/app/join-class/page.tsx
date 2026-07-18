"use client";

// Join Kelas — kode 4 digit atau via QR guru (QR berisi link ?code=XXXX).
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { findClassByCode, joinClass, countClassMembers } from "@/lib/db";
import { useUserStore, type KiraClass } from "@/store/useUserStore";
import AppBar from "@/components/ui/AppBar";

function JoinClassInner() {
  const router = useRouter();
  const params = useSearchParams();
  const user = useUserStore((s) => s.user);
  const notify = useUserStore((s) => s.notify);
  const [code, setCode] = useState(params.get("code") ?? "");
  const [preview, setPreview] = useState<KiraClass | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [state, setState] = useState<"idle" | "searching" | "notfound" | "joining">("idle");

  // auto-cari saat kode 4 digit lengkap
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve(); // keluar dari fase sinkron render
      if (cancelled) return;
      if (code.length !== 4) {
        setPreview(null);
        setState("idle");
        return;
      }
      setState("searching");
      const c = await findClassByCode(code).catch(() => null);
      if (cancelled) return;
      if (c) {
        setPreview(c);
        setState("idle");
        const n = await countClassMembers(c.id).catch(() => 0);
        if (!cancelled) setMemberCount(n);
      } else {
        setPreview(null);
        setState("notfound");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const join = async () => {
    if (!preview || !user) return;
    setState("joining");
    await joinClass(preview.id, user.id);
    notify(`🎉 Bergabung ke kelas ${preview.name}!`);
    router.push("/home");
  };

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <AppBar title="📎 Join Kelas" onBack={() => router.push("/home")} />
      <div className="flex flex-col items-center gap-4 px-6 pt-4">
        {!user && (
          <Link
            href="/login"
            className="w-full rounded-xl bg-warn-soft px-4 py-3 text-center text-xs font-bold text-[#8A5C00]"
          >
            🔐 Login dulu untuk bergabung ke kelas →
          </Link>
        )}
        <p className="text-sm font-semibold text-muted">Masukkan kode kelas dari gurumu</p>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          placeholder="0000"
          aria-label="Kode kelas 4 digit"
          className="w-56 rounded-2xl border-2 border-ungu bg-surface py-4 text-center font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-[0.5em] text-ink outline-none placeholder:text-line"
        />
        <p className="text-[11px] text-muted">
          atau scan QR dari guru — QR-nya otomatis membuka halaman ini 📷
        </p>

        {state === "searching" && <p className="text-xs font-bold text-muted">Mencari kelas…</p>}
        {state === "notfound" && (
          <p className="rounded-xl bg-[#FCE9EA] px-4 py-2 text-xs font-bold text-[#B03540]">
            Kelas dengan kode {code} tidak ditemukan 😕
          </p>
        )}

        {preview && (
          <div className="kira-card w-full border-teal p-4">
            <p className="text-[11px] font-semibold text-muted">Bergabung ke kelas:</p>
            <p className="font-[family-name:var(--font-display)] text-lg font-bold text-ink">
              📚 {preview.name}
            </p>
            <p className="text-xs font-semibold text-muted">
              👨‍🏫 {preview.teacherName}
              {preview.school && ` · 🏫 ${preview.school}`}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-teal-deep">
              👥 {memberCount} siswa sudah bergabung
            </p>
            <button
              onClick={join}
              disabled={!user || state === "joining"}
              className="kira-btn kira-btn-teal mt-3 w-full"
            >
              {state === "joining" ? "Bergabung…" : "Gabung ✓"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

export default function JoinClassPage() {
  return (
    <Suspense>
      <JoinClassInner />
    </Suspense>
  );
}
