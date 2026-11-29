/* SakuKu — pekerja OCR (berjalan di latar belakang, tidak membekukan layar)
 * Mesin: PaddleOCR PP-OCRv4 (deteksi + pengenalan teks) via ONNX Runtime Web (WebAssembly).
 * Model dikompres (int8) agar ringan. Semua proses terjadi di perangkat, tanpa internet.
 */
import * as ort from '../vendor/paddle/ort.wasm.bundle.min.mjs';

const BASE = new URL('../vendor/paddle/', import.meta.url).href;
ort.env.wasm.wasmPaths = { wasm: BASE + 'ort-wasm-simd-threaded.wasm' };
ort.env.wasm.numThreads = 1;
let det = null, rec = null, dict = null, initP = null;

async function fetchBytes(url, label, weight, offset) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('fetch ' + url);
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    parts.push(value); got += value.length;
    postMessage({ type: 'progress', stage: label, p: offset + weight * Math.min(1, got / total) });
  }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length }
  return out;
}
function init() {
  if (initP) return initP;
  initP = (async () => {
    const [d, r, k] = await Promise.all([
      fetchBytes(BASE + 'det.onnx', 'model', 0.25, 0),
      fetchBytes(BASE + 'rec.onnx', 'model', 0.5, 0.25),
      fetch(BASE + 'keys.txt').then((x) => x.text())
    ]);
    postMessage({ type: 'progress', stage: 'model', p: 0.8 });
    const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    det = await ort.InferenceSession.create(d, opt);
    rec = await ort.InferenceSession.create(r, opt);
    dict = k.replace(/\r/g, '').split('\n');
    if (dict[dict.length - 1] === '') dict.pop();
    dict.push(' ');
    postMessage({ type: 'progress', stage: 'model', p: 1 });
  })();
  initP.catch(() => { initP = null });
  return initP;
}

/* ---------- Deteksi area teks (DBNet) ---------- */
async function detect(img) {
  const { w, h, data } = img, n = w * h, x = new Float32Array(3 * n);
  const M = [0.485, 0.456, 0.406], S = [0.229, 0.224, 0.225];
  for (let i = 0; i < n; i++) {
    const r = data[i * 4] / 255, g = data[i * 4 + 1] / 255, b = data[i * 4 + 2] / 255;
    x[i] = (b - M[0]) / S[0]; x[n + i] = (g - M[1]) / S[1]; x[2 * n + i] = (r - M[2]) / S[2];
  }
  const out = await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, h, w]) });
  const prob = out[det.outputNames[0]].data;
  // komponen terhubung pada peta probabilitas
  const lab = new Int32Array(n), stack = new Int32Array(n), boxes = [], angles = [];
  let id = 0;
  for (let s = 0; s < n; s++) {
    if (lab[s] || prob[s] <= 0.3) continue;
    id++; let sp = 0; stack[sp++] = s; lab[s] = id;
    let cnt = 0, sum = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    while (sp) {
      const p = stack[--sp], px = p % w, py = (p / w) | 0;
      cnt++; sum += prob[p]; sx += px; sy += py; sxx += px * px; syy += py * py; sxy += px * py;
      if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      if (px > 0) { const q = p - 1; if (!lab[q] && prob[q] > 0.3) { lab[q] = id; stack[sp++] = q } }
      if (px < w - 1) { const q = p + 1; if (!lab[q] && prob[q] > 0.3) { lab[q] = id; stack[sp++] = q } }
      if (py > 0) { const q = p - w; if (!lab[q] && prob[q] > 0.3) { lab[q] = id; stack[sp++] = q } }
      if (py < h - 1) { const q = p + w; if (!lab[q] && prob[q] > 0.3) { lab[q] = id; stack[sp++] = q } }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (cnt < 8 || Math.min(bw, bh) < 3 || sum / cnt < 0.55) continue;
    // kemiringan baris dari momen piksel
    if (bw > 4 * bh && bw > 30) {
      const mx = sx / cnt, my = sy / cnt, cxx = sxx / cnt - mx * mx, cyy = syy / cnt - my * my, cxy = sxy / cnt - mx * my;
      angles.push({ a: 0.5 * Math.atan2(2 * cxy, cxx - cyy) * 180 / Math.PI, wt: bw });
    }
    const d = (bw * bh * 1.6) / (2 * (bw + bh)); // "unclip" ala DBNet
    boxes.push([Math.max(0, x0 - d), Math.max(0, y0 - d), Math.min(w, x1 + 1 + d), Math.min(h, y1 + 1 + d)]);
  }
  let angle = 0;
  if (angles.length >= 3) {
    angles.sort((a, b) => a.a - b.a);
    const tot = angles.reduce((s, a) => s + a.wt, 0); let acc = 0;
    for (const a of angles) { acc += a.wt; if (acc >= tot / 2) { angle = a.a; break } }
  }
  return { boxes, angle };
}

