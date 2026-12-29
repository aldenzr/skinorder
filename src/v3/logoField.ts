/* ── The symbol's own unfolding ───────────────
   Distance fields of four shapes, all made in the browser from the original symbol's path
   (no image is shipped), each one a little calmer than the last:
     L  the symbol itself
     S  the symbol softened: its dark spaces (her face, the hair channel) with their finest
        detail eased out, so the hair line has merged and every corner is round
     P  a pool: the same outline with the dark spaces drawn together into one soft oval
     E  the envelope: the outline alone, every inner space closed
   The outer contour (the sweep, both tips, the foot) is the same in all four. Blending
   field to field and drawing where the blend is below zero turns each shape into the
   next continuously, and because each neighbour pair is close, nothing breaks apart:
   narrow parts recede from their tips, the pool shrinks to a single point.
   Two images carry them (three fields each, P in both, so the hand-over is exact);
   per frame only one colour matrix changes. */

export interface LogoField {
  blobs: [Blob, Blob] // PNGs of the fields, each channel 0.5 − sd / (2R): [R L, G S, B P] and [R P, G E]
  urls: [string, string] // blob: URLs for them, made on the page (a worker's URLs end with the worker)
  x: number // the image's box, symbol units
  y: number
  w: number
  h: number
  unit: number // symbol units per field pixel
  W: number // field size, pixels
  H: number
  env: Float32Array // the envelope's signed distance per pixel (for the cover test)
  // every field image is grey (one value in R = G = B): a browser drawing to a wide-gamut display converts
  // an image's colours before its filters see them, which mixes channels but leaves greys exactly as they are
  blobD: Blob // E2: the window (L with its dark spaces filled)
  urlD: string
  blobV: Blob // the drain layer's timing, high byte (held to 16 bits across this and blobVL)
  blobVL: Blob // the timing, low byte
  blobVD: Blob // D: the dark spaces
  urlV: string
  pathE: string // E2's outline as a vector path (symbol units): the window, crisp at any size
  box: [number, number, number, number] // E2's outline bounds (symbol units)
  far: [number, number] // E2's farthest point from the opening, along the way into the dark spaces
  vg: number // a low percentile of the timing's slope, per symbol unit (sets the front's edge to about a pixel)
  mouth: [number, number] // where the dark spaces meet the envelope's edge (symbol units)
  dc: [number, number] // the dark spaces' centre of mass
  dInfo: string
  gmax: number // longest way out, symbol units
  dbg?: { vv: Float32Array; isSrc: Uint8Array; sdD: Float64Array }
}

export const FIELD_R = 200 // distance range held in a channel, symbol units
const CLOSE_R = 190 // the envelope: the symbol closed with a disc this size
const MARGIN = 240 // room around the inked box
/* the drain's settings (symbol units unless noted) */
export const DRAIN = {
  alpha: 0.6, // meniscus: how much longer the middle of a passage holds than its walls
  soft: 16, // the fronts' calm
  src: 'top', // one way out: the gap between the swoosh's tip and her head
  mode: 'mix',
  reach: 60,
  beta: 0.4, // share of the even closing (every passage narrowing together) against the plain drain
  g0: 40,
  thin: 0,
  ycut: 0.45, // the top opening lies above this share of the field's height
  sliver: 6, // a hairline along the outline thinner than this goes at once
  keep: 0, // (mix timing only) nothing outlasts the way out (slope back toward the opening)
  cone: 0.6, // ...spread as a stream, not a single line
  vsoft: 10, // a light settle of the timing
  iters: 1, // settle / enforce rounds
  flow: 1, // 1: time the drain by the outflow pressure (Poisson) instead
  cell: 6, // the pressure's grid (symbol units)
  menisc: 1, // rounded ends (0-1)
  mcap: 45, // ...over this depth from the wall (symbol units)
  wideA: 0, // even closing fades in from this local radius...
  wideB: 0, // ...to this one (symbol units); 0 = everywhere
  mouth: 20, // the opening: edge points at least this far from ink
  pocket: 8, // a pocket outside the main space must be at least this deep to count
  neck: 3, // necks thinner than this don't count as a way through
  early: 0.6, // the foot's small passages drain out of their own end, over the first 40 %
  outline: 1, // 1: only the window's outline is needed (the soft clearing); skip the drain's timing and images
}

// exact 1D squared distance transform (Felzenszwalb and Huttenlocher)
function edt1(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0
  v[0] = 0
  z[0] = -Infinity
  z[1] = Infinity
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    while (s <= z[k]) {
      k--
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    }
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = Infinity
  }
  k = 0
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]
  }
}
/** euclidean distance (pixels) from every pixel to the nearest pixel where src is true */
function dist(src: Uint8Array, W: number, H: number) {
  const g = new Float64Array(W * H)
  for (let i = 0; i < g.length; i++) g[i] = src[i] ? 0 : 1e12
  const n = Math.max(W, H)
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1)
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) f[y] = g[y * W + x]
    edt1(f, H, d, v, z)
    for (let y = 0; y < H; y++) g[y * W + x] = d[y]
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) f[x] = g[y * W + x]
    edt1(f, W, d, v, z)
    for (let x = 0; x < W; x++) g[y * W + x] = Math.sqrt(d[x])
  }
  return g
}
/** signed distance (pixels, negative inside) of a set, with its edge placed by coverage */
function signed(cov: Float64Array, W: number, H: number) {
  const N = W * H, ink = new Uint8Array(N), out = new Uint8Array(N)
  for (let i = 0; i < N; i++) (ink[i] = cov[i] >= 0.5 ? 1 : 0), (out[i] = 1 - ink[i])
  const dOut = dist(ink, W, H), dIn = dist(out, W, H)
  const sd = new Float64Array(N)
  for (let i = 0; i < N; i++) sd[i] = (ink[i] ? -(dIn[i] - 0.5) : dOut[i] - 0.5) + (0.5 - cov[i])
  return sd
}

