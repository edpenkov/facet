"use client";
import { useEffect } from "react";
import { exposeEngines } from "./generated/engines";

// Module scope on purpose: GSAP must be recorded before any component starts a tween.
if (process.env.NODE_ENV === "development" && typeof window !== "undefined") exposeEngines(window);

export default function TweakLayer() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || window.self !== window.top) return;
    let stop: undefined | (() => void);
    let dead = false;
    import("./editor/main.js").then((m) => { if (!dead) stop = m.start(); });
    return () => { dead = true; stop?.(); };
  }, []);
  return null;
}
