"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

export function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.from(".hero-title", { y: 48, opacity: 0, duration: 0.9, ease: "power3.out" })
        .from(".hero-copy", { y: 24, opacity: 0, duration: 0.7, ease: "power2.out" }, 0.25)
        .from(".hero-cta", { scale: 0.9, opacity: 0, duration: 0.5, ease: "back.out(1.7)" }, 0.6);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="grid items-center gap-10 px-6 pt-16 pb-20 md:grid-cols-[1.3fr_1fr] md:px-16 md:pt-24 md:pb-28">
      <div className="flex flex-col items-start gap-6 md:gap-12">
        <h1 className="hero-title text-5xl leading-none font-semibold tracking-tight md:text-7xl">Hear the city you walk past</h1>
        <p className="hero-copy max-w-md text-lg leading-relaxed text-moss md:order-last md:max-w-none">Murmur turns ordinary streets into short sound walks, recorded by the people who live there.</p>
        <button className="hero-cta rounded-full bg-ink px-6 py-3 font-medium text-paper transition-colors duration-200 hover:bg-signal md:w-full">Start a walk nearby</button>
      </div>
      <div className="relative grid aspect-square w-full max-w-sm place-items-center justify-self-center">
        <span className="absolute inset-0 animate-pulse-ring rounded-full border border-moss" />
        <span className="size-40 rounded-full bg-signal" />
      </div>
    </section>
  );
}
