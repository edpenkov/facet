import { h } from "./ui.js";
let host;
export const setToastHost = (el) => { host = el; };
export function toast(text) {
  if (!host) return;
  const t = h("div", { class: "toast", role: "status" }, text);
  host.querySelector(".toast")?.remove();
  host.append(t);
  setTimeout(() => t.remove(), 5000);
}
