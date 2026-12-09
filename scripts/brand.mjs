// Renders emblem PNG/WebP, favicon and the 1200x630 OG card from SVG with sharp.
import sharp from "sharp";
import fs from "node:fs";
const emblem = fs.readFileSync("public/brand/emblem.svg");
await sharp(emblem, { density: 300 }).resize(256, 256).webp({ quality: 92 }).toFile("public/brand/emblem.webp");
await sharp(emblem, { density: 300 }).resize(512, 512).png().toFile("app/icon.png");
await sharp(emblem, { density: 300 }).resize(180, 180).flatten({ background: "#2a0811" }).png().toFile("app/apple-icon.png");
const staff = (y0, op) =>
  [0, 1, 2, 3, 4].map((i) => `<line x1="0" x2="1200" y1="${y0 + i * 16}" y2="${y0 + i * 16}" stroke="#ecc77a" stroke-opacity="${op}" stroke-width="1.4"/>`).join("");
const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs>
  <radialGradient id="g" cx="78%" cy="40%" r="80%"><stop offset="0" stop-color="#7a1d32"/><stop offset="0.55" stop-color="#3f0d1a"/><stop offset="1" stop-color="#1e050c"/></radialGradient>
  <linearGradient id="gold" x1="0" x2="1"><stop offset="0" stop-color="#f6dc96"/><stop offset="1" stop-color="#c99a45"/></linearGradient>
</defs>
<rect width="1200" height="630" fill="url(#g)"/>
${staff(470, 0.16)}${staff(90, 0.08)}
<rect x="24" y="24" width="1152" height="582" fill="none" stroke="#ecc77a" stroke-opacity="0.55" stroke-width="2"/>
<text x="80" y="170" font-family="Alegreya Sans" font-size="24" letter-spacing="7" fill="#ecc77a">SAGA DOG LABS · SCHOLA SAGA</text>
<text x="74" y="300" font-family="Cormorant SC" font-weight="600" font-size="150" fill="url(#gold)">Chorale</text>
<text x="80" y="370" font-family="Cormorant Garamond" font-size="36" fill="#f6e8cf">Harmony &amp; ear training with Bach.</text>
<text x="80" y="430" font-family="Alegreya Sans" font-size="24" fill="#e6cfc6">Chords · Bass-line dictation · Voice leading · Cadences</text>
<text x="80" y="566" font-family="Alegreya Sans" font-size="24" letter-spacing="2" fill="#ecc77a">chorale.sagadoglabs.com</text>
</svg>`;
const em = await sharp(emblem, { density: 300 }).resize(300, 300).png().toBuffer();
await sharp(Buffer.from(bg)).composite([{ input: em, left: 840, top: 160 }]).jpeg({ quality: 88 }).toFile("public/og.jpg");
console.log("brand ok");
