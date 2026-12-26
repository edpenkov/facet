// Usual screens: name, width, height and, on a phone, the height of the line with the clock. The width of a page can be any, the rest is that of the closest screen here.
export const SCREENS = {
  desktop: [["Small laptop", 1280, 800], ["Laptop", 1440, 900], ["MacBook Pro 14", 1512, 982], ["MacBook Pro 16", 1728, 1117], ["Full HD", 1920, 1080], ["Large", 2560, 1440]],
  mobile: [["Android", 360, 800, 24], ["iPhone 13 mini", 375, 812, 50], ["iPhone 14", 390, 844, 47], ["iPhone 16", 393, 852, 59], ["iPhone 17", 402, 874, 62], ["iPhone 16 Plus", 430, 932, 59], ["iPhone 17 Pro Max", 440, 956, 62]],
};
const closest = (mode, width) => SCREENS[mode].reduce((a, b) => (Math.abs(b[1] - width) < Math.abs(a[1] - width) ? b : a));
export const heightFor = (mode, width) => closest(mode, width)[2];
/** What Chrome takes of the screen. On a Mac: tabs and the address. On a phone: the clock and the address above, the buttons and the edge of the phone below. */
export const CHROME = { tabs: 41, tools: 46, address: 52, keys: 44, edge: 34 };
export const chromeFor = (mode, width) => (mode === "desktop" ? { top: CHROME.tabs + CHROME.tools, bottom: 0 } : { top: closest(mode, width)[3] + CHROME.address, bottom: CHROME.keys + CHROME.edge });
/** The phone stays below the width where the desktop layout starts, and the desktop above it. */
export const allowed = (mode, width, breakpoint) => Math.round(mode === "mobile" ? Math.min(breakpoint - 1, Math.max(240, width)) : Math.min(3840, Math.max(breakpoint, width)));