/** separable gaussian (three box passes each way), in place on a float grid; r in pixels */
function blur(g: Float64Array, W: number, H: number, sigma: number) {
  // three boxes of width w approximate a gaussian of this sigma
  const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2))
  const tmp = new Float64Array(Math.max(W, H))
  const pass = (n: number, get: (i: number) => number, set: (i: number, v: number) => void) => {
    for (let i = 0; i < n; i++) tmp[i] = get(i)
    let acc = 0
    for (let i = -r; i <= r; i++) acc += tmp[Math.min(n - 1, Math.max(0, i))]
    for (let i = 0; i < n; i++) {
      set(i, acc / (2 * r + 1))
      acc += tmp[Math.min(n - 1, i + r + 1)] - tmp[Math.max(0, i - r)]
    }
  }
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < H; y++) pass(W, (x) => g[y * W + x], (x, v) => (g[y * W + x] = v))
    for (let x = 0; x < W; x++) pass(H, (y) => g[y * W + x], (y, v) => (g[y * W + x] = v))
  }
}

/** a shape with the envelope's outline and the dark spaces blurred by sigma (symbol units), keeping where they are denser than theta */
function pooled(cov: Float64Array, covE: Float64Array, W: number, H: number, unit: number, sigma: number, theta: number) {
  const N = W * H
  const pool = new Float64Array(N)
  for (let i = 0; i < N; i++) pool[i] = Math.max(0, covE[i] - cov[i])
  blur(pool, W, H, sigma / unit)
  const out = new Float64Array(N)
  for (let i = 0; i < N; i++) out[i] = Math.min(covE[i], 1 - Math.max(0, Math.min(1, (pool[i] - theta) * 12 + 0.5)))
  return out
}
const SOFT = { sigma: 45, theta: 0.6 } // S: only the finest detail eased out
const POOL = { sigma: 130, theta: 0.6 } // P: one soft oval

/** local thickness (pixels): the largest inscribed disc covering each point, discs centred on the ridge of m */
function thickness(m: Float64Array, W: number, H: number) {
  const N = W * H
  const R = new Float64Array(N)
  const ridge: number[] = []
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const q = y * W + x, v = m[q]
    if (v < 1) continue
    let ok = true
    for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (!ox && !oy) continue
      if (m[q + oy * W + ox] > v + 0.6 * Math.hypot(ox, oy)) { ok = false; break }
    }
    if (ok) ridge.push(q)
  }
  ridge.sort((p1, p2) => m[p2] - m[p1])
  for (const q of ridge) {
    const v = m[q], cx0 = q % W, cy0 = (q - cx0) / W, r = Math.ceil(v + 1.5)
    for (let y = Math.max(0, cy0 - r); y <= Math.min(H - 1, cy0 + r); y++) for (let x = Math.max(0, cx0 - r); x <= Math.min(W - 1, cx0 + r); x++) {
      const k = y * W + x
      if (R[k] < v && (x - cx0) ** 2 + (y - cy0) ** 2 <= (v + 1.5) * (v + 1.5)) R[k] = v
    }
  }
  for (let q = 0; q < N; q++) if (R[q] < m[q]) R[q] = m[q]
  return R
}

