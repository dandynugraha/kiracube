"use client";

// Masuk dengan email — kode 6 digit dikirim ke inbox (Supabase OTP).
// Tanpa password, tanpa redirect OAuth. Tetap ada mode tamu.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { asset } from "@/lib/assets";
import { sendEmailOtp, verifyEmailOtp } from "@/lib/db";
import { useUserStore } from "@/store/useUserStore";
import { useGameStore } from "@/store/useGameStore";
import Icon from "@/components/ui/Icon";

export default function LoginPage() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const setName = useGameStore((s) => s.setName);

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) router.replace("/home");
  }, [user, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const sendCode = async () => {
    if (!emailValid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await sendEmailOtp(email.trim().toLowerCase());
      if (displayName.trim()) setName(displayName.trim());
      setStep("code");
      setCooldown(45);
      setTimeout(() => codeRef.current?.focus(), 200);
    } catch {
      setError("Gagal mengirim kode. Periksa alamat email & koneksi, lalu coba lagi.");
    }
    setBusy(false);
  };

  const verify = async (value: string) => {
    if (value.length !== 6 || busy) return;
    setBusy(true);
    setError(null);
    try {
      await verifyEmailOtp(email.trim().toLowerCase(), value);
      // onAuthStateChange akan set user → redirect via effect di atas
    } catch {
      setError("Kode salah atau kedaluwarsa. Cek email terbaru atau kirim ulang.");
      setCode("");
      setBusy(false);
    }
  };

  return (
    <main className="flex flex-1 flex-col bg-ground px-6">
      <div className="flex flex-1 flex-col justify-center">
        <div className="animate-rise flex flex-col items-center">
          <div className="card grid h-24 w-24 place-items-center rounded-[22px]">
            <Image src={asset("/logo.png")} alt="Logo KIRA" width={76} height={76} unoptimized />
          </div>
          <h1 className="mt-5 text-[28px] font-bold tracking-tight text-label">
            {step === "email" ? "Masuk ke KIRA" : "Cek email kamu"}
          </h1>
          <p className="mt-1 max-w-[34ch] text-center text-[15px] leading-snug text-secondary">
            {step === "email"
              ? "Progres tersimpan di cloud — lanjut belajar dari perangkat mana pun."
              : `Kode 6 digit dikirim ke ${email}.`}
          </p>
        </div>

        {step === "email" ? (
          <div className="animate-rise mt-8 flex flex-col gap-3" style={{ animationDelay: "0.05s" }}>
            <div className="card flex flex-col">
              <label className="list-row">
                <Icon name="person" className="h-5 w-5 text-tertiary" />
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nama panggilan"
                  autoComplete="name"
                  className="flex-1 bg-transparent text-[16px] outline-none placeholder:text-tertiary"
                />
              </label>
              <label className="list-row">
                <Icon name="mail" className="h-5 w-5 text-tertiary" />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendCode()}
                  placeholder="Alamat email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="flex-1 bg-transparent text-[16px] outline-none placeholder:text-tertiary"
                />
              </label>
            </div>
            <button onClick={sendCode} disabled={!emailValid || busy} className="btn btn-primary">
              {busy ? "Mengirim kode…" : "Kirim kode masuk"}
            </button>
          </div>
        ) : (
          <div className="animate-rise mt-8 flex flex-col gap-3">
            <input
              ref={codeRef}
              value={code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setCode(v);
                if (v.length === 6) verify(v);
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="••••••"
              aria-label="Kode verifikasi 6 digit"
              className="card w-full py-4 text-center font-[family-name:var(--font-mono)] text-[28px] font-medium tracking-[0.45em] outline-none placeholder:text-[#D8D8DC]"
            />
            <button onClick={() => verify(code)} disabled={code.length !== 6 || busy} className="btn btn-primary">
              {busy ? "Memverifikasi…" : "Verifikasi"}
            </button>
            <div className="flex items-center justify-between px-1">
              <button onClick={() => { setStep("email"); setError(null); }} className="text-[14px] font-medium text-accent">
                Ganti email
              </button>
              <button
                onClick={sendCode}
                disabled={cooldown > 0 || busy}
                className="text-[14px] font-medium text-accent disabled:text-tertiary"
              >
                {cooldown > 0 ? `Kirim ulang (${cooldown})` : "Kirim ulang kode"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-red-soft px-4 py-3 text-[13px] font-medium text-red">
            {error}
          </p>
        )}
      </div>

      <div className="pb-10 pt-4">
        <button onClick={() => router.push("/home")} className="w-full text-center text-[15px] font-medium text-secondary">
          Lanjut tanpa akun
        </button>
        <p className="mt-2 text-center text-[12px] leading-snug text-tertiary">
          Tanpa akun: scan, solve, playground &amp; quiz tetap bisa. Kelas, battle,
          leaderboard &amp; sertifikat butuh akun.
        </p>
      </div>
    </main>
  );
}
