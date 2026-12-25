// Lets the editor see GSAP tweens. Called from generated/engines.ts, only on sites that have GSAP.

export function recordGsap(win: any, gsap: any) {
  if (win.__facetGsap) return;
  const seen: any[] = [];
  // GSAP forgets finished tweens, so keep our own list.
  for (const fn of ["to", "from", "fromTo", "timeline"]) {
    const original = gsap[fn].bind(gsap);
    gsap[fn] = (...args: any[]) => {
      const t = original(...args);
      seen.push(t);
      if (seen.length > 500) seen.shift();
      return t;
    };
  }
  win.__facetGsap = { gsap, seen };
}
