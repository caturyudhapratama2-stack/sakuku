/* SakuKu — modul Scan Struk (v1.2)
 * Mesin utama : PaddleOCR PP-OCRv4 (js/ocr-worker.js) — akurat untuk foto HP.
 * Cadangan    : Tesseract.js (vendor/ocr) — dipakai bila HP/browser tidak mendukung mesin utama.
 * Semua proses berjalan DI PERANGKAT. Foto tidak pernah dikirim ke internet.
 */
(function () {
'use strict';
var ROOT = new URL('.', location.href).href;
var loaded = false;
function markReady() { loaded = true; try { localStorage.setItem('sakuku:ocrReady2', '1') } catch (e) {} }

/* ================= Mesin utama: PaddleOCR di Web Worker ================= */
var pw = null, pwBroken = false, pwListener = null, pwIdle = null;
function paddleWorker() {
  if (pwBroken) return null;
  if (pw) return pw;
  try {
    pw = new Worker(ROOT + 'js/ocr-worker.js', { type: 'module' });
    pw.onmessage = function (e) { if (pwListener) pwListener(e.data) };
    pw.onerror = function () { if (pwListener) pwListener({ type: 'error', message: 'worker' }) };
  } catch (e) { pwBroken = true; pw = null }
  return pw;
}
function idlePaddle() { clearTimeout(pwIdle); pwIdle = setTimeout(function () { if (pw) { pw.terminate(); pw = null } }, 120000) }
function paddleCall(msg, onProgress) {
  return new Promise(function (res, rej) {
    var w = paddleWorker(); if (!w) return rej(new Error('noworker'));
    clearTimeout(pwIdle);
    var t = setTimeout(function () { pwListener = null; rej(new Error('timeout')) }, 180000);
    pwListener = function (m) {
      if (m.type === 'progress') { if (onProgress) onProgress(m.stage, m.p); return }
      clearTimeout(t); pwListener = null; idlePaddle();
      if (m.type === 'error') rej(new Error(m.message)); else res(m);
    };
    var transfer = [];
    if (msg.det) transfer.push(msg.det.data.buffer);
    if (msg.img) transfer.push(msg.img.data.buffer);
    w.postMessage(msg, transfer);
  });
}
function supportsPaddle() {
  if (pwBroken || typeof WebAssembly !== 'object' || typeof Worker === 'undefined') return false;
  try { // WebAssembly SIMD wajib untuk ONNX Runtime
    return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
  } catch (e) { return false }
}

/* ================= Mesin cadangan: Tesseract ================= */
var twP = null, tProgress = null;
function loadScript(src) {
  return new Promise(function (res, rej) {
    if (window.Tesseract) return res();
    var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('script')) };
    document.head.appendChild(s);
  });
}
function tesseract() {
  if (twP) return twP;
  var B = ROOT + 'vendor/ocr/';
  twP = loadScript(B + 'tesseract.min.js').then(function () {
    return Tesseract.createWorker('ind', 1, { workerPath: B + 'worker.min.js', corePath: B + 'core', langPath: B + 'lang', workerBlobURL: false, gzip: true, logger: function (m) { if (tProgress) tProgress(m) } });
  }).then(function (w) { return w.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '4' }).then(function () { return w }) })
    .catch(function (e) { twP = null; throw e });
  return twP;
}

