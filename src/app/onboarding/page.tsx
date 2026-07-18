"use client";

// Onboarding — swipeable slides (CSS scroll-snap).
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ONBOARDING_SLIDES } from "@/lib/constants";
import { useGameStore } from "@/store/useGameStore";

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
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <main className="flex flex-1 flex-col bg-ground">
      <div className="flex justify-end px-5 pt-5">
        <button
          onClick={finish}
          className="font-[family-name:var(--font-display)] text-sm font-semibold text-muted"
        >
          Lewati ›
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
        {ONBOARDING_SLIDES.map((slide, i) => (
          <section
            key={i}
            className="flex w-full flex-none snap-center flex-col items-center justify-center px-10 text-center"
          >
            <div className="animate-pop grid h-28 w-28 -rotate-6 place-items-center rounded-[26px] bg-ungu-soft text-6xl shadow-lg">
              {slide.emoji}
            </div>
            <h2 className="mt-7 text-2xl font-extrabold text-ink">{slide.title}</h2>
            <p className="mt-2 max-w-[30ch] text-sm text-muted">{slide.body}</p>
          </section>
        ))}
      </div>

      <div className="flex flex-col items-center gap-5 px-6 pb-9">
        <div className="flex gap-2">
          {ONBOARDING_SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === index ? "w-6 bg-ungu" : "w-2 bg-line"
              }`}
            />
          ))}
        </div>
        {index === ONBOARDING_SLIDES.length - 1 ? (
          <button onClick={finish} className="kira-btn kira-btn-ungu w-full">
            Mulai Petualangan! 🚀
          </button>
        ) : (
          <button onClick={() => goTo(index + 1)} className="kira-btn kira-btn-ghost w-full">
            Lanjut →
          </button>
        )}
      </div>
    </main>
  );
}
