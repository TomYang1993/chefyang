// From each recipe's hero.jpg, make 3 Pinterest pins (1000x1500, text overlay) and an Instagram 1080x1350 crop.
// Output: public/images/<slug>/pin-1.jpg, pin-2.jpg, pin-3.jpg, ig.jpg, thumb.jpg (480x480 square for the recipe tiles)
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, loadRecipes } from './lib.mjs';

const W = 1000, H = 1500;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wrap(text, max) {
  const words = text.split(/\s+/); const lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) lines.push(cur); return lines;
}
// Overlays sit at the top or bottom edge only, never across the middle where the dish is.
//   top / bottom: a rounded light card inset from the edge.
//   band: an edge-to-edge ink strip along the bottom (pin 3), a different look for A/B testing.
function overlay(text, style) {
  const lines = wrap(text, 16).slice(0, 4);
  if (style === 'band') {
    const size = lines.length > 2 ? 58 : 66, lh = size * 1.08;
    const bandH = lines.length * lh + 120;
    const y0 = H - bandH;
    const tspans = lines.map((l, i) => `<tspan x="70" y="${y0 + 50 + size * 0.8 + i * lh}">${esc(l)}</tspan>`).join('');
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="${y0}" width="${W}" height="${bandH}" fill="#141414" fill-opacity="0.92"/>
    <rect x="0" y="${y0}" width="${W}" height="10" fill="#f5b700"/>
    <text font-family="Helvetica, Arial, sans-serif" font-size="${size}" font-weight="800" letter-spacing="-1" fill="#ffffff">${tspans}</text>
    <text x="70" y="${H - 34}" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="4" fill="#f5b700">CHEFYANG.FUN</text>
  </svg>`);
  }
  const size = lines.length > 3 ? 68 : 80, lh = size * 1.08;
  const blockH = lines.length * lh + 150;
  const y0 = style === 'top' ? 70 : H - blockH - 70;
  const tspans = lines.map((l, i) => `<tspan x="500" y="${y0 + 95 + i * lh}">${esc(l)}</tspan>`).join('');
  return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect x="60" y="${y0}" width="880" height="${blockH}" rx="36" fill="#fbfaf7" fill-opacity="0.94"/>
    <text font-family="Georgia, 'Times New Roman', serif" font-size="${size}" font-weight="700" fill="#16130f" text-anchor="middle">${tspans}</text>
    <text x="500" y="${y0 + blockH - 36}" font-family="Helvetica, Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="4" fill="#e4572e" text-anchor="middle">CHEFYANG.FUN</text>
  </svg>`);
}

let made = 0, missing = [];
for (const r of loadRecipes()) {
  const hero = path.join(ROOT, 'public', r.image.src);
  if (!fs.existsSync(hero)) { missing.push(r.slug); continue; }
  const dir = path.dirname(hero);
  const base = await sharp(hero).resize(W, H, { fit: 'cover', position: 'attention' }).toBuffer();
  const styles = ['top', 'bottom', 'band'];
  for (let i = 0; i < 3; i++) {
    const p = r.pins[i]; if (!p) continue;
    await sharp(base).composite([{ input: overlay(p.overlay, styles[i]) }]).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(dir, `pin-${i + 1}.jpg`));
  }
  await sharp(hero).resize(1080, 1350, { fit: 'cover', position: 'attention' }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(dir, 'ig.jpg'));
  await sharp(hero).resize(480, 480, { fit: 'cover', position: 'attention' }).jpeg({ quality: 78, mozjpeg: true }).toFile(path.join(dir, 'thumb.jpg'));
  // Re-save the hero compressed for the web.
  const web = await sharp(hero).resize(W, H, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  fs.writeFileSync(hero, web);
  made++;
}
console.log(`Pins made for ${made} recipes.` + (missing.length ? ` Missing hero.jpg: ${missing.join(', ')}` : ''));