/* ================= Olah gambar ================= */
function loadImage(file) {
  return new Promise(function (res, rej) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () { res({ img: img, url: url }) };
    img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image')) };
    img.src = url;
  });
}
function canvasOf(src, sx, sy, sw, sh, W, H, angleDeg) {
  var c = document.createElement('canvas'); c.width = W; c.height = H;
  var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high';
  if (angleDeg) { x.translate(W / 2, H / 2); x.rotate(-angleDeg * Math.PI / 180); x.translate(-W / 2, -H / 2) }
  x.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
  return c;
}
/* Temukan area kertas struk (terang) di dalam foto agar latar belakang dibuang */
function findPaper(img) {
  var w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, s = Math.min(1, 240 / Math.max(w0, h0));
  var w = Math.max(1, Math.round(w0 * s)), h = Math.max(1, Math.round(h0 * s)), c = canvasOf(img, 0, 0, w0, h0, w, h, 0);
  var d = c.getContext('2d').getImageData(0, 0, w, h).data, n = w * h, g = new Uint8Array(n), hist = new Float64Array(256), i;
  for (i = 0; i < n; i++) { g[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0; hist[g[i]]++ }
  var sum = 0, sumB = 0, wB = 0, best = 0, th = 128; // ambang Otsu
  for (i = 0; i < 256; i++) sum += i * hist[i];
  for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; var wF = n - wB; if (!wF) break; sumB += i * hist[i]; var mB = sumB / wB, mF = (sum - sumB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; th = i } }
  var lab = new Int32Array(n), stack = new Int32Array(n), bestC = null, id = 0;
  for (var p0 = 0; p0 < n; p0++) {
    if (lab[p0] || g[p0] <= th) continue; id++; var sp = 0; stack[sp++] = p0; lab[p0] = id;
    var cnt = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    while (sp) {
      var p = stack[--sp], px = p % w, py = (p / w) | 0; cnt++;
      if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      if (px > 0 && !lab[p - 1] && g[p - 1] > th) { lab[p - 1] = id; stack[sp++] = p - 1 }
      if (px < w - 1 && !lab[p + 1] && g[p + 1] > th) { lab[p + 1] = id; stack[sp++] = p + 1 }
      if (py > 0 && !lab[p - w] && g[p - w] > th) { lab[p - w] = id; stack[sp++] = p - w }
      if (py < h - 1 && !lab[p + w] && g[p + w] > th) { lab[p + w] = id; stack[sp++] = p + w }
    }
    if (!bestC || cnt > bestC.cnt) bestC = { cnt: cnt, x0: x0, y0: y0, x1: x1, y1: y1 };
  }
  var full = { x: 0, y: 0, w: w0, h: h0 };
  if (!bestC) return full;
  var area = (bestC.x1 - bestC.x0 + 1) * (bestC.y1 - bestC.y0 + 1);
  if (area < n * 0.08 || area > n * 0.94 || bestC.cnt < area * 0.45) return full;
  var mx = (bestC.x1 - bestC.x0) * 0.05 + 3, my = (bestC.y1 - bestC.y0) * 0.03 + 3;
  var X0 = Math.max(0, (bestC.x0 - mx) / s), Y0 = Math.max(0, (bestC.y0 - my) / s), X1 = Math.min(w0, (bestC.x1 + 1 + mx) / s), Y1 = Math.min(h0, (bestC.y1 + 1 + my) / s);
  return { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 };
}
function rgba(c) { var d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, data: new Uint8Array(d.data.buffer) } }
function enhance(c) { // abu-abu + regangkan kontras (untuk Tesseract)
  var x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data, n = p.length / 4, hist = new Uint32Array(256), i, g = new Uint8Array(n);
  for (i = 0; i < n; i++) { g[i] = (p[i * 4] * 0.299 + p[i * 4 + 1] * 0.587 + p[i * 4 + 2] * 0.114) | 0; hist[g[i]]++ }
  var lo = 0, hi = 255, acc = 0;
  for (i = 0; i < 256; i++) { acc += hist[i]; if (acc > n * 0.02) { lo = i; break } } acc = 0;
  for (i = 255; i >= 0; i--) { acc += hist[i]; if (acc > n * 0.02) { hi = i; break } }
  var r = Math.max(1, hi - lo);
  for (i = 0; i < n; i++) { var y = (g[i] - lo) * 255 / r; p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = y < 0 ? 0 : y > 255 ? 255 : y }
  x.putImageData(d, 0, 0); return c;
}
function r32(v) { return Math.max(32, Math.round(v / 32) * 32) }

