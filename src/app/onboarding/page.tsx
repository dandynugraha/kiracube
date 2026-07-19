"use client";

// Onboarding — slide swipe (scroll-snap), ikon garis, copy tenang.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/useGameStore";
import Icon from "@/components/ui/Icon";

const SLIDES = [
  {
    icon: "cube",
    title: "Selamat datang di KIRA",
    body: "Rubik's Cube yang tiap tile-nya berisi kode Python. Susun cube-nya, kuasai kodenya.",
  },
  {
    icon: "camera",
    title: "Scan Rubik kamu",
    body: "Arahkan kamera ke tiap sisi. KIRA membaca kode di setiap tile — bisa juga isi manual.",
  },
  {
    icon: "grid",
    title: "Solve, langkah demi langkah",
    body: "Panduan 3D menuntunmu memutar sisi yang tepat. Satu sisi selesai membuka satu konsep.",
  },
  {
    icon: "code",
    title: "Belajar dengan mencoba",
    body: "Jalankan Python sungguhan di playground, pahami lewat fun fact, lalu uji di quiz.",
  },
] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const markDone = useGameStore((s) => s.markOnboardingDone);
  const [index, setIndex] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  const finish = () => {
    markDone();
    router.replace("/login");
  };

  const goTo = (i: number) => {
    const el = scroller.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <div className="flex justify-end px-5 pt-5">
        <button onClick={finish} className="text-[15px] font-medium text-secondary">
          Lewati
        </button>
      </div>

      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none]"
      >
        {SLIDES.map((slide, i) => (
          <section
            key={i}
            className="flex w-full flex-none snap-center flex-col items-center justify-center px-10 text-center"
          >
            <div className="card grid h-24 w-24 place-items-center rounded-[24px] text-accent">
              <Icon name={slide.icon} className="h-11 w-11" strokeWidth={1.5} />
            </div>
            <h2 className="mt-7 text-[24px] font-bold tracking-tight text-label">
              {slide.title}
            </h2>
            <p className="mt-2 max-w-[32ch] text-[15px] leading-relaxed text-secondary">
              {slide.body}
            </p>
          </section>
        ))}
      </div>

      <div className="flex flex-col items-center gap-6 px-6 pb-10">
        <div className="flex gap-1.5">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-[7px] rounded-full transition-all ${
                i === index ? "w-5 bg-accent" : "w-[7px] bg-[#D1D1D6]"
              }`}
            />
          ))}
        </div>
        {index === SLIDES.length - 1 ? (
          <button onClick={finish} className="btn btn-primary w-full">
            Mulai
          </button>
        ) : (
          <button onClick={() => goTo(index + 1)} className="btn btn-secondary w-full">
            Lanjut
          </button>
        )}
      </div>
    </main>
  );
}
