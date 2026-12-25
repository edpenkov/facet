// To support another engine, write { id, tracks, set, sync, prepare } and add it here.
import { css } from "./css.js";
import { gsapEngine } from "./gsap.js";
export const engines = [css, gsapEngine];
export const engineOf = (track) => engines.find((e) => e.id === track.engine);
