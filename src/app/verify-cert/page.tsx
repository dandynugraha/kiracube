"use client";

// Verifikasi keaslian sertifikat (tujuan QR).
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { asset } from "@/lib/assets";
import { verifyCertificate, type CertRow } from "@/lib/db";
import Icon from "@/components/ui/Icon";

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
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-ground px-6 text-center">
      <Image src={asset("/logo.png")} alt="Logo KIRA" width={64} height={64} unoptimized />
      <h1 className="text-[22px] font-bold tracking-tight text-label">
        Verifikasi sertifikat KIRA
      </h1>

      <div className="flex w-full gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          placeholder="KIRA-2026-0000"
          className="card flex-1 px-4 py-3 text-center font-[family-name:var(--font-mono)] text-[14px] outline-none placeholder:text-tertiary"
        />
        <button onClick={() => check(input)} className="btn btn-primary px-5">
          Cek
        </button>
      </div>

      {state === "loading" && <p className="text-[14px] text-secondary">Memeriksa…</p>}

      {state === "valid" && cert && (
        <div className="card w-full border-green p-5">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-soft text-green">
            <Icon name="check" className="h-7 w-7" strokeWidth={2.6} />
          </span>
          <p className="mt-2 text-[17px] font-bold text-green">Sertifikat asli</p>
          <p className="mt-2 text-[22px] font-bold tracking-tight text-label">{cert.name}</p>
          <p className="text-[13px] text-secondary">Python Fundamental — KIRA</p>
          <p className="mt-1.5 text-[15px] font-semibold text-amber">
            {cert.stars} dari 18 bintang
          </p>
          <p className="mt-1 text-[12px] text-secondary">{cert.mode}</p>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-[12px] text-tertiary">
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
        <div className="card w-full p-5">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-soft text-red">
            <Icon name="x" className="h-7 w-7" strokeWidth={2.4} />
          </span>
          <p className="mt-2 text-[16px] font-bold text-red">Sertifikat tidak ditemukan</p>
          <p className="mt-1 text-[13px] text-secondary">
            Periksa kembali nomornya, atau sertifikat ini tidak asli.
          </p>
        </div>
      )}

      <Link href="/" className="text-[13px] font-semibold text-accent">
        Coba KIRA — Solve the Cube, Learn the Code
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
