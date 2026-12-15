// Product packaging is opaque: harden the ML alpha matte and fill interior holes.
// Only the alpha channel changes; RGB pixels come from the official image untouched.
const sharp = require('sharp');
async function run(src, dst) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info; const n = w * h;
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = data[i * 4 + 3] > 60 ? 1 : 0;
  // flood fill "outside" from the border through non-solid pixels
  const out = new Uint8Array(n); const st = [];
  for (let x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); }
  for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
  while (st.length) { const p = st.pop(); if (out[p] || solid[p]) continue; out[p] = 1;
    const x = p % w, y = (p / w) | 0;
    if (x > 0) st.push(p - 1); if (x < w - 1) st.push(p + 1); if (y > 0) st.push(p - w); if (y < h - 1) st.push(p + w); }
  // interior = not outside; erode 3px to keep the soft edge from the matte
  const interior = new Uint8Array(n);
  for (let i = 0; i < n; i++) interior[i] = out[i] ? 0 : 1;
  const er = interior.slice(); const R = 3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; if (!interior[p]) continue;
    for (let d = 1; d <= R; d++) { if (x-d<0||x+d>=w||y-d<0||y+d>=h||out[p-d]||out[p+d]||out[p-d*w]||out[p+d*w]) { er[p]=0; break; } } }
  for (let i = 0; i < n; i++) { const a = data[i*4+3];
    data[i*4+3] = er[i] ? 255 : out[i] ? Math.min(a, a < 20 ? 0 : a) : Math.max(a, 200); }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png({ compressionLevel: 9 }).toFile(dst);
  const m = await sharp(dst).metadata(); console.log(dst, m.width + 'x' + m.height);
}
(async () => { for (const f of process.argv.slice(2)) await run(f, f.replace('/cutouts/', '/cutouts-final/')); })();
