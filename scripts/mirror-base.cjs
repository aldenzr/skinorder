// For left-right symmetric bottles: clamp alpha in the bottom band to its mirror image across the bottle axis.
// Alpha-only edit; RGB untouched.
const sharp = require('sharp');
(async () => { for (const f of process.argv.slice(2)) {
  const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info; const A = (x, y) => data[(y * w + x) * 4 + 3];
  const y0 = Math.floor(h * 0.5); let L = 0, R = w - 1;
  while (L < w && A(L, y0) < 128) L++; while (R > 0 && A(R, y0) < 128) R--;
  const c2 = L + R; // 2*axis
  for (let y = Math.floor(h * 0.85); y < h; y++) for (let x = 0; x < w; x++) {
    const mx = c2 - x; const am = (mx >= 0 && mx < w) ? A(mx, y) : 0;
    const i = (y * w + x) * 4 + 3; if (data[i] > am) data[i] = am; }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png({ compressionLevel: 9 }).toFile(f + '.tmp');
  require('fs').renameSync(f + '.tmp', f); const m = await sharp(f).metadata(); console.log(f, 'axis', c2 / 2, m.width + 'x' + m.height);
}})();
