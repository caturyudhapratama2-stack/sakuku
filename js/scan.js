/* SakuKu — modul Scan Struk
 * Membaca foto struk/bill LANGSUNG DI HP memakai Tesseract.js (OCR) yang disimpan
 * di folder vendor/ocr. Foto tidak pernah dikirim ke internet.
 * Hasil: total, daftar nominal lain, tanggal, nama toko, tebakan kategori, foto ringkas.
 */
(function () {
'use strict';
var BASE = new URL('vendor/ocr/', location.href).href;
var worker = null, workerP = null, idleT = null, loaded = false;

function loadScript(src) {
  return new Promise(function (res, rej) {
    if (window.Tesseract) return res();
    var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('script')) };
    document.head.appendChild(s);
  });
}
var progressCb = null;
function getWorker() {
  clearTimeout(idleT);
  if (workerP) return workerP;
  workerP = loadScript(BASE + 'tesseract.min.js').then(function () {
    return Tesseract.createWorker('ind', 1, {
      workerPath: BASE + 'worker.min.js',
      corePath: BASE + 'core',
      langPath: BASE + 'lang',
      workerBlobURL: false,
      gzip: true,
      logger: function (m) { if (progressCb) progressCb(m) }
    });
  }).then(function (w) {
    worker = w; loaded = true;
    try { localStorage.setItem('sakuku:ocrReady', '1') } catch (e) {}
    return w.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '300' }).then(function () { return w });
  }).catch(function (e) { workerP = null; throw e });
  return workerP;
}
/* Lepaskan memori setelah tidak dipakai (penting untuk HP RAM kecil) */
function scheduleIdle() {
  clearTimeout(idleT);
  idleT = setTimeout(function () { if (worker) { worker.terminate(); worker = null; workerP = null } }, 90000);
}

/* ---------- Gambar: muat, perkecil, abu-abu + kontras ---------- */
function loadImage(file) {
  return new Promise(function (res, rej) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () { res({ img: img, url: url }) };
    img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image')) };
    img.src = url;
  });
}
function drawScaled(img, maxSide, minSide) {
  var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  var s = Math.min(1, maxSide / Math.max(w, h));
  if (minSide && Math.min(w, h) * s < minSide) s = Math.min(2.5, minSide / Math.min(w, h));
  var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
  var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function enhance(c) {
  var x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data, n = p.length / 4;
  var hist = new Uint32Array(256), g = new Uint8ClampedArray(n), i;
  for (i = 0; i < n; i++) { var v = (p[i * 4] * 0.299 + p[i * 4 + 1] * 0.587 + p[i * 4 + 2] * 0.114) | 0; g[i] = v; hist[v]++ }
  // regangkan kontras antara persentil 2% dan 98%
  var lo = 0, hi = 255, acc = 0;
  for (i = 0; i < 256; i++) { acc += hist[i]; if (acc > n * 0.02) { lo = i; break } }
  acc = 0;
  for (i = 255; i >= 0; i--) { acc += hist[i]; if (acc > n * 0.02) { hi = i; break } }
  var r = Math.max(1, hi - lo);
  for (i = 0; i < n; i++) { var y = (g[i] - lo) * 255 / r; y = y < 0 ? 0 : y > 255 ? 255 : y; p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = y }
  x.putImageData(d, 0, 0);
  return c;
}

/* ---------- Membaca angka rupiah dari teks OCR ---------- */
function fixDigits(s) { // huruf yang sering tertukar dengan angka
  return s.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8');
}
function toNumber(tok) {
  var t = fixDigits(tok).replace(/[^\d.,]/g, '');
  if (!/\d/.test(t)) return null;
  // buang desimal sen di akhir: 25.000,00 / 25,000.00 / 25000,00
  t = t.replace(/[.,]\d{2}$/, function (m, off) { return /[.,]/.test(t.slice(0, off)) || t.slice(0, off).length >= 4 ? '' : m });
  if (/^\d{1,3}([.,]\d{3})+$/.test(t) || /^\d+$/.test(t)) return +t.replace(/[.,]/g, '');
  return null;
}
var NUM_RE = /(?:rp\.?\s*)?[0-9OoIlSB][0-9OoIlSB.,]*[0-9OoIlSB]/gi;
var NOISE_LINE = /NPWP|TELP|TLP|PHONE|\bHP\b|WA\b|SPBU|\bNO\b|NO\.|NOMOR|KODE|\bID\b|REF|NIK|KARTU|CARD|TRX|TRANS(AKSI)? ?#|NOTA|SHIFT|KASIR|CASHIER|VOLUME|LITER|QTY/;
function amountsIn(line, loose) {
  var out = [], m;
  if (!loose && NOISE_LINE.test(fixWords(line.toUpperCase()))) return out;
  line = line.replace(/\b\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}\b|\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g, ' ').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' ');
  NUM_RE.lastIndex = 0;
  while ((m = NUM_RE.exec(line))) {
    var raw = m[0], digits = raw.replace(/\D/g, '');
    if (!/\d/.test(raw.replace(/rp/i, ''))) continue;
    var hasRp = /rp/i.test(raw), hasSep = /\d[.,]\d{3}/.test(fixDigits(raw));
    var v = toNumber(raw.replace(/rp\.?/i, ''));
    if (v == null || v < 100 || v > 500000000) continue;
    if (!hasRp && !hasSep && digits.length > 7) continue;      // nomor telp/struk/kartu
    if (/\d{1,2}[:]\d{2}/.test(raw)) continue;                  // jam
    out.push({ v: v, strong: hasRp || hasSep });
  }
  return out;
}