/** builds the fields; runs in a worker (OffscreenCanvas) or, failing that, on the page */
export async function buildField(d: string, unit: number, box = { x: 537, y: 234, w: 880, h: 1530 }, opts = DRAIN): Promise<LogoField> {
  const x0 = box.x - MARGIN, y0 = box.y - MARGIN
  const W = Math.ceil((box.w + 2 * MARGIN) / unit), H = Math.ceil((box.h + 2 * MARGIN) / unit)
  const N = W * H
  const cv = new OffscreenCanvas(W, H)
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  ctx.setTransform(1 / unit, 0, 0, 1 / unit, -x0 / unit, -y0 / unit)
  ctx.fillStyle = '#fff'
  ctx.fill(new Path2D(d), 'evenodd')
  const px = ctx.getImageData(0, 0, W, H).data
  const cov = new Float64Array(N)
  for (let i = 0; i < N; i++) cov[i] = px[i * 4] / 255
  const sdL = signed(cov, W, H) // the symbol, field pixels

  // the envelope: grow by CLOSE_R, then shrink back by CLOSE_R (a morphological closing)
  const r = CLOSE_R / unit
  const grown = new Uint8Array(N)
  for (let i = 0; i < N; i++) grown[i] = sdL[i] < r ? 0 : 1 // 1 = outside the grown symbol
  const dToOutside = dist(grown, W, H)
  const covE = new Float64Array(N)
  for (let i = 0; i < N; i++) covE[i] = Math.max(0, Math.min(1, dToOutside[i] - r + 0.5))
  // round off the closing's own seams (it leaves a small hard ledge where it bridges a notch)
  blur(covE, W, H, 14 / unit)
  for (let i = 0; i < N; i++) covE[i] = Math.max(0, Math.min(1, (covE[i] - 0.36) * 3 + 0.5)) // a hair past the ink, so the tip of her head is taken in smoothly rather than left as a tick
  // keep every inked pixel (closing never loses ink; this also keeps the finest tips exact)
  for (let i = 0; i < N; i++) covE[i] = Math.max(covE[i], cov[i])
  const sdE = signed(covE, W, H)


  const env = new Float32Array(N)
  const enc = (sd: number) => Math.max(0, Math.min(255, Math.round((0.5 - (sd * unit) / (2 * FIELD_R)) * 255)))
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const pack = async (r: Float64Array, g: Float64Array, b: Float64Array | null) => {
    const img = ctx.createImageData(W, H)
    for (let i = 0; i < N; i++) {
      img.data[i * 4] = enc(r[i])
      img.data[i * 4 + 1] = enc(g[i])
      img.data[i * 4 + 2] = b ? enc(b[i]) : 0
      img.data[i * 4 + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    return cv.convertToBlob({ type: 'image/png' })
  }
  for (let i = 0; i < N; i++) env[i] = sdE[i] * unit
  // D: the dark spaces, E minus L (coverage arithmetic, so E minus D is L to the pixel)
  const covD = new Float64Array(N)
  for (let i = 0; i < N; i++) covD[i] = Math.max(0, covE[i] - cov[i])
  {
    // the hairline between the ink and the closing's outline is not a dark space: leave it out of D (and of the
    // window), so the window's edge is the symbol's own edge wherever there is ink
    const sd0 = signed(covD, W, H)
    const m0 = new Float64Array(N)
    for (let i = 0; i < N; i++) m0[i] = Math.max(0, -sd0[i])
    const R0 = thickness(m0, W, H)
    const r = opts.sliver / unit
    for (let i = 0; i < N; i++) {
      if (sdE[i] < -2 * r) continue
      const k = Math.max(0, Math.min(1, (R0[i] - r * 0.5) / (r * 0.5)))
      covD[i] *= k
    }
  }
  let sdD = signed(covD, W, H)
  const covE2 = new Float64Array(N)
  for (let i = 0; i < N; i++) covE2[i] = Math.min(1, cov[i] + covD[i])
  let sdE2 = signed(covE2, W, H) // L with its dark spaces filled: E2 minus D is L
  let mx = 0, my = 0, mn = 0, cx = 0, cy = 0, cn = 0
  const pts: number[] = []
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = j * W + i
    if (sdD[q] < 0) {
      cx += i; cy += j; cn++
      if (sdE2[q] > -2.5 && sdL[q] > 4) { mx += i; my += j; mn++; if (mn % 3 === 0) pts.push(Math.round(x0 + i * unit), Math.round(y0 + j * unit)) }
    }
  }
  const mouth: [number, number] = [x0 + (mx / mn) * unit, y0 + (my / mn) * unit]
  const dc: [number, number] = [x0 + (cx / cn) * unit, y0 + (cy / cn) * unit]
  // G: how far each point of D is from the opening, travelling inside D (Dijkstra, 16 directions)
  const g = new Float64Array(N).fill(Infinity)
  const par = new Int32Array(N).fill(-1), isSrc = new Uint8Array(N)
  let inD = (q: number) => sdD[q] < -opts.neck / unit
  const hd = new Float64Array(N * 4), hq = new Int32Array(N * 4); let hn = 0
  const push = (dd: number, q: number) => { let c = hn++; while (c > 0) { const pp = (c - 1) >> 1; if (hd[pp] <= dd) break; hd[c] = hd[pp]; hq[c] = hq[pp]; c = pp } hd[c] = dd; hq[c] = q }
  const popMin = () => { const q = hq[0], dd = hd[0]; const ld = hd[--hn], lq = hq[hn]; let c = 0; for (;;) { let m = 2 * c + 1; if (m >= hn) break; if (m + 1 < hn && hd[m + 1] < hd[m]) m++; if (hd[m] >= ld) break; hd[c] = hd[m]; hq[c] = hq[m]; c = m } hd[c] = ld; hq[c] = lq; return [dd, q] }
  for (let q = 0; q < N; q++) if (sdD[q] < 0.5 && sdL[q] > opts.mouth / unit && sdE2[q] > -2.5 && (opts.src !== 'top' || q < N * opts.ycut)) { g[q] = 0; isSrc[q] = 1; push(0, q) }
  const nb: [number, number, number][] = []
  for (const [a, b] of [[1, 0], [1, 1], [2, 1], [1, 2]]) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { nb.push([sx * a, sy * b, Math.hypot(a, b)]); if (a !== b) nb.push([sy * b, sx * a, Math.hypot(a, b)]) }
  const seen = new Set<string>(); const nbs = nb.filter(([x, y]) => { const k = x + ',' + y; if (seen.has(k)) return false; seen.add(k); return true })
  const run = () => {
  while (hn > 0) {
    const [dd, q] = popMin()
    if (dd > g[q]) continue
    const i = q % W, j = (q - i) / W
    for (const [ox, oy, w] of nbs) {
      const ii = i + ox, jj = j + oy
      if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue
      const r2 = jj * W + ii
      if (!inD(r2)) continue
      const nd = dd + w
      if (nd < g[r2]) { g[r2] = nd; par[r2] = q; push(nd, r2) }
    }
  }
  }
  run()
  // the small passages that only reach the outside elsewhere (the foot): each drains out of its own end, early
  const g2 = new Float64Array(N).fill(Infinity)
  const pockets: string[] = []
  {
    const gm = Float64Array.from(g)
    inD = (q: number) => sdD[q] < 1.5 && !(gm[q] < Infinity)
    g.fill(Infinity)
    for (let q = 0; q < N; q++) if (inD(q) && sdE2[q] > -2.5 && sdL[q] > 1) { g[q] = 0; push(0, q) }
    run()
    for (let q = 0; q < N; q++) { g2[q] = g[q]; g[q] = gm[q] }
    // list the pockets the second pass found (debug)
    const lab = new Int32Array(N).fill(-1); const st: number[] = []; let nc = 0
    const deepOf: number[] = []
    for (let q = 0; q < N; q++) if (g2[q] < Infinity && lab[q] < 0) {
      let area = 0, x0b = 1e9, y0b = 1e9, x1b = -1, y1b = -1, deep = 0; st.push(q); lab[q] = nc
      while (st.length) { const r = st.pop()!; area++; const x = r % W, y = (r - x) / W; x0b = Math.min(x0b, x); x1b = Math.max(x1b, x); y0b = Math.min(y0b, y); y1b = Math.max(y1b, y); deep = Math.max(deep, -sdD[r])
        for (const o of [1, -1, W, -W]) { const t2 = r + o; if (t2 >= 0 && t2 < N && lab[t2] < 0 && g2[t2] < Infinity) { lab[t2] = nc; st.push(t2) } } }
      deepOf.push(deep)
      pockets.push(`#${nc} area ${area} box ${Math.round(x0 + x0b * unit)},${Math.round(y0 + y0b * unit)}-${Math.round(x0 + x1b * unit)},${Math.round(y0 + y1b * unit)} deep ${deep.toFixed(1)}px`); nc++
    }
    // only real dark spaces take part: what drains through the top, and pockets deep enough to read as a gap
    // (the foot). Shallow strips the closing laid along the outline are left out of D and of the window
    let cut = 0
    // the main space's own rim (shallower than a neck, so the passes skipped it) still belongs to it
    const reached = new Uint8Array(N)
    for (let q = 0; q < N; q++) reached[q] = gm[q] < Infinity || (lab[q] >= 0 && deepOf[lab[q]] * unit >= opts.pocket) ? 1 : 0
    const dR = dist(reached, W, H)
    const rim = opts.neck / unit + 2
    for (let q = 0; q < N; q++) if (covD[q] > 0 && dR[q] > rim) { covD[q] = 0; g2[q] = Infinity; cut++ }
    pockets.push(`cut ${cut} opts ${JSON.stringify(opts)}`)
    {
      for (let i = 0; i < N; i++) covE2[i] = Math.min(1, cov[i] + covD[i])
      // pinholes and lone specks where two antialiased edges meet: a pixel that disagrees with nearly all its
      // neighbours takes their side (in the window and in D alike)
      for (let pass = 0; pass < 2; pass++) for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
        const q = j * W + i
        let k = 0
        for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (covE2[q + o] >= 0.5) k++
        if (covE2[q] < 0.5 && k >= 6) { const add = 1 - covE2[q]; covE2[q] = 1; if (cov[q] < 0.5) covD[q] = Math.min(1, covD[q] + add) }
        else if (covE2[q] >= 0.5 && k <= 2 && cov[q] < 0.5) { covE2[q] = cov[q]; covD[q] = 0 }
      }
      sdD = signed(covD, W, H)
      sdE2 = signed(covE2, W, H)
    }
  }
  // the window's outline (E2) as a vector path, its bounds, and its far end seen from the opening
  const outline = () => {
    const traced = tracePath(sdE2, W, H, x0, y0, unit)
    // the far end of the window, seen from the opening, along the way toward the dark spaces' middle
    let far: [number, number] = [dc[0], dc[1]]
    {
      const ux = dc[0] - mouth[0], uy = dc[1] - mouth[1], ul = Math.hypot(ux, uy) || 1
      let best = -Infinity
      for (const [x, y] of traced.pts) { const pr = ((x - mouth[0]) * ux + (y - mouth[1]) * uy) / ul; if (pr > best) { best = pr; far = [mouth[0] + (ux / ul) * pr, mouth[1] + (uy / ul) * pr] } }
    }
    const ebox: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [x, y] of traced.pts) { ebox[0] = Math.min(ebox[0], x); ebox[1] = Math.min(ebox[1], y); ebox[2] = Math.max(ebox[2], x); ebox[3] = Math.max(ebox[3], y) }
    return { traced, box: ebox, far }
  }
  if (opts.outline) {
    const o = outline()
    const none = new Blob()
    return { blobs: [none, none], urls: ['', ''], x: x0, y: y0, w: W * unit, h: H * unit, unit, W, H, env, blobD: none, urlD: '', blobV: none, blobVL: none, blobVD: none, urlV: '', pathE: o.traced.d, box: o.box, far: o.far, vg: 1, mouth, dc, dInfo: pockets.join('\n'), gmax: 0 }
  }
  let g2max = 0
  for (let q = 0; q < N; q++) if (g2[q] < Infinity) g2max = Math.max(g2max, g2[q])
  let gmax = 0
  for (let q = 0; q < N; q++) if (g[q] < Infinity) gmax = Math.max(gmax, g[q])
  // soften the fronts: blur G inside D only (normalised), so each level line is a calm curve
  const gw = new Float64Array(N), wv = new Float64Array(N)
  for (let q = 0; q < N; q++) if (g[q] < Infinity) { gw[q] = g[q]; wv[q] = 1 }
  if (!opts.flow) { blur(gw, W, H, opts.soft / unit); blur(wv, W, H, opts.soft / unit) }
  const gs = new Float64Array(N)
  for (let q = 0; q < N; q++) gs[q] = g[q] < Infinity ? gw[q] / Math.max(1e-6, wv[q]) : gmax
  // a meniscus: the middle of each passage stays a little longer than its walls, so every front is a rounded tongue
  // (g + a·sdD never rises along the way out while a ≤ 1, so the dark stays in one piece)
  gmax = 0
  for (let q = 0; q < N; q++) if (g[q] < Infinity) { gs[q] = Math.max(0, gs[q] + opts.alpha * Math.min(0, sdD[q])); gmax = Math.max(gmax, gs[q]) }
  const gEnc = new Float64Array(N) // as a pseudo-distance so pack's encoder fits it: 0 → 255, 1 → 0
  const vv = new Float32Array(N).fill(1)
  if (opts.mode === 'even' || opts.mode === 'mix') {
    // every passage closes at its own pace: depth over the local width, so all of them finish together
    const m = new Float64Array(N)
    for (let q = 0; q < N; q++) m[q] = Math.max(0, -sdD[q])
    const R = opts.flow ? m : thickness(m, W, H)
    if (!opts.flow) blur(R, W, H, opts.soft / unit)
    if (!opts.flow) for (let q = 0; q < N; q++) {
      const h = sdD[q] < 0 ? Math.min(1, m[q] / Math.max(1, R[q])) : 0
      const gn = Math.min(1, gs[q] / gmax)
      const thin = opts.thin > 0 ? Math.max(0.15, Math.min(1, (R[q] * unit) / opts.thin)) : 1 // hairline passages go first
      const sl = Math.max(0, Math.min(1, (opts.sliver - R[q] * unit) / (opts.sliver / 2))) // the hairline along the outline: gone at once
      // the even closing only where the space is wide (her face): a narrow passage keeps its full width and
      // simply empties along its length, the way liquid runs out of a channel, instead of thinning from its walls
      const Ru = R[q] * unit
      const wideK = opts.wideB > opts.wideA ? Math.max(0, Math.min(1, (Ru - opts.wideA) / (opts.wideB - opts.wideA))) : 1
      const be = opts.beta * wideK * wideK * (3 - 2 * wideK)
      const v0 = opts.mode === 'mix' ? thin * ((1 - be) * gn + be * (1 - h) * Math.min(1, (gs[q] * unit) / opts.g0)) : 1 - h
      vv[q] = g[q] < Infinity ? Math.max(v0, sl) : g2[q] < Infinity ? opts.early + (1 - opts.early) * (g2[q] / (g2max || 1)) : 1
    }
    if (opts.keep > 0) {
      // nothing may outlast the way out: walking back toward the opening, the value never rises (a little slope
      // so a passage left holding the last of a pocket runs out toward the opening rather than all at once).
      // Done on the grid this leaves polygon corners, so it alternates with a settle (a blur inside D) a few
      // times; each round the values are closer to monotone, so the last enforcement barely moves anything
      const order: number[] = []
      for (let q = 0; q < N; q++) if (g[q] < Infinity && g[q] > 0) order.push(q)
      order.sort((a, b) => g[b] - g[a])
      const slope = opts.keep / (gmax || 1)
      const n8: [number, number][] = [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, Math.SQRT2], [W - 1, Math.SQRT2], [-W + 1, Math.SQRT2], [-W - 1, Math.SQRT2]]
      const enforce = () => {
        for (const q of order) {
          if (vv[q] >= 0.999) continue
          const x = q % W
          for (const [o, w] of n8) {
            const r = q + o
            if (r < 0 || r >= N || Math.abs((r % W) - x) > 1 || !(g[r] < g[q] - opts.cone * w)) continue
            const c = Math.max(0, vv[q] - slope * (g[q] - g[r]))
            if (c < vv[r]) vv[r] = c
          }
        }
      }
      const settle = (sig: number) => {
        const a = new Float64Array(N), b = new Float64Array(N)
        for (let q = 0; q < N; q++) if (g[q] < Infinity && vv[q] < 0.999) { a[q] = vv[q]; b[q] = 1 }
        blur(a, W, H, sig / unit); blur(b, W, H, sig / unit)
        for (let q = 0; q < N; q++) if (g[q] < Infinity && vv[q] < 0.999 && b[q] > 1e-6) vv[q] = a[q] / b[q]
      }
      enforce()
      for (let it = 0; it < opts.iters; it++) { settle(opts.vsoft); enforce() }
    }
    if (opts.flow) {
      // the drain as a flow: the pressure of a liquid filling D and leaving through the opening, the solution of
      // Poisson's equation (−Δp = 1 inside, p = 0 at the opening, no flow through the walls). Such a p has no
      // minimum anywhere but at the opening, so every part still dark at any moment is joined to it, and its
      // level lines are smooth curves. Timed by area, so the dark leaves at an even rate, like a steady outflow
      const cs = Math.max(1, Math.round(opts.cell / unit)) // coarse cell, field px
      const CW = Math.ceil(W / cs), CH = Math.ceil(H / cs), CN = CW * CH
      const inMain = new Float64Array(CN), isS = new Uint8Array(CN)
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const q = j * W + i, c = ((j / cs) | 0) * CW + ((i / cs) | 0)
        if (g[q] < Infinity && covD[q] > 0.5) inMain[c] += 1 / (cs * cs)
        if (isSrc[q]) isS[c] = 1
      }
      const ok = new Uint8Array(CN)
      for (let c = 0; c < CN; c++) ok[c] = inMain[c] >= 0.3 || isS[c] ? 1 : 0
      // only cells joined to the opening
      const con = new Uint8Array(CN), st: number[] = []
      for (let c = 0; c < CN; c++) if (ok[c] && isS[c]) { con[c] = 1; st.push(c) }
      while (st.length) { const c = st.pop()!; const x = c % CW; for (const o of [1, -1, CW, -CW]) { const r = c + o; if (r < 0 || r >= CN || con[r] || !ok[r] || (o === 1 && x === CW - 1) || (o === -1 && x === 0)) continue; con[r] = 1; st.push(r) } }
      const idx = new Int32Array(CN).fill(-1); const cells: number[] = []
      for (let c = 0; c < CN; c++) if (con[c] && !isS[c]) { idx[c] = cells.length; cells.push(c) }
      const n = cells.length
      const nb4 = (c: number, f: (r: number) => void) => { const x = c % CW; if (x < CW - 1) f(c + 1); if (x > 0) f(c - 1); if (c + CW < CN) f(c + CW); if (c - CW >= 0) f(c - CW) }
      const diag = new Float64Array(n)
      for (let k = 0; k < n; k++) nb4(cells[k], (r) => { if (con[r]) diag[k]++ })
      const Ax = (x: Float64Array, y: Float64Array) => { for (let k = 0; k < n; k++) { let v = diag[k] * x[k]; nb4(cells[k], (r) => { const ir = idx[r]; if (ir >= 0) v -= x[ir] }); y[k] = v } }
      // conjugate gradients, Jacobi preconditioned; right side: cell area (h² = 1 in cell units)
      const x = new Float64Array(n), r = new Float64Array(n).fill(1), z = new Float64Array(n), pp = new Float64Array(n), Ap = new Float64Array(n)
      for (let k = 0; k < n; k++) { z[k] = r[k] / diag[k]; pp[k] = z[k] }
      let rz = 0; for (let k = 0; k < n; k++) rz += r[k] * z[k]
      const r0 = Math.sqrt(n)
      let it = 0
      for (; it < 4000; it++) {
        Ax(pp, Ap); let pAp = 0; for (let k = 0; k < n; k++) pAp += pp[k] * Ap[k]
        const a = rz / pAp; let rr = 0
        for (let k = 0; k < n; k++) { x[k] += a * pp[k]; r[k] -= a * Ap[k]; rr += r[k] * r[k] }
        if (Math.sqrt(rr) < 1e-6 * r0) break
        let rz2 = 0; for (let k = 0; k < n; k++) { z[k] = r[k] / diag[k]; rz2 += r[k] * z[k] }
        const b = rz2 / rz; rz = rz2
        for (let k = 0; k < n; k++) pp[k] = z[k] + b * pp[k]
      }
      pockets.push(`flow cells ${n} iters ${it}`)
      // coarse pressure, carried a few cells past the walls so the fine grid always has neighbours to read
      const P = new Float64Array(CN).fill(NaN)
      for (let c = 0; c < CN; c++) if (con[c]) P[c] = isS[c] ? 0 : x[idx[c]]
      for (let ring = 0; ring < 4; ring++) {
        const Q = Float64Array.from(P)
        for (let c = 0; c < CN; c++) if (isNaN(P[c])) { let sum = 0, k = 0; nb4(c, (r) => { if (!isNaN(P[r])) { sum += P[r]; k++ } }); if (k) Q[c] = sum / k }
        P.set(Q)
      }
      // read it on the fine grid (bilinear between cell centres)
      const pf = new Float64Array(N).fill(NaN)
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const q = j * W + i
        if (!(g[q] < Infinity)) continue
        const fx = (i + 0.5) / cs - 0.5, fy = (j + 0.5) / cs - 0.5
        const x0c = Math.floor(fx), y0c = Math.floor(fy), tx = fx - x0c, ty = fy - y0c
        let sum = 0, wsum = 0
        for (const [dx, dy, w] of [[0, 0, (1 - tx) * (1 - ty)], [1, 0, tx * (1 - ty)], [0, 1, (1 - tx) * ty], [1, 1, tx * ty]] as const) {
          const cx = x0c + dx, cy = y0c + dy
          if (cx < 0 || cy < 0 || cx >= CW || cy >= CH) continue
          const v = P[cy * CW + cx]; if (isNaN(v) || w <= 0) continue
          sum += v * w; wsum += w
        }
        if (wsum > 0) pf[q] = sum / wsum
      }
      // a meniscus: across a passage the middle holds a little longer than the walls, so the end of the liquid
      // is a rounded tongue rather than a straight cut (scaled by the local slope of the pressure)
      if (opts.menisc > 0) {
        const add = new Float64Array(N)
        for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
          const q = j * W + i
          if (isNaN(pf[q])) continue
          const gx = (isNaN(pf[q + 1]) ? pf[q] : pf[q + 1]) - (isNaN(pf[q - 1]) ? pf[q] : pf[q - 1])
          const gy = (isNaN(pf[q + W]) ? pf[q] : pf[q + W]) - (isNaN(pf[q - W]) ? pf[q] : pf[q - W])
          const grad = Math.hypot(gx, gy) / 2
          // depth from the wall, eased to a cap: inside a passage the profile across it is a rounded arch, so
          // the liquid's end is a rounded tongue; in her wide face it only rounds the corners where a front
          // meets a wall
          const mc = opts.mcap / unit, md = Math.min(1, Math.max(0, -sdD[q]) / mc)
          add[q] = -opts.menisc * grad * mc * Math.sqrt(Math.max(0, 1 - (1 - md) * (1 - md))) // a circular arch
        }
        for (let q = 0; q < N; q++) if (!isNaN(pf[q])) pf[q] += add[q]
      }
      // time it by area: the share of the dark still to leave once the pressure falls below p
      const list: number[] = []
      for (let q = 0; q < N; q++) if (!isNaN(pf[q]) && covD[q] > 0.5) list.push(pf[q])
      list.sort((a, b) => a - b)
      const L = list.length
      const rank = (p: number) => { let lo = 0, hi = L; while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid] < p) lo = mid + 1; else hi = mid } return lo / L }
      // vv: small = holds longest. High pressure (deep inside, far from the way out) leaves first
      for (let q = 0; q < N; q++) if (!isNaN(pf[q])) vv[q] = rank(pf[q])
      // the foot's small gaps leave with the flow beside them (a breadth-first spread of its timing into them),
      // so none of them lingers as a thread after its neighbour has emptied
      {
        const qu: number[] = []
        const seen = new Uint8Array(N)
        for (let q = 0; q < N; q++) if (!isNaN(pf[q])) { seen[q] = 1; qu.push(q) }
        for (let h0 = 0; h0 < qu.length; h0++) {
          const q = qu[h0], x = q % W
          for (const o of [1, -1, W, -W]) {
            const r = q + o
            if (r < 0 || r >= N || seen[r] || (o === 1 && x === W - 1) || (o === -1 && x === 0)) continue
            if (!(sdD[r] < 2.5)) continue // D, and the pixel or two past its edge that the drain layer also covers
            seen[r] = 1; vv[r] = Math.min(1, vv[q] + 0.002); qu.push(r)
          }
        }
      }
    }
    for (let q = 0; q < N; q++) gEnc[q] = (vv[q] - 0.5) * (2 * FIELD_R) / unit
  } else for (let q = 0; q < N; q++) gEnc[q] = ((gs[q] / gmax) - 0.5) * (2 * FIELD_R) / unit
  // the timing at 16 bits, so a front never steps from level to level
  const vgs: number[] = []
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const q = j * W + i
    if (sdD[q] > -2 || vv[q] >= 0.999 || vv[q + 1] >= 0.999 || vv[q - 1] >= 0.999 || vv[q + W] >= 0.999 || vv[q - W] >= 0.999) continue
    vgs.push(Math.hypot(vv[q + 1] - vv[q - 1], vv[q + W] - vv[q - W]) / (2 * unit))
  }
  vgs.sort((a, b) => a - b)
  const vg = vgs.length ? vgs[Math.floor(vgs.length * 0.1)] : 1 / (gmax * unit)
  // each on its own canvas, so the encodes run side by side
  const grey = (val: (i: number) => number) => {
    const c2 = new OffscreenCanvas(W, H)
    const x2 = c2.getContext('2d')!
    const img = x2.createImageData(W, H)
    for (let i = 0; i < N; i++) {
      const v = val(i)
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v
      img.data[i * 4 + 3] = 255
    }
    x2.putImageData(img, 0, 0)
    return c2.convertToBlob({ type: 'image/png' })
  }
  const v16 = new Uint16Array(N)
  for (let i = 0; i < N; i++) v16[i] = Math.max(0, Math.min(65535, Math.round(vv[i] * 65535)))
  const [blobD, blobV, blobVL, blobVD] = await Promise.all([
    grey((i) => enc(sdE2[i])),
    grey((i) => v16[i] >> 8),
    grey((i) => v16[i] & 255),
    grey((i) => enc(sdD[i])),
  ])
  const { traced, box: ebox, far } = outline()
  const blobs: [Blob, Blob] = [blobD, blobD] // (the v4 chain's images are no longer made)
  return { blobs, urls: ['', ''], x: x0, y: y0, w: W * unit, h: H * unit, unit, W, H, env, blobD, urlD: '', blobV, blobVL, blobVD, urlV: '', pathE: traced.d, box: ebox, far, vg, mouth, dc, dInfo: pockets.join('\n'), gmax: gmax * unit, dbg: { vv, isSrc, sdD, g, g2, covD } as any }
}

