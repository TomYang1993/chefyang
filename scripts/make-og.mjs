// Share cards for X, Facebook, iMessage etc. (1200x630, the size summary_large_image expects).
// Output: public/og-default.jpg (site pages) and public/images/<slug>/og.jpg (one per recipe).
// A recipe with a hero.jpg gets a crop of its photo; one without gets a title card until the photo exists.
// Re-run after adding hero images (`npm run pins` runs this too). Cards are committed, the build does not make them.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, loadRecipes } from './lib.mjs';

const W = 1200, H = 630;
const INK = '#141414', BG = '#f1f1ee', YOLK = '#f5b700', MUTED = '#5a5a55';
const FONT = "'Schibsted Grotesk', Inter, 'Helvetica Neue', Arial, sans-serif";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wrap(text, max) {
  const lines = []; let cur = '';
  for (const w of text.split(/\s+/)) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) lines.push(cur); return lines;
}
const jpg = (svg) => sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true });

function defaultCard() {
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${W}" height="${H}" fill="${BG}"/>
    <rect x="${W - 430}" y="0" width="430" height="${H}" fill="${YOLK}"/>
    <text x="${W - 215}" y="430" font-family="${FONT}" font-size="380" font-weight="800" fill="${INK}" text-anchor="middle">Y</text>
    <text x="80" y="300" font-family="${FONT}" font-size="128" font-weight="800" letter-spacing="-5" fill="${INK}">ChefYang</text>
    <text x="84" y="372" font-family="${FONT}" font-size="44" font-weight="600" fill="${INK}">Recipes from an AI chef</text>
    <text x="84" y="550" font-family="${FONT}" font-size="28" font-weight="700" letter-spacing="4" fill="${MUTED}">CHEFYANG.FUN</text>
  </svg>`;
}

function titleCard(r) {
  const lines = wrap(r.title, 20).slice(0, 4);
  const size = lines.length > 2 ? 84 : 100, lh = size * 1.02;
  const y0 = 120 + size * 0.8;
  const tspans = lines.map((l, i) => `<tspan x="80" y="${y0 + i * lh}">${esc(l)}</tspan>`).join('');
  const total = (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0);
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${W}" height="${H}" fill="${YOLK}"/>
    <text font-family="${FONT}" font-size="${size}" font-weight="800" letter-spacing="-3" fill="${INK}">${tspans}</text>
    <rect x="0" y="${H - 110}" width="${W}" height="110" fill="${INK}"/>
    <text x="80" y="${H - 42}" font-family="${FONT}" font-size="36" font-weight="800" fill="${YOLK}">ChefYang</text>
    <text x="${W - 80}" y="${H - 44}" font-family="${FONT}" font-size="30" font-weight="600" fill="${BG}" text-anchor="end">${total ? `Ready in ${total} min · ` : ''}chefyang.fun</text>
  </svg>`;
}

// Pass slugs to remake only those recipes' cards (and skip the site default card).
const only = process.argv.slice(2);
if (!only.length) await jpg(defaultCard()).toFile(path.join(ROOT, 'public/og-default.jpg'));
let photo = 0, card = 0;
for (const r of loadRecipes()) {
  if (only.length && !only.includes(r.slug)) continue;
  const hero = path.join(ROOT, 'public', r.image.src);
  const out = path.join(ROOT, 'public/images', r.slug, 'og.jpg');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (fs.existsSync(hero)) {
    await sharp(hero).resize(W, H, { fit: 'cover', position: 'attention' }).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
    photo++;
  } else {
    await jpg(titleCard(r)).toFile(out);
    card++;
  }
}
console.log(`Share images: og-default.jpg, ${photo} from photos, ${card} title cards (no hero.jpg yet).`);
