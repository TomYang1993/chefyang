// From each recipe's hero.jpg (standard 3:2 landscape, 1536x1024) make 3 Pinterest pins (1000x1500),
// an Instagram 4:5 image (1080x1350) and re-save the hero for the web.
// Pins never crop a landscape photo into a tall frame: they stack the photo with a text panel,
// and pin 3 adds the recipe's step photos (step-N.jpg) when they exist.
// Usage: `npm run pins` (all recipes) or `npm run pins -- <slug> [<slug>...]` (only those).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, loadRecipes } from './lib.mjs';

const W = 1000, H = 1500, HERO_W = 1536, HERO_H = 1024;
const PAPER = '#fbfaf7', INK = '#16130f', ACCENT = '#e4572e';
const only = process.argv.slice(2);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wrap(text, max) {
  const words = text.split(/\s+/); const lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) lines.push(cur); return lines;
}
// A text panel of the given height, title centred, site name under it.
function panel(text, h) {
  const lines = wrap(text, 18);
  const size = lines.length > 3 ? 62 : 74, lh = size * 1.08;
  const block = lines.length * lh + 60;
  const y0 = (h - block) / 2 + size * 0.85;
  const tspans = lines.map((l, i) => `<tspan x="500" y="${y0 + i * lh}">${esc(l)}</tspan>`).join('');
  return Buffer.from(`<svg width="${W}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${W}" height="${h}" fill="${PAPER}"/>
    <text font-family="Georgia, 'Times New Roman', serif" font-size="${size}" font-weight="700" fill="${INK}" text-anchor="middle">${tspans}</text>
    <text x="500" y="${y0 + lines.length * lh + 14}" font-family="Helvetica, Arial, sans-serif" font-size="28" font-weight="700" letter-spacing="4" fill="${ACCENT}" text-anchor="middle">CHEFYANG.FUN</text>
  </svg>`);
}
const fit = (src, w, h) => sharp(src).resize(w, h, { fit: 'cover', position: 'attention' }).toBuffer();
const canvas = () => sharp({ create: { width: W, height: H, channels: 3, background: PAPER } });
const save = (img, file) => img.jpeg({ quality: 84, mozjpeg: true }).toFile(file);

let made = 0, missing = [];
for (const r of loadRecipes()) {
  if (only.length && !only.includes(r.slug)) continue;
  const hero = path.join(ROOT, 'public', r.image.src);
  if (!fs.existsSync(hero)) { missing.push(r.slug); continue; }
  const dir = path.dirname(hero);
  const src = fs.readFileSync(hero);
  const steps = (r.steps ?? []).map((_, i) => path.join(dir, `step-${i + 1}.jpg`)).filter((f) => fs.existsSync(f));
  const [p1, p2, p3] = r.pins ?? [];
  // Pin 1: photo on top (1000x1000), title underneath.
  if (p1) await save(canvas().composite([{ input: await fit(src, W, 1000), top: 0, left: 0 }, { input: panel(p1.overlay, 500), top: 1000, left: 0 }]), path.join(dir, 'pin-1.jpg'));
  // Pin 2: title on top, a square crop of the photo underneath.
  if (p2) await save(canvas().composite([{ input: panel(p2.overlay, 500), top: 0, left: 0 }, { input: await fit(src, W, 1000), top: 500, left: 0 }]), path.join(dir, 'pin-2.jpg'));
  // Pin 3: title, the 3:2 photo, then up to two step photos side by side (or the photo again, tighter).
  if (p3) {
    const parts = [{ input: panel(p3.overlay, 420), top: 0, left: 0 }, { input: await fit(src, W, 667), top: 420, left: 0 }];
    const pick = steps.length >= 2 ? [steps[0], steps[Math.floor(steps.length / 2)]] : null;
    if (pick) { for (let i = 0; i < 2; i++) parts.push({ input: await fit(pick[i], 496, 413), top: 1091, left: i * 504 }); }
    else parts.push({ input: await fit(src, W, 413), top: 1091, left: 0 });
    await save(canvas().composite(parts), path.join(dir, 'pin-3.jpg'));
  }
  // Instagram 4:5: centre crop of the photo (shoot with the dish inside the middle half of the frame).
  await sharp(src).resize(1080, 1350, { fit: 'cover', position: 'attention' }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(dir, 'ig.jpg'));
  // Re-save the hero at the standard 3:2 size, compressed for the web.
  fs.writeFileSync(hero, await sharp(src).resize(HERO_W, HERO_H, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer());
  made++;
}
console.log(`Pins made for ${made} recipes.` + (missing.length ? ` Missing hero.jpg: ${missing.join(', ')}` : ''));