/* ---------- Tanggal ---------- */
var MON = { JAN: 1, FEB: 2, PEB: 2, MAR: 3, APR: 4, MEI: 5, MAY: 5, JUN: 6, JUL: 7, AGU: 8, AGS: 8, AUG: 8, SEP: 9, OKT: 10, OCT: 10, NOV: 11, NOP: 11, DES: 12, DEC: 12 };
function validDate(y, m, d) {
  if (y < 100) y += 2000;
  var dt = new Date(y, m - 1, d, 12);
  if (dt.getMonth() !== m - 1 || y < 2015) return null;
  if (dt.getTime() > Date.now() + 86400000) return null;
  return dt;
}
function findDate(text) {
  var t = text.toUpperCase(), m, re;
  re = /\b(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/g;
  while ((m = re.exec(t))) { var a = validDate(+m[1], +m[2], +m[3]); if (a) return a }
  re = /\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/g;
  while ((m = re.exec(t))) { var b = validDate(+m[3], +m[2], +m[1]); if (b) return b }
  re = /\b(\d{1,2})[\s\-.\/]*([A-Z]{3})[A-Z]*[\s\-.\/,]*(\d{2,4})\b/g;
  while ((m = re.exec(t))) { if (MON[m[2]]) { var c = validDate(+m[3], MON[m[2]], +m[1]); if (c) return c } }
  return null;
}

/* ---------- Kategori dari kata kunci ---------- */
var CAT_KEYS = [
  ['Bensin', /SPBU|PERTAMINA|PERTALITE|PERTAMAX|DEXLITE|SHELL|SOLAR|\bBBM\b|VIVO|BENSIN/],
  ['Tagihan', /\bPLN\b|LISTRIK|TOKEN|PDAM|INDIHOME|INTERNET|WIFI|PULSA|PAKET DATA|TELKOMSEL|XL AXIATA|BPJS|TAGIHAN|ANGSURAN|CICILAN/],
  ['Kesehatan', /APOTE?K|APOTIK|KIMIA FARMA|GUARDIAN|CENTURY|KLINIK|RUMAH SAKIT|\bRS\b|DOKTER|PHARMA|OBAT/],
  ['Transportasi', /PARKIR|\bTOL\b|GRAB|GOJEK|GO-?CAR|GO-?RIDE|MAXIM|\bKAI\b|KERETA|TIKET|BUS\b|TRAVEL|DAMRI/],
  ['Pendidikan', /GRAMEDIA|BUKU|FOTO ?KOPI|FOTOCOPY|\bATK\b|KAMPUS|UNIVERSITAS|SEKOLAH|\bSPP\b|KURSUS/],
  ['Hiburan', /BIOSKOP|CINEMA|\bXXI\b|\bCGV\b|KARAOKE|GAME|NETFLIX|SPOTIFY/],
  ['Belanja', /INDOMARET|ALFAMART|ALFAMIDI|SUPERINDO|HYPERMART|TRANSMART|GIANT|LOTTE|MINIMARKET|SWALAYAN|\bMART\b|TOSERBA|GROSIR|SHOPEE|TOKOPEDIA|BELANJA/],
  ['Makanan', /RESTO|RUMAH MAKAN|\bRM\b|CAFE|KAFE|KOPI|COFFEE|BAKERY|ROTI|\bMIE\b|AYAM|NASI|SATE|BAKSO|PIZZA|\bKFC\b|MCD|MC ?DONALD|BURGER|FOOD|WARUNG|DINE IN|TAKE ?AWAY|MINUMAN|\bTEH\b|ES TEH|MAKAN/],
];
function guessCategory(text) {
  var t = text.toUpperCase();
  for (var i = 0; i < CAT_KEYS.length; i++) if (CAT_KEYS[i][1].test(t)) return CAT_KEYS[i][0];
  return null;
}

/* ---------- Nama toko ---------- */
var SKIP_MERCHANT = /JL\.?|JALAN|TELP|TLP|HP\b|NPWP|NO\.|KASIR|CASHIER|STRUK|RECEIPT|INVOICE|TANGGAL|DATE|WWW|HTTP|@|\d{4,}/i;
function findMerchant(lines) {
  for (var i = 0; i < Math.min(lines.length, 5); i++) {
    var l = lines[i].replace(/[^A-Za-z0-9&.'\- ]/g, ' ').replace(/\s+/g, ' ').trim();
    var letters = (l.match(/[A-Za-z]/g) || []).length;
    if (letters >= 3 && letters >= l.length * 0.5 && !SKIP_MERCHANT.test(l)) {
      return l.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase() }).slice(0, 40);
    }
  }
  return '';
}

/* ---------- Total ---------- */
var TOTAL_KEYS = [
  /GRAND\s*TOTAL/, /TOTAL\s*(BAYAR|BELANJA|TAGIHAN|PEMBAYARAN|HARGA|AKHIR|DUE)/, /JUMLAH\s*(BAYAR|TAGIHAN|PEMBAYARAN)/,
  /\bNETT?O?\b/, /\bTOTAL\b/, /\bJUMLAH\b/, /\bTAGIHAN\b/, /\bAMOUNT\b/, /\bBAYAR\b/
];
var NOT_TOTAL = /SUB\s*-?\s*TOTAL|TOTAL\s*(ITEM|QTY|JUMLAH BARANG|DISKON|HEMAT|POIN)|KEMBALI|CHANGE|DISKON|DISC|HEMAT|POIN|POINT|PPN|PAJAK|TAX|SERVICE/;
var CASH = /\bTUNAI\b|\bCASH\b|DIBAYAR|UANG/;
function findTotal(lines) {
  var U = lines.map(function (l) { return fixWords(l.toUpperCase()) });
  for (var k = 0; k < TOTAL_KEYS.length; k++) {
    for (var i = U.length - 1; i >= 0; i--) {
      if (!TOTAL_KEYS[k].test(U[i]) || NOT_TOTAL.test(U[i])) continue;
      if (k >= 8 && CASH.test(U[i])) continue;
      var a = amountsIn(lines[i], true);
      if (!a.length && i + 1 < lines.length) a = amountsIn(lines[i + 1], true);
      if (a.length) return Math.max.apply(null, a.map(function (x) { return x.v }));
    }
  }
  return null;
}
function fixWords(s) { return s.replace(/T0TAL/g, 'TOTAL').replace(/T0T/g, 'TOT').replace(/J0MLAH/g, 'JUMLAH') }

function parse(text) {
  var lines = text.split(/\r?\n/).map(function (l) { return l.trim() }).filter(Boolean);
  var all = [], seen = {};
  lines.forEach(function (l) {
    var U = l.toUpperCase();
    amountsIn(l).forEach(function (a) {
      if (!seen[a.v]) { seen[a.v] = 1; all.push({ v: a.v, cash: CASH.test(U) || /KEMBALI|CHANGE/.test(U), strong: a.strong }) }
    });
  });
  var total = findTotal(lines);
  if (total == null) {
    var pool = all.filter(function (a) { return !a.cash && a.strong });
    if (!pool.length) pool = all.filter(function (a) { return !a.cash });
    if (pool.length) total = Math.max.apply(null, pool.map(function (a) { return a.v }));
  }
  var cands = all.map(function (a) { return a.v }).filter(function (v) { return v !== total }).sort(function (a, b) { return b - a }).slice(0, 6);
  return { total: total, candidates: cands, date: findDate(text), merchant: findMerchant(lines), category: guessCategory(text), text: text };
}

/* ---------- API publik ---------- */
window.SakuScan = {
  ready: function () { try { return loaded || localStorage.getItem('sakuku:ocrReady') === '1' } catch (e) { return loaded } },
  prefetch: function (onProgress) {
    progressCb = onProgress || null;
    return getWorker().then(function () { progressCb = null; scheduleIdle() });
  },
  read: function (file, onProgress) {
    var stage = function (s, p) { if (onProgress) onProgress(s, p) };
    var thumb = null;
    stage('Memproses foto…', 0);
    return loadImage(file).then(function (o) {
      var t = drawScaled(o.img, 1000);
      thumb = t.toDataURL('image/jpeg', 0.6);
      var c = enhance(drawScaled(o.img, 2000, 1100));
      URL.revokeObjectURL(o.url);
      progressCb = function (m) {
        if (m.status === 'recognizing text') stage('Membaca teks struk…', m.progress);
        else if (/load|initializ/.test(m.status)) stage(loaded ? 'Menyiapkan…' : 'Menyiapkan pembaca struk (sekali saja, ±5 MB)…', m.progress);
      };
      return getWorker().then(function (w) { return w.recognize(c) });
    }).then(function (r) {
      progressCb = null; scheduleIdle();
      var res = parse(r.data.text || '');
      res.thumb = thumb; res.confidence = r.data.confidence;
      return res;
    }).catch(function (e) { progressCb = null; scheduleIdle(); throw e });
  },
  _parse: parse
};
})();
