// Renders the app icons and iOS launch screens from original inline art. Run: pnpm icons
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

// iPhone portrait sizes as [css width, css height, pixel ratio].
const SCREENS = JSON.parse(readFileSync(new URL("../lib/screens.json", import.meta.url), "utf8"));

const mark = (scale) => `
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g transform="rotate(-13 256 400)"><rect x="150" y="104" width="190" height="270" rx="20" fill="#e9dcbb" stroke="#7a5a1c" stroke-width="5"/></g>
    <g transform="rotate(9 256 400)">
      <rect x="165" y="100" width="190" height="270" rx="20" fill="#fbf4e0" stroke="#7a5a1c" stroke-width="5"/>
      <text x="260" y="282" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="140" fill="#33140f">13</text>
      <path d="M196 124c-8 14-24 22-24 34a13 13 0 0 0 22 9l-5 17h14l-5-17a13 13 0 0 0 22-9c0-12-16-20-24-34z" fill="#33140f"/>
    </g>
  </g>`;

const icon = (scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <defs><radialGradient id="f" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#1f8a5a"/><stop offset="1" stop-color="#062b1d"/></radialGradient></defs>
  <rect width="512" height="512" fill="url(#f)"/>
  <rect x="14" y="14" width="484" height="484" rx="70" fill="none" stroke="#cfa84a" stroke-width="8" opacity="${scale < 0.9 ? 0 : 1}"/>
  ${mark(scale)}
</svg>`;

const splash = `<div style="width:100vw;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5vw;background:#0b4630">
  <div style="width:44vw;height:44vw;border-radius:9vw;overflow:hidden;border:0.6vw solid #cfa84a">${icon(1)}</div>
  <div style="font:700 11vw Georgia,serif;color:#f0d58a">Thirteen</div></div>`;

const browser = await chromium.launch();
const shot = async (file, width, height, html, ratio = 1) => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: ratio });
  const p = await context.newPage();
  await p.setContent(`<body style="margin:0;width:100vw;height:100vh">${html}</body>`);
  writeFileSync(new URL(`../public/${file}`, import.meta.url), await p.screenshot());
  await context.close();
};
await shot("icons/icon-192.png", 192, 192, icon(1));
await shot("icons/icon-512.png", 512, 512, icon(1));
await shot("icons/maskable-512.png", 512, 512, icon(0.78));
await shot("icons/apple-touch-icon.png", 180, 180, icon(1));
for (const [w, h, r] of SCREENS) await shot(`splash/${w * r}x${h * r}.png`, w, h, splash, r);
await browser.close();
