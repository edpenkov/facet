// Short interface sounds, made on the spot, so there are no audio files. The switch is next to the play button.
import * as state from "./state.js";

const KEY = "facet:sound";
let ctx, hiss, last = 0, on = true;
try { on = localStorage.getItem(KEY) !== "off"; } catch {}

export const isOn = () => on;
export function setOn(v) { on = v; try { localStorage.setItem(KEY, v ? "on" : "off"); } catch {} if (v) play("on"); }

/** One click: a tone that falls from f to `to`, with a grain of noise in front that makes it feel like a real switch. */
function tone({ f, to = f, ms, vol, grain = 0, at = 0, type = "sine" }) {
  const t = ctx.currentTime + at, end = t + ms / 1000, osc = ctx.createOscillator(), amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t); osc.frequency.exponentialRampToValueAtTime(to, end);
  amp.gain.setValueAtTime(vol, t); amp.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(amp).connect(ctx.destination); osc.start(t); osc.stop(end);
  if (!grain) return;
  const n = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = hiss; band.type = "bandpass"; band.frequency.value = f * 2.2; band.Q.value = 1.2;
  g.gain.setValueAtTime(grain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.006);
  n.connect(band).connect(g).connect(ctx.destination); n.start(t); n.stop(t + 0.008);
}

/** Each sound is one or more tones: f and `to` in Hz, ms its length, at the start in seconds, vol how loud. */
export const SOUNDS = {
  tick: [{ f: 2100, to: 1500, ms: 9, vol: 0.035, grain: 0.09, type: "triangle" }], // a value moves by a notch
  press: [{ f: 900, to: 420, ms: 22, vol: 0.05, grain: 0.1 }],
  on: [{ f: 760, to: 900, ms: 20, vol: 0.045, grain: 0.09 }, { f: 1240, ms: 26, vol: 0.03, at: 0.028 }],
  select: [{ f: 1320, to: 980, ms: 18, vol: 0.04, grain: 0.06 }],
  open: [{ f: 320, to: 620, ms: 90, vol: 0.045, grain: 0.05 }],
  close: [{ f: 600, to: 300, ms: 80, vol: 0.045, grain: 0.05 }],
  sent: [{ f: 660, ms: 60, vol: 0.04, grain: 0.06 }, { f: 990, ms: 110, vol: 0.04, at: 0.07 }],
  done: [{ f: 660, ms: 70, vol: 0.04 }, { f: 880, ms: 70, vol: 0.04, at: 0.08 }, { f: 1320, ms: 160, vol: 0.035, at: 0.16 }],
};

/** always: also while the sounds are switched off, to listen to them in the design system. */
export function play(name, always = false) {
  if (!on && !always) return;
  // A browser lets a page make sound only after the first click or key.
  if (!ctx) {
    if (!navigator.userActivation?.hasBeenActive) return;
    ctx = new AudioContext();
    hiss = ctx.createBuffer(1, ctx.sampleRate * 0.02, ctx.sampleRate);
    const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  if (name === "tick") { const now = performance.now(); if (now - last < 32) return; last = now; } // a fast drag must not turn into a buzz
  SOUNDS[name].forEach(tone);
}

// Everything that is dragged goes through state while it is held: fields, spacing on the page, bars in the timeline.
state.subscribe(() => { if (state.isHeld()) play("tick"); });
