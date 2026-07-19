"use client";

// Gabung kelas — kode 4 digit (QR guru berisi link ?code=XXXX).
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { findClassByCode, joinClass, countClassMembers } from "@/lib/db";
import { useUserStore, type KiraClass } from "@/store/useUserStore";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";

function JoinClassInner() {
  const router = useRouter();
  const params = useSearchParams();
  const user = useUserStore((s) => s.user);
  const notify = useUserStore((s) => s.notify);
  const [code, setCode] = useState(params.get("code") ?? "");
  const [preview, setPreview] = useState<KiraClass | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [state, setState] = useState<"idle" | "searching" | "notfound" | "joining">("idle");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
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
    notify(`Kamu bergabung ke kelas ${preview.name}.`);
    router.push("/home");
  };

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <AppBar title="Gabung kelas" onBack={() => router.push("/home")} />
      <div className="flex flex-col items-center gap-4 px-6 pt-3">
        {!user && (
          <Link href="/login" className="flex w-full items-center gap-2.5 rounded-xl bg-accent-soft px-4 py-3">
            <Icon name="lock" className="h-4.5 w-4.5 flex-none text-accent" />
            <span className="flex-1 text-[13px] font-semibold text-accent">
              Masuk dulu untuk bergabung ke kelas
            </span>
            <Icon name="chevronRight" className="h-4 w-4 text-accent" />
          </Link>
        )}

        <p className="text-[14px] text-secondary">Masukkan kode kelas dari gurumu</p>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          placeholder="0000"
          aria-label="Kode kelas 4 digit"
          className="card w-52 py-4 text-center font-[family-name:var(--font-mono)] text-[32px] font-medium tracking-[0.4em] outline-none placeholder:text-[#D8D8DC]"
        />
        <p className="flex items-center gap-1.5 text-[12px] text-tertiary">
          <Icon name="qr" className="h-4 w-4" />
          QR dari guru otomatis membuka halaman ini
        </p>

        {state === "searching" && <p className="text-[13px] text-secondary">Mencari kelas…</p>}
        {state === "notfound" && (
          <p className="rounded-xl bg-red-soft px-4 py-2.5 text-[13px] font-medium text-red">
            Kelas dengan kode {code} tidak ditemukan.
          </p>
        )}

        {preview && (
          <div className="card w-full p-4">
            <p className="text-[12px] text-secondary">Bergabung ke kelas</p>
            <p className="mt-0.5 text-[18px] font-bold text-label">{preview.name}</p>
            <p className="text-[13px] text-secondary">
              {preview.teacherName}
              {preview.school && ` · ${preview.school}`}
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-teal">
              <Icon name="users" className="h-4 w-4" />
              {memberCount} siswa sudah bergabung
            </p>
            <button
              onClick={join}
              disabled={!user || state === "joining"}
              className="btn btn-teal mt-3.5 w-full"
            >
              {state === "joining" ? "Bergabung…" : "Gabung"}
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