/* ---------- Pengenalan teks (SVTR + CTC) ---------- */
function cropTensor(img, b, W, H, out, off) {
  const { data, w } = img, [x0, y0, x1, y1] = b, fx = (x1 - x0) / W, fy = (y1 - y0) / H, plane = H * W;
  for (let j = 0; j < H; j++) {
    const yy = Math.min(img.h - 1.001, y0 + (j + 0.5) * fy - 0.5), yi = Math.max(0, Math.floor(yy)), ty = Math.max(0, yy - yi);
    for (let i = 0; i < W; i++) {
      const xx = Math.min(w - 1.001, x0 + (i + 0.5) * fx - 0.5), xi = Math.max(0, Math.floor(xx)), tx = Math.max(0, xx - xi);
      const a = (yi * w + xi) * 4, c = a + w * 4;
      for (let ch = 0; ch < 3; ch++) {
        const k = 2 - ch; // BGR
        const v = (data[a + k] * (1 - tx) + data[a + 4 + k] * tx) * (1 - ty) + (data[c + k] * (1 - tx) + data[c + 4 + k] * tx) * ty;
        out[off + ch * plane + j * W + i] = v / 127.5 - 1;
      }
    }
  }
}
async function recognize(img, boxes) {
  const H = 48, items = boxes.map((b, i) => {
    const bw = b[2] - b[0], bh = b[3] - b[1];
    return { i, b, W: Math.max(16, Math.min(1600, Math.round(H * bw / Math.max(1, bh)))) };
  }).sort((a, b) => a.W - b.W);
  const res = new Array(boxes.length), BATCH = 6;
  for (let s = 0; s < items.length; s += BATCH) {
    const group = items.slice(s, s + BATCH), W = group[group.length - 1].W, size = 3 * H * W;
    const x = new Float32Array(size * group.length);
    group.forEach((g, k) => {
      if (g.W === W) cropTensor(img, g.b, W, H, x, k * size);
      else { // isi area kosong dengan 0 (abu-abu), sama seperti PaddleOCR
        const tmp = new Float32Array(3 * H * g.W); cropTensor(img, g.b, g.W, H, tmp, 0);
        for (let ch = 0; ch < 3; ch++) for (let j = 0; j < H; j++) x.set(tmp.subarray(ch * H * g.W + j * g.W, ch * H * g.W + (j + 1) * g.W), k * size + ch * H * W + j * W);
      }
    });
    const out = await rec.run({ [rec.inputNames[0]]: new ort.Tensor('float32', x, [group.length, 3, H, W]) });
    const o = out[rec.outputNames[0]], [, T, C] = o.dims, p = o.data;
    group.forEach((g, k) => {
      let text = '', last = 0, cs = 0, cn = 0;
      const Tk = Math.ceil(T * g.W / W); // abaikan bagian tambalan
      for (let t = 0; t < Tk; t++) {
        let best = 0, bv = -1, base = (k * T + t) * C;
        for (let c = 0; c < C; c++) { const v = p[base + c]; if (v > bv) { bv = v; best = c } }
        if (best !== 0 && best !== last) { text += dict[best - 1] || ''; cs += bv; cn++ }
        last = best;
      }
      res[g.i] = { text, conf: cn ? cs / cn : 0, box: g.b };
    });
    postMessage({ type: 'progress', stage: 'read', p: Math.min(1, (s + group.length) / items.length) });
  }
  return res;
}

onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'init') { await init(); postMessage({ type: 'ready' }); return }
    if (m.type === 'ocr') {
      await init();
      postMessage({ type: 'progress', stage: 'detect', p: 0 });
      const { boxes, angle } = await detect(m.det);
      if (m.allowRotate && Math.abs(angle) > 0.8 && Math.abs(angle) < 30) { postMessage({ type: 'rotate', angle }); return }
      const sx = m.img.w / m.det.w, sy = m.img.h / m.det.h;
      const big = boxes.map((b) => [b[0] * sx, b[1] * sy, b[2] * sx, b[3] * sy]);
      const lines = await recognize(m.img, big);
      postMessage({ type: 'result', lines: lines.filter((l) => l.text && l.conf > 0.45), angle });
    }
  } catch (err) {
    postMessage({ type: 'error', message: String(err && err.message || err) });
  }
};
