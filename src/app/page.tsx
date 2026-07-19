"use client";

// Splash — logo di tengah, wordmark, garis progres tipis. Auto-redirect 2.5 detik.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { asset } from "@/lib/assets";
import { useGameStore } from "@/store/useGameStore";

export default function SplashPage() {
  const router = useRouter();
  const onboardingDone = useGameStore((s) => s.onboardingDone);

  useEffect(() => {
    const t = setTimeout(() => {
      router.replace(onboardingDone ? "/home" : "/onboarding");
    }, 2500);
    return () => clearTimeout(t);
  }, [router, onboardingDone]);

  return (
    <main className="relative flex flex-1 flex-col items-center justify-center bg-[#101014] text-white">
      <div className="animate-rise flex flex-col items-center">
        <div className="grid h-28 w-28 place-items-center rounded-[26px] bg-white shadow-[0_20px_50px_rgba(128,0,128,0.35)]">
          <Image src={asset("/logo.png")} alt="Logo KIRA" width={92} height={92} priority unoptimized />
        </div>
        <h1 className="mt-6 text-[34px] font-bold tracking-[0.22em]">KIRA</h1>
        <p className="mt-1 text-[13px] font-medium text-white/50">
          Kode Interaktif Rubik&apos;s App
        </p>
      </div>

      <p className="animate-fadein absolute bottom-24 font-[family-name:var(--font-mono)] text-[12px] text-white/40" style={{ animationDelay: "0.6s" }}>
        solve the cube · learn the code
      </p>

      <div className="absolute bottom-14 h-[3px] w-24 overflow-hidden rounded-full bg-white/15">
        <div className="h-full w-full origin-left animate-[splashbar_2.4s_linear_forwards] rounded-full bg-white/70" />
      </div>
      <style>{`@keyframes splashbar { from { transform: scaleX(0); } to { transform: scaleX(1); } }`}</style>

      <button
        onClick={() => router.replace(onboardingDone ? "/home" : "/onboarding")}
        className="absolute bottom-5 right-6 text-[13px] font-medium text-white/50"
      >
        Lewati
      </button>
    </main>
  );
}
