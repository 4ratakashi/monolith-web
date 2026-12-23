"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { lenisConfig } from "@/lib/lenis";

gsap.registerPlugin(ScrollTrigger);

interface LenisProviderProps {
  children: React.ReactNode;
}

/**
 * LenisProvider mengaktifkan smooth scrolling global via Lenis
 * yang disinkronkan ke GSAP ticker (satu RAF loop untuk Lenis + ScrollTrigger).
 */
export function LenisProvider({ children }: LenisProviderProps) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis(lenisConfig);
    lenisRef.current = lenis;
    (window as Window & { __lenis__?: Lenis }).__lenis__ = lenis;

    const onScroll = () => ScrollTrigger.update();
    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    lenis.on("scroll", onScroll);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
      delete (window as Window & { __lenis__?: Lenis }).__lenis__;
    };
  }, []);

  return <>{children}</>;
}

/**
 * Scroll ke elemen atau posisi tertentu via Lenis.
 */
export function scrollTo(
  target: string | number | HTMLElement,
  options?: { offset?: number; duration?: number },
) {
  const lenis = (window as Window & { __lenis__?: Lenis }).__lenis__;
  if (!lenis) return;
  lenis.scrollTo(target, {
    offset: options?.offset ?? 0,
    duration: options?.duration ?? 1.2,
  });
}
