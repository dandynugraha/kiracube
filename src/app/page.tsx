"use client";

// Splash screen — animasi logo + auto-redirect.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { asset } from "@/lib/assets";
import { useGameStore } from "@/store/useGameStore";

const TAGLINE = "Solve the Cube, Learn the Code";

// Potongan kode melayang sebagai dekorasi (posisi %, kemiringan, warna, delay)
const FLOATING_CHIPS = [
  { text: "for i in range()", top: "13%", left: "6%", tilt: "-8deg", color: "#7FDBDB", delay: "0s" },
  { text: 'print("Hi!")', top: "19%", right: "5%", tilt: "7deg", color: "#E2A3E2", delay: "0.6s" },
  { text: "x = 5", top: "66%", left: "9%", tilt: "10deg", color: "#E2A3E2", delay: "1.1s" },
  { text: "def add(a,b):", top: "72%", right: "7%", tilt: "-6deg", color: "#7FDBDB", delay: "0.3s" },
  { text: "while x < 5:", top: "82%", left: "7%", tilt: "5deg", color: "#9DB4E8", delay: "1.5s" },
  { text: "a.append(3)", top: "82%", right: "8%", tilt: "-9deg", color: "#7EE2A8", delay: "0.9s" },
] as const;

export default function SplashPage() {
  const router = useRouter();
  const onboardingDone = useGameStore((s) => s.onboardingDone);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    let i = 0;
    const typer = setInterval(() => {
      i++;
      setTyped(TAGLINE.slice(0, i));
      if (i >= TAGLINE.length) clearInterval(typer);
    }, 45);
    return () => clearInterval(typer);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      router.replace(onboardingDone ? "/home" : "/onboarding");
    }, 3000);
    return () => clearTimeout(t);
  }, [router, onboardingDone]);

  return (
    <main
      className="relative flex flex-1 flex-col items-center justify-center text-white"
      style={{
        background: "linear-gradient(165deg, #800080 0%, #4B2470 55%, #274482 100%)",
      }}
    >
      {/* glow di belakang logo */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-[26%] h-72 w-72 rounded-full opacity-25 blur-[90px]"
        style={{ background: "#3FDBDB" }}
      />
      {/* potongan kode melayang */}
      {FLOATING_CHIPS.map((chip) => (
        <span
          key={chip.text}
          aria-hidden
          className="animate-float pointer-events-none absolute rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[10px]"
          style={{
            top: chip.top,
            left: "left" in chip ? chip.left : undefined,
            right: "right" in chip ? chip.right : undefined,
            color: chip.color,
            animationDelay: chip.delay,
            ["--tilt" as string]: chip.tilt,
          }}
        >
          {chip.text}
        </span>
      ))}
      <div className="animate-pop relative grid h-32 w-32 place-items-center rounded-[30px] bg-white shadow-2xl">
        <Image src={asset("/logo.png")} alt="Logo KIRA" width={104} height={104} priority unoptimized />
      </div>
      <h1 className="mt-5 text-5xl font-extrabold tracking-[0.12em]">KIRA</h1>
      <p className="font-[family-name:var(--font-display)] text-sm font-semibold text-white/80">
        Kode Interaktif Rubik&apos;s App
      </p>
      <p className="mt-4 rounded-lg bg-white/10 px-3 py-1.5 font-[family-name:var(--font-mono)] text-[11px] text-[#7FDBDB]">
        {typed}
        <span className="animate-caret ml-0.5 inline-block h-3 w-1.5 translate-y-0.5 bg-[#7FDBDB]" />
      </p>
      <div className="absolute bottom-9 flex gap-1.5">
        <span className="h-2 w-2 rounded-full bg-[#7FDBDB]" />
        <span className="h-2 w-2 rounded-full bg-white/40" />
        <span className="h-2 w-2 rounded-full bg-white/40" />
      </div>
      <button
        onClick={() => router.replace(onboardingDone ? "/home" : "/onboarding")}
        className="absolute bottom-7 right-5 font-[family-name:var(--font-display)] text-xs font-semibold text-white/70"
      >
        Lewati ›
      </button>
    </main>
  );
}