/* Satukan kotak teks yang sebaris menjadi baris teks */
function toRows(lines) {
  var items = lines.map(function (l) { var b = l.box; return { t: l.text, x0: b[0], x1: b[2], yc: (b[1] + b[3]) / 2, h: b[3] - b[1] } }).sort(function (a, b) { return a.yc - b.yc });
  var rows = [];
  items.forEach(function (it) {
    var best = null, bd = 1e9;
    rows.forEach(function (r) { var d = Math.abs(r.yc - it.yc); if (d < 0.5 * Math.min(r.h, it.h) && d < bd) { bd = d; best = r } });
    if (best) { best.items.push(it); best.yc = (best.yc * (best.items.length - 1) + it.yc) / best.items.length } else rows.push({ yc: it.yc, h: it.h, items: [it] });
  });
  return rows.sort(function (a, b) { return a.yc - b.yc }).map(function (r) {
    r.items.sort(function (a, b) { return a.x0 - b.x0 });
    var s = '', prev = null;
    r.items.forEach(function (it) { if (prev) s += (it.x0 - prev.x1 > r.h * 1.2) ? '   ' : ' '; s += it.t; prev = it });
    return s;
  }).join('\n');
}
function normText(s) {
  return s.replace(/[！-～]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0) })
    .replace(/[，、]/g, ',').replace(/[。．]/g, '.').replace(/　/g, ' ')
    .replace(/[^\x09\x0A\x20-\x7E]/g, '');
}