/* where each shape is reached along the blend (0 the symbol, 1 the envelope); the spans
   are set so the outline moves at a similar pace throughout */
export const KNOTS = [0, 0.3, 0.62, 1] // L, S, P, E

/** which image to draw at t, and its channel weights [R, G, B] */
export function blendAt(t: number): { image: 0 | 1; w: [number, number, number] } {
  const [, a, b] = KNOTS
  if (t <= a) {
    const k = t / a
    return { image: 0, w: [1 - k, k, 0] }
  }
  if (t <= b) {
    const k = (t - a) / (b - a)
    return { image: 0, w: [0, 1 - k, k] }
  }
  const k = (t - b) / (1 - b)
  return { image: 1, w: [1 - k, k, 0] }
}

/** a light softening (symbol units) while the symbol's own fine geometry still leads: it rounds the
 *  meeting points as the hair line and the head join, rising and falling within the first span */
export function softAt(t: number, peak = 8) {
  const a = KNOTS[1]
  return t <= 0 || t >= a ? 0 : peak * Math.sin(Math.PI * (t / a))
}

/** feColorMatrix values for channel weights [R, G, B], grown by r symbol units, edge about one screen pixel soft. Mask: inside → black. */
export function fieldMatrix(w: [number, number, number], r: number, pxPerUnit: number) {
  const k = 2 * FIELD_R * pxPerUnit
  const thr = 0.5 - r / (2 * FIELD_R)
  const f = (v: number) => (-k * v).toFixed(4)
  const row = `${f(w[0])} ${f(w[1])} ${f(w[2])} 0 ${(0.5 + k * thr).toFixed(4)}`
  return `${row} ${row} ${row} 0 0 0 0 1`
}

