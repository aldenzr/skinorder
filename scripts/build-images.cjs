// Responsive derivatives. Never upscales: widths above the source width are skipped.
const sharp = require('sharp'); const fs = require('fs'); const path = require('path');
const OUT = 'public/img'; const manifest = {};
const jobs = [
  ...fs.readdirSync('assets-src/cutouts-final').map(f => ({ src: 'assets-src/cutouts-final/' + f, key: 'p/' + f.replace('.png', ''), widths: [200, 400, 700, 1000] })),
  ...['hero-a2', 'portrait-2', 'hands', 'tex-gel', 'tex-serum', 'tex-cream', 'tex-lotion', 'hero-a3', 'hero-palm', 'd-hero', 'd-profile', 'd-night', 'd-skin', 'd-glow', 'd-arm', 'd-wall', 'd-leaf', 'd-neck', 'r-morning', 'r-night'].map(f => ({ src: `assets-src/stock/${f}.jpg`, key: 's/' + f, widths: [640, 1080, 1600, 2400, 3200, 3840] })),
  // Background removed locally with rembg (open source), from Pexels photos hero-a3, d-profile, d-smile (3763156) and portrait-2.
  // Hero: user-supplied photo, upscaled 4x with Real-ESRGAN (open source) and cut out with rembg.
  { src: 'assets-src/faces/hero-palm-cut.png', key: 'f/hero-palm-cut', widths: [640, 1080, 1600, 2400, 3200, 3840] },
  // The same hero cutout split at the wrist so the hand can move on its own: body (full canvas) + hand (cropped).
  { src: 'assets-src/faces/hero-palm-body.png', key: 'f/hero-palm-body', widths: [640, 1080, 1600, 2400, 3200, 3840] },
  { src: 'assets-src/faces/hero-palm-hand.png', key: 'f/hero-palm-hand', widths: [400, 800, 1200] },
  // Hero model (client-supplied photo): cut out, skin graded a shade warmer, old bottle removed (classic edits),
  // upscaled with Lanczos. Full 16:9 canvas, transparent; the page supplies the background.
  { src: 'assets-src/faces/hero-model.png', key: 'f/hero-model', widths: [640, 1080, 1600, 2400, 2880, 3840] },
  { src: 'assets-src/faces/hero-after.png', key: 'f/hero-after', widths: [640, 1080, 1600, 2400, 2880, 3840] },
  { src: 'assets-src/faces/hero-after-thumb2.png', key: 'f/hero-after-thumb2', widths: [640, 1080, 1600, 2400, 2880, 3840] },
  // The hand region of the same canvas holding each Skinorder product (crop rect lives in src/v3/heroHold.ts).
  ...fs.readdirSync('assets-src/faces').filter((f) => f.startsWith('hold-')).map((f) => ({ src: 'assets-src/faces/' + f, key: 'f/' + f.replace('.png', ''), widths: [240, 480] })),
  // Section 3 editorial plates: Skinorder products in a plaster studio set, rendered locally in Blender (no photos, no AI).
  ...['ed-ritual', 'ed-hand', 'ed-plinth'].map(f => ({ src: `assets-src/editorial/${f}.jpg`, key: 'e/' + f, widths: [640, 1080, 1600, 2400] })),
  // Section 3 editorial plates (Dec 30 photoshoot): user-selected Blender renders, used byte-for-byte as the sources.
  // AVIF at q72: q62 smears the small label type.
  ...['ed-shoot-cleanser', 'ed-shoot-linen', 'ed-shoot-exfoliant'].map(f => ({ src: `assets-src/editorial/${f}.jpg`, key: 'e/' + f, widths: [640, 1080, 1600], aq: 72 })),
  // Shop editorial photo: Pexels 6954633 by Olha Ruskykh (Pexels License), unedited original 3936x2624.
  { src: 'assets-src/stock/shop-ritual.jpg', key: 's/shop-ritual', widths: [640, 1080, 1600, 2400, 3200, 3840] },
  // Reviews photo: Pexels 6954624 by Olha Ruskykh (Pexels License), unedited original 2624x3936.
  { src: 'assets-src/stock/r-review.jpg', key: 's/r-review', widths: [640, 1080, 1600, 2400] },
  ...['face-front', 'face-profile', 'face-smile', 'noor'].map(f => ({ src: `assets-src/faces/${f}.png`, key: 'f/' + f, widths: [640, 1080, 1600, 2400] })),
];
// ONLY=key1,key2 rebuilds just those images and keeps the rest of the manifest
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
if (only) Object.assign(manifest, JSON.parse(fs.readFileSync('src/data/images.json', 'utf8')));
(async () => {
  for (const j of jobs.filter((j) => !only || only.includes(j.key))) {
    const meta = await sharp(j.src).metadata(); const ws = j.widths.filter(w => w <= meta.width);
    if (!ws.includes(meta.width) && meta.width < j.widths[j.widths.length - 1]) ws.push(meta.width);
    const dir = path.join(OUT, path.dirname(j.key)); fs.mkdirSync(dir, { recursive: true });
    for (const w of ws) {
      const base = path.join(OUT, `${j.key}-${w}`);
      const im = sharp(j.src).resize({ width: w });
      await im.clone().avif({ quality: j.aq || 62, effort: 4 }).toFile(base + '.avif');
      await im.clone().webp({ quality: 84 }).toFile(base + '.webp');
    }
    manifest[j.key] = { w: meta.width, h: meta.height, widths: ws };
    console.log(j.key, meta.width + 'x' + meta.height, '->', ws.join(','));
  }
  fs.writeFileSync('src/data/images.json', JSON.stringify(manifest, null, 1));
})();
