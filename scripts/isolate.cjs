// Keep only the largest opaque object (drops separate badges/seals) and remove faint printed shadow.
const sharp = require('sharp');
(async () => { for (const f of process.argv.slice(2)) {
  const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info, n = w * h, lab = new Int32Array(n); let best = 0, bestSize = 0, id = 0;
  for (let s = 0; s < n; s++) { if (lab[s] || data[s*4+3] < 160) continue; id++; let size = 0; const st = [s]; lab[s] = id;
    while (st.length) { const p = st.pop(); size++; const x = p % w;
      for (const q of [x>0?p-1:-1, x<w-1?p+1:-1, p-w, p+w]) if (q>=0 && q<n && !lab[q] && data[q*4+3] >= 160) { lab[q]=id; st.push(q); } }
    if (size > bestSize) { bestSize = size; best = id; } }
  // dilate best component by 2px to keep its anti-aliased rim
  const keep = new Uint8Array(n); for (let i=0;i<n;i++) if (lab[i]===best) keep[i]=1;
  for (let k=0;k<2;k++){ const c=keep.slice(); for (let p=0;p<n;p++) if(!c[p]){const x=p%w; if((x>0&&c[p-1])||(x<w-1&&c[p+1])||(p>=w&&c[p-w])||(p<n-w&&c[p+w])) keep[p]=1;} }
  for (let i=0;i<n;i++) if (!keep[i]) data[i*4+3]=0;
  await sharp(data,{raw:{width:w,height:h,channels:4}}).trim({threshold:1}).png({compressionLevel:9}).toFile(f+'.tmp');
  require('fs').renameSync(f+'.tmp', f); const m = await sharp(f).metadata(); console.log(f, m.width+'x'+m.height);
}})();