/** the drain layer's filter values at progress u (0 → 1), pxPerUnit the screen scale:
 *  [D's alpha matrix, then k2 k3 k4 of the arithmetic that turns the timing's two bytes into the front's alpha] */
export function drainMatrices(F: LogoField, u: number, pxPerUnit: number): [string, string, string, string] {
  const kD = 2 * FIELD_R * pxPerUnit
  const thrD = 0.5 - 1 / pxPerUnit / (2 * FIELD_R) // a screen pixel past D's edge, so no seam shows against L
  const gk = Math.min(4000, Math.max(4, 1 / (F.vg * pxPerUnit))) // about a pixel of edge where the timing is slowest
  const eps = 0.02
  const tau = (1 + 2 * eps) * (1 - u) - eps // what is still held: timing below tau
  const hi = (255 * 256) / 65535, lo = 255 / 65535
  return [
    `0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 ${kD.toFixed(3)} 0 0 0 ${(0.5 - kD * thrD).toFixed(3)}`,
    (-gk * hi).toFixed(4),
    (-gk * lo).toFixed(5),
    (0.5 + gk * tau).toFixed(4),
  ]
}

/** is the point (symbol units) inside the envelope grown by r? */
/** the zero contour of a signed field (negative inside) as a closed SVG path in symbol units:
 *  marching squares with each crossing placed by linear interpolation (a distance field interpolates
 *  smoothly, so the outline is smooth), then thinned to within a tenth of a field pixel */