/* ================= Membaca angka, tanggal, toko, kategori ================= */
function fixDigits(s) { return s.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8') }
function toNumber(tok) {
  var t = fixDigits(tok).replace(/[^\d.,]/g, '');
  if (!/\d/.test(t)) return null;
  t = t.replace(/^[.,]+|[.,]+$/g, '');
  t = t.replace(/[.,]\d{2}$/, function (m, off) { return /[.,]/.test(t.slice(0, off)) || t.slice(0, off).length >= 4 ? '' : m });
  if (/^\d{1,3}([.,]\d{3})+$/.test(t) || /^\d+$/.test(t)) return +t.replace(/[.,]/g, '');
  return null;
}
var NUM_RE = /(?:rp\.?\s*)?[0-9OoIlSB][0-9OoIlSB.,]*[0-9OoIlSB]/gi;
var NOISE_LINE = /NPWP|TELP|TLP|PHONE|\bHP\b|\bWA\b|SPBU|\bNO\b|NO\.|NOMOR|KODE|\bID\b|REF|NIK|KARTU|CARD|TRX|TRANS|NOTA|SHIFT|KASIR|CASHIER|VOLUME|LITER|\bQTY\b|METER|POMPA|ORDER|\bBON\b|MEJA|TOKEN|STROOM|DAYA|TARIF/;
function fuzzy(U) { // perbaiki huruf/angka yang tertukar di dalam kata
  for (var k = 0; k < 2; k++) U = U.replace(/([A-Z])0/g, '$1O').replace(/0([A-Z])/g, 'O$1').replace(/([A-Z])1([A-Z])/g, '$1I$2').replace(/([A-Z])4([A-Z])/g, '$1A$2');
  return U.replace(/T[O0Q]TA[L1I]/g, 'TOTAL').replace(/JUM[L1I]AH/g, 'JUMLAH').replace(/KEMBA[L1I]I/g, 'KEMBALI').replace(/TUNA[I1L]/g, 'TUNAI');
}
function amountsIn(line, loose) {
  var out = [], m;
  if (!loose && NOISE_LINE.test(fuzzy(line.toUpperCase()))) return out;
  line = line.replace(/\b\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}\b|\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g, ' ').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' ');
  NUM_RE.lastIndex = 0;
  while ((m = NUM_RE.exec(line))) {
    var raw = m[0], digits = raw.replace(/\D/g, '');
    if (!/\d/.test(raw.replace(/rp/i, ''))) continue;
    var hasRp = /rp/i.test(raw), hasSep = /\d[.,]\d{3}/.test(fixDigits(raw));
    var v = toNumber(raw.replace(/rp\.?/i, ''));
    if (v == null || v < 100 || v > 500000000) continue;
    if (!hasRp && !hasSep && digits.length > 7) continue;
    if (!hasRp && !hasSep && v >= 1990 && v <= 2099) continue; // tahun
    out.push({ v: v, strong: hasRp || hasSep });
  }
  return out;
}
var MON = { JAN: 1, FEB: 2, PEB: 2, MAR: 3, APR: 4, MEI: 5, MAY: 5, JUN: 6, JUL: 7, AGU: 8, AGS: 8, AUG: 8, SEP: 9, OKT: 10, OCT: 10, NOV: 11, NOP: 11, DES: 12, DEC: 12 };
function validDate(y, m, d) {
  if (y < 100) y += 2000;
  var dt = new Date(y, m - 1, d, 12);
  if (dt.getMonth() !== m - 1 || dt.getDate() !== d || y < 2015) return null;
  if (dt.getTime() > Date.now() + 2 * 86400000) return null;
  return dt;
}
function findDate(text) { // ambil semua kandidat tanggal, pilih yang paling baru (tidak di masa depan)
  var t = fuzzy(text.toUpperCase()).replace(/O/g, function (c, i, str) { return /\d/.test(str[i - 1] || '') && /\d/.test(str[i + 1] || '') ? '0' : c }), m, re, found = [];
  var add = function (d) { if (d) found.push(d) };
  re = /(^|\D)(20\d{2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(\d{1,2})(?!\d)/g;
  while ((m = re.exec(t))) add(validDate(+m[2], +m[3], +m[4]));
  re = /(^|\D)(\d{1,2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(20\d{2})/g;
  while ((m = re.exec(t))) add(validDate(+m[4], +m[3], +m[2]));
  re = /(^|\D)(\d{1,2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(\d{2})(?!\d)/g;
  while ((m = re.exec(t))) add(validDate(+m[4], +m[3], +m[2]));
  re = /(^|\D)(\d{1,2})\s*[\-.\/]?\s*([A-Z]{3})[A-Z]*\s*[\-.\/,]?\s*(20\d{2}|\d{2}(?!\d))/g;
  while ((m = re.exec(t))) if (MON[m[3]]) add(validDate(+m[4], MON[m[3]], +m[2]));
  if (!found.length) return null;
  var recent = found.filter(function (d) { return Date.now() - d.getTime() < 400 * 86400000 });
  return (recent.length ? recent : found).sort(function (a, b) { return b - a })[0];
}
var CAT_KEYS = [
  ['Bensin', /SPBU|PERTAMINA|PERTALITE|PERTAMAX|DEXLITE|SHELL|SOLAR|\bBBM\b|VIVO|BENSIN/],
  ['Tagihan', /\bPLN\b|LISTRIK|TOKEN|PDAM|INDIHOME|INTERNET|WIFI|PULSA|PAKET DATA|TELKOMSEL|XL AXIATA|BPJS|TAGIHAN|ANGSURAN|CICILAN/],
  ['Kesehatan', /APOTE?K|APOTIK|KIMIA FARMA|GUARDIAN|CENTURY|KLINIK|RUMAH SAKIT|\bRS\b|DOKTER|PHARMA|OBAT/],
  ['Transportasi', /PARKIR|\bTOL\b|GRAB|GOJEK|GO-?CAR|GO-?RIDE|MAXIM|\bKAI\b|KERETA|TIKET|\bBUS\b|TRAVEL|DAMRI/],
  ['Pendidikan', /GRAMEDIA|BUKU|FOTO ?KOPI|FOTOCOPY|\bATK\b|KAMPUS|UNIVERSITAS|SEKOLAH|\bSPP\b|KURSUS/],
  ['Hiburan', /BIOSKOP|CINEMA|\bXXI\b|\bCGV\b|KARAOKE|GAME|NETFLIX|SPOTIFY/],
  ['Belanja', /INDOMARET|ALFAMART|ALFAMIDI|SUPERINDO|HYPERMART|TRANSMART|GIANT|LOTTE|MINIMARKET|SWALAYAN|\bMART\b|TOSERBA|GROSIR|SHOPEE|TOKOPEDIA|BELANJA/],
  ['Makanan', /RESTO|RUMAH MAKAN|\bRM\b|CAFE|KAFE|KOPI|COFFEE|BAKERY|ROTI|\bMIE\b|AYAM|NASI|SATE|BAKSO|PIZZA|\bKFC\b|MCD|MC ?DONALD|BURGER|FOOD|WARUNG|DINE IN|TAKE ?AWAY|MINUMAN|\bTEH\b|MAKAN|CROISSANT/]
];
function guessCategory(text) { var t = fuzzy(text.toUpperCase()); for (var i = 0; i < CAT_KEYS.length; i++) if (CAT_KEYS[i][1].test(t)) return CAT_KEYS[i][0]; return null }
var SKIP_MERCHANT = /\bJL\b|JL\.|JALAN|TELP|TLP|\bHP\b|NPWP|NO\.|KASIR|CASHIER|STRUK|RECEIPT|INVOICE|TANGGAL|DATE|WWW|HTTP|@|\d{4,}|^PT\b|\bTBK\b|SELAMAT|WELCOME/i;
function findMerchant(lines) {
  for (var i = 0; i < Math.min(lines.length, 6); i++) {
    var l = lines[i].replace(/[^A-Za-z0-9&.'\- ]/g, ' ').replace(/\s+/g, ' ').trim();
    var letters = (l.match(/[A-Za-z]/g) || []).length;
    if (letters >= 3 && letters >= l.length * 0.6 && !SKIP_MERCHANT.test(l))
      return l.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase() }).slice(0, 40);
  }
  return '';
}
var TOTAL_KEYS = [/GRAND\s*TOTAL/, /TOTAL\s*(BAYAR|BELANJA|TAGIHAN|PEMBAYARAN|HARGA|AKHIR|DUE|TRANSAKSI)/, /JUMLAH\s*(BAYAR|TAGIHAN|PEMBAYARAN|TOTAL)/,
  /\bNETT?O?\b/, /\bTOTAL\b/, /\bJUMLAH\b/, /\bTAGIHAN\b/, /\bAMOUNT\b/, /\bBAYAR\b/, /\bTARIF\b(?!\s*\/)|\bBIAYA\b|\bHARGA\b(?!\s*\/)/];
var NOT_TOTAL = /SUB\s*-?\s*TOTAL|TOTAL\s*(ITEM|QTY|JUMLAH BARANG|BARANG|DISKON|HEMAT|POIN|DISC)|KEMBALI|CHANGE|DISKON|DISC|HEMAT|POIN|POINT|\bPPN\b|PAJAK|\bTAX\b|SERVICE|\bPB1\b/;
var CASH = /\bTUNAI\b|\bCASH\b|DIBAYAR|\bUANG\b/;
function nextLineAmounts(lines, i) { return (i + 1 < lines.length && !/[A-Z]{3}/.test(fuzzy(lines[i + 1].toUpperCase()))) ? amountsIn(lines[i + 1], true) : [] }
function findByKey(lines, re) {
  for (var i = lines.length - 1; i >= 0; i--) {
    if (!re.test(fuzzy(lines[i].toUpperCase()))) continue;
    var a = amountsIn(lines[i], true); if (!a.length) a = nextLineAmounts(lines, i);
    if (a.length) return Math.max.apply(null, a.map(function (x) { return x.v }));
  }
  return null;
}
function findTotal(lines) {
  for (var k = 0; k < TOTAL_KEYS.length; k++) {
    for (var i = lines.length - 1; i >= 0; i--) {
      var U = fuzzy(lines[i].toUpperCase());
      if (!TOTAL_KEYS[k].test(U) || NOT_TOTAL.test(U)) continue;
      if (k >= 8 && CASH.test(U)) continue;
      var a = amountsIn(lines[i], true); if (!a.length) a = nextLineAmounts(lines, i);
      if (a.length) return { v: Math.max.apply(null, a.map(function (x) { return x.v })), k: k };
    }
  }
  return null;
}
function parse(text) {
  text = normText(text);
  var lines = text.split(/\r?\n/).map(function (l) { return l.trim() }).filter(Boolean);
  var all = [], seen = {};
  lines.forEach(function (l) {
    var U = fuzzy(l.toUpperCase());
    amountsIn(l).forEach(function (a) { if (!seen[a.v]) { seen[a.v] = 1; all.push({ v: a.v, cash: CASH.test(U) || /KEMBALI|CHANGE/.test(U), strong: a.strong }) } });
  });
  var tf = findTotal(lines), total = tf ? tf.v : null;
  // cek silang: uang dibayar − kembalian = total belanja
  var paid = findByKey(lines, /\bTUNAI\b|\bCASH\b|DIBAYAR/), change = findByKey(lines, /KEMBALI|CHANGE/);
  if (paid && change && paid > change) {
    var calc = paid - change;
    if (total == null || (total !== calc && (total === paid || tf.k >= 5))) total = calc;
  }
  if (total == null) {
    var pool = all.filter(function (a) { return !a.cash && a.strong });
    if (!pool.length) pool = all.filter(function (a) { return !a.cash });
    if (pool.length) total = Math.max.apply(null, pool.map(function (a) { return a.v }));
  }
  var cands = all.map(function (a) { return a.v }).filter(function (v) { return v !== total }).sort(function (a, b) { return b - a }).slice(0, 8);
  return { total: total, candidates: cands, date: findDate(text), merchant: findMerchant(lines), category: guessCategory(text), text: text };
}

/* ================= Alur utama ================= */
function runPaddle(src, crop, onStage) {
  var cw = crop.w, ch = crop.h;
  var sImg = Math.min(1, 2200 / Math.max(cw, ch)), IW = Math.round(cw * sImg), IH = Math.round(ch * sImg);
  var sDet = Math.min(1600 / Math.max(cw, ch), 1.5);
  if (Math.min(cw, ch) * sDet < 640) sDet = Math.min(2400 / Math.max(cw, ch), 640 / Math.min(cw, ch));
  var DW = r32(cw * sDet), DH = r32(ch * sDet);
  var prog = function (stage, p) {
    if (stage === 'model') onStage(loaded ? 'Menyiapkan…' : 'Mengunduh pembaca struk (sekali saja, ±12 MB)…', p * 0.3);
    else if (stage === 'detect') onStage('Mencari tulisan di struk…', 0.32);
    else if (stage === 'read') onStage('Membaca tulisan…', 0.35 + 0.65 * p);
  };
  var go = function (angle, allowRotate) {
    var det = rgba(canvasOf(src, crop.x, crop.y, cw, ch, DW, DH, angle));
    var img = rgba(canvasOf(src, crop.x, crop.y, cw, ch, IW, IH, angle));
    return paddleCall({ type: 'ocr', det: det, img: img, allowRotate: allowRotate }, prog).then(function (m) {
      if (m.type === 'rotate') { onStage('Meluruskan foto…', 0.32); return go(m.angle, false) }
      markReady();
      return toRows(m.lines);
    });
  };
  return go(0, true);
}
function runTesseract(src, crop, onStage) {
  var s = Math.min(2.5, Math.max(1, 1100 / Math.min(crop.w, crop.h)), 2000 / Math.max(crop.w, crop.h));
  var c = enhance(canvasOf(src, crop.x, crop.y, crop.w, crop.h, Math.round(crop.w * s), Math.round(crop.h * s), 0));
  tProgress = function (m) { if (m.status === 'recognizing text') onStage('Membaca tulisan…', m.progress); else onStage('Menyiapkan pembaca cadangan…', m.progress || 0) };
  return tesseract().then(function (w) { return w.recognize(c) }).then(function (r) { tProgress = null; return r.data.text || '' });
}

window.SakuScan = {
  engine: function () { return supportsPaddle() ? 'paddle' : 'tesseract' },
  ready: function () { try { return loaded || localStorage.getItem('sakuku:ocrReady2') === '1' } catch (e) { return loaded } },
  prefetch: function (onProgress) {
    if (!supportsPaddle()) { tProgress = onProgress; return tesseract().then(function () { tProgress = null; markReady() }) }
    return paddleCall({ type: 'init' }, function (s, p) { if (onProgress) onProgress({ progress: p }) }).then(markReady);
  },
  read: function (file, onProgress, forceEngine) {
    var stage = function (s, p) { if (onProgress) onProgress(s, p) }, thumb, used = 'paddle';
    stage('Memproses foto…', 0.02);
    return loadImage(file).then(function (o) {
      var img = o.img, crop = findPaper(img);
      var ts = Math.min(1, 1000 / Math.max(crop.w, crop.h));
      thumb = canvasOf(img, crop.x, crop.y, crop.w, crop.h, Math.round(crop.w * ts), Math.round(crop.h * ts), 0).toDataURL('image/jpeg', 0.62);
      var done = function (text) { URL.revokeObjectURL(o.url); return text };
      if (forceEngine === 'tesseract' || !supportsPaddle()) { used = 'tesseract'; return runTesseract(img, crop, stage).then(done) }
      return runPaddle(img, crop, stage).catch(function () {
        used = 'tesseract'; pwBroken = true; if (pw) { pw.terminate(); pw = null }
        return runTesseract(img, crop, stage);
      }).then(done);
    }).then(function (text) {
      var res = parse(text); res.thumb = thumb; res.engine = used; return res;
    });
  },
  _parse: parse,
  amounts: function (line) { return amountsIn(normText(line), true).map(function (x) { return x.v }) }
};
})();
