"use client";

// Verifikasi keaslian sertifikat via nomor (tujuan QR code di sertifikat).
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { asset } from "@/lib/assets";
import { verifyCertificate, type CertRow } from "@/lib/db";

function VerifyCertInner() {
  const params = useSearchParams();
  const no = params.get("no") ?? "";
  const [state, setState] = useState<"loading" | "valid" | "invalid">(
    no ? "loading" : "invalid"
  );
  const [cert, setCert] = useState<CertRow | null>(null);
  const [input, setInput] = useState(no);

  const check = (certNo: string) => {
    setState("loading");
    verifyCertificate(certNo)
      .then((c) => {
        setCert(c);
        setState(c ? "valid" : "invalid");
      })
      .catch(() => setState("invalid"));
  };

  useEffect(() => {
    if (!no) return;
    let cancelled = false;
    verifyCertificate(no)
      .then((c) => {
        if (cancelled) return;
        setCert(c);
        setState(c ? "valid" : "invalid");
      })
      .catch(() => {
        if (!cancelled) setState("invalid");
      });
    return () => {
      cancelled = true;
    };
  }, [no]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-ground px-6 text-center">
      <Image src={asset("/logo.png")} alt="Logo KIRA" width={72} height={72} unoptimized />
      <h1 className="text-xl font-extrabold text-ink">Verifikasi Sertifikat KIRA</h1>

      <div className="flex w-full gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          placeholder="KIRA-2026-0000"
          className="flex-1 rounded-xl border-[1.5px] border-line bg-surface px-3.5 py-2.5 text-center font-[family-name:var(--font-mono)] text-sm outline-none focus:border-ungu"
        />
        <button onClick={() => check(input)} className="kira-btn kira-btn-ungu px-4 py-2 text-sm">
          Cek
        </button>
      </div>

      {state === "loading" && <p className="text-sm text-muted">Memeriksa…</p>}

      {state === "valid" && cert && (
        <div className="kira-card w-full border-success p-5">
          <p className="text-4xl">✅</p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-extrabold text-success">
            Sertifikat ASLI
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold text-ink">
            {cert.name}
          </p>
          <p className="text-xs text-muted">Python Fundamental — KIRA</p>
          <p className="mt-1 text-sm font-bold text-warn">⭐ {cert.stars}/18 bintang</p>
          <p className="mt-1 text-[11px] text-muted">{cert.mode}</p>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-[11px] text-muted">
            {cert.certNo} ·{" "}
            {new Date(cert.issuedAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
      )}

      {state === "invalid" && (
        <div className="kira-card w-full p-5">
          <p className="text-4xl">❌</p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-base font-bold text-danger">
            Sertifikat tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-muted">
            Periksa kembali nomornya, atau sertifikat ini tidak asli.
          </p>
        </div>
      )}

      <Link href="/" className="text-xs font-bold text-ungu">
        Coba KIRA — Solve the Cube, Learn the Code →
      </Link>
    </main>
  );
}

export default function VerifyCertPage() {
  return (
    <Suspense>
      <VerifyCertInner />
    </Suspense>
  );
}