function tracePath(sd: Float64Array, W: number, H: number, x0: number, y0: number, unit: number) {
  const pt = new Map<number, [number, number]>()
  const nb = new Map<number, number[]>()
  const link = (a: number, b: number) => {
    ;(nb.get(a) ?? (nb.set(a, []), nb.get(a)!)).push(b)
    ;(nb.get(b) ?? (nb.set(b, []), nb.get(b)!)).push(a)
  }
  // edge ids: 2q a horizontal edge from pixel q to q+1, 2q+1 a vertical one from q to q+W
  const hEdge = (i: number, j: number) => {
    const q = j * W + i, id = 2 * q
    if (!pt.has(id)) { const a = sd[q], b = sd[q + 1], t = a / (a - b); pt.set(id, [i + t, j]) }
    return id
  }
  const vEdge = (i: number, j: number) => {
    const q = j * W + i, id = 2 * q + 1
    if (!pt.has(id)) { const a = sd[q], b = sd[q + W], t = a / (a - b); pt.set(id, [i, j + t]) }
    return id
  }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = sd[j * W + i] < 0, b = sd[j * W + i + 1] < 0, c = sd[(j + 1) * W + i + 1] < 0, d = sd[(j + 1) * W + i] < 0
    const k = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0)
    if (k === 0 || k === 15) continue
    const T = () => hEdge(i, j), B = () => hEdge(i, j + 1), L = () => vEdge(i, j), R = () => vEdge(i + 1, j)
    switch (k) {
      case 1: case 14: link(L(), T()); break
      case 2: case 13: link(T(), R()); break
      case 4: case 11: link(R(), B()); break
      case 8: case 7: link(B(), L()); break
      case 3: case 12: link(L(), R()); break
      case 6: case 9: link(T(), B()); break
      case 5: case 10: {
        const mid = (sd[j * W + i] + sd[j * W + i + 1] + sd[(j + 1) * W + i + 1] + sd[(j + 1) * W + i]) / 4 < 0
        if ((k === 5) === mid) { link(L(), B()); link(T(), R()) } else { link(L(), T()); link(R(), B()) }
        break
      }
    }
  }
  const seen = new Set<number>()
  const loops: [number, number][][] = []
  for (const start of nb.keys()) {
    if (seen.has(start)) continue
    const loop: [number, number][] = []
    let prev = -1, cur = start
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur)
      loop.push(pt.get(cur)!)
      const n = nb.get(cur)!
      const next = n[0] !== prev ? n[0] : n[1]
      prev = cur
      cur = next
    }
    if (loop.length > 8) loops.push(loop)
  }
  // thin each loop (Douglas-Peucker), tolerance a tenth of a field pixel
  const thin = (p: [number, number][], tol: number) => {
    const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1
    const stack = [[0, p.length - 1]]
    while (stack.length) {
      const [a, b] = stack.pop()!
      const [ax, ay] = p[a], [bx, by] = p[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1
      let worst = -1, wd = tol
      for (let k = a + 1; k < b; k++) { const dd = Math.abs((p[k][0] - ax) * dy - (p[k][1] - ay) * dx) / L; if (dd > wd) { wd = dd; worst = k } }
      if (worst >= 0) { keep[worst] = 1; stack.push([a, worst], [worst, b]) }
    }
    return p.filter((_, k) => keep[k])
  }
  // where the window's edge comes from a hard (all-or-nothing) coverage it steps along the pixel grid; a few
  // light passes of a 1-2-1 average along the loop take out those one-pixel stairs and leave real curves in place
  const smooth = (p: [number, number][], passes: number) => {
    let a = p
    for (let k = 0; k < passes; k++) {
      const n = a.length, b: [number, number][] = new Array(n)
      for (let i = 0; i < n; i++) {
        const u = a[(i - 1 + n) % n], v = a[i], w = a[(i + 1) % n]
        b[i] = [(u[0] + 2 * v[0] + w[0]) / 4, (u[1] + 2 * v[1] + w[1]) / 4]
      }
      a = b
    }
    return a
  }
  const all: [number, number][] = []
  const d = loops.map((l) => {
    const q = thin(smooth(l, 6), 0.08).map(([x, y]) => [x0 + (x + 0.5) * unit, y0 + (y + 0.5) * unit] as [number, number])
    all.push(...q)
    return 'M' + q.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + 'Z'
  }).join('')
  return { d, pts: all }
}

export function inEnvelope(F: LogoField, x: number, y: number, r = 0) {
  const i = Math.floor((x - F.x) / F.unit), j = Math.floor((y - F.y) / F.unit)
  if (i < 0 || j < 0 || i >= F.W || j >= F.H) return false
  return F.env[j * F.W + i] < r
}
