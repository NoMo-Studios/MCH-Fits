// MCH Fits · quitar el fondo, recortar, enderezar y sacar el color de la prenda. Todo en el propio móvil, gratis.
// Recorte: primero el recortador con IA (@imgly/background-removal); si no carga o falla, uno básico desde los bordes.
// Luz: corrige el tono con el suelo cuando es neutro. Forma: gira la prenda hasta que queda recta y simétrica.

const LIBS = [
  'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm',
  'https://esm.sh/@imgly/background-removal@1.7.0'
];
let lib = null, libTried = false;

async function loadLib() {
  if (lib || libTried) return lib;
  libTried = true;
  for (const u of LIBS) {
    try {
      const m = await import(u);
      const f = m.removeBackground || m.default;
      if (typeof f === 'function') { lib = f; return lib; }
    } catch (e) { console.warn('recortador no carga', u, e); }
  }
  return null;
}

function timeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

export function fileToCanvas(file, max = 1280) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
      cv.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(u); res(cv);
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
    im.src = u;
  });
}

export function blobToCanvas(blob) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(blob), im = new Image();
    im.onload = () => {
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      cv.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); URL.revokeObjectURL(u); res(cv);
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
    im.src = u;
  });
}

export function canvasToBlob(cv, type, q) {
  return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('blob')), type, q));
}

/* ---------- Luz: si el suelo es blanco o gris, se usa para quitar el tono de la luz ---------- */
const lin = v => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
const gam = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export function fixLight(src) {
  const w = src.width, h = src.height, img = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h), d = img.data;
  const bw = Math.max(2, Math.round(Math.min(w, h) * 0.08)), st = Math.max(1, Math.round((w + h) / 500));
  const R = [], G = [], B = [];
  for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) {
    if (x >= bw && x < w - bw && y >= bw && y < h - bw) continue;
    const i = (y * w + x) * 4; R.push(lin(d[i])); G.push(lin(d[i + 1])); B.push(lin(d[i + 2]));
  }
  const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1] || 0; };
  const r = med(R), g = med(G), b = med(B), L = lab([gam(r), gam(g), gam(b)]), C = Math.hypot(L[1], L[2]);
  // Suelos de madera o de color (mucho tono) no se tocan: ahí el tono es del suelo, no de la luz.
  // Un suelo muy claro (sábana, baldosa blanca) con tono es casi siempre luz cálida o fría: ahí se corrige más
  const k = Math.max(0, Math.min(1, ((L[0] > 72 ? 25 : 18) - C) / 8)) * 0.8;
  if (L[0] < 20 || C < 2.5 || k < 0.05 || !r || !g || !b) return { canvas: src, wb: 0 };
  const m = (r + g + b) / 3, gains = [m / r, m / g, m / b].map(x => 1 + (Math.max(0.75, Math.min(1.35, x)) - 1) * k);
  const lut = gains.map(gn => { const t = new Uint8ClampedArray(256); for (let v = 0; v < 256; v++) t[v] = gam(Math.min(1, lin(v) * gn)); return t; });
  for (let i = 0; i < d.length; i += 4) { d[i] = lut[0][d[i]]; d[i + 1] = lut[1][d[i + 1]]; d[i + 2] = lut[2][d[i + 2]]; }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  out.getContext('2d', { willReadFrequently: true }).putImageData(img, 0, 0);
  return { canvas: out, wb: +k.toFixed(2) };
}

// Versión pequeña para el recorte rápido al añadir
export function shrink(src, max) {
  const k = Math.min(1, max / Math.max(src.width, src.height)); if (k === 1) return src;
  const o = document.createElement('canvas'); o.width = Math.round(src.width * k); o.height = Math.round(src.height * k);
  const c = o.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, o.width, o.height); return o;
}

// Recorte con IA. onStep('descarga', pct) | onStep('recorte')
export async function aiCut(src, onStep) {
  const rb = await loadLib();
  if (!rb) throw new Error('nolib');
  const input = await canvasToBlob(src, 'image/jpeg', 0.92);
  let started = false;
  const out = await timeout(rb(input, {
    model: 'isnet_quint8',
    output: { format: 'image/png' },
    progress: (key, cur, total) => {
      if (String(key).includes('fetch') && total) onStep && onStep('descarga', Math.round(cur / total * 100));
      else if (!started) { started = true; onStep && onStep('recorte'); }
    }
  }), 240000);
  const cv = await blobToCanvas(out);
  return finish(cv);
}

// Recorte básico: el fondo es lo que se parece al color de los bordes
export function basicCut(src, tol = 30) {
  const w = src.width, h = src.height;
  const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const N = w * h;
  // El fondo no es de un color plano (luz, sombras): se ajusta un plano de color con los bordes de la foto
  const pts = [];
  const add = (x, y) => { const i = (y * w + x) * 4; pts.push([x / w, y / h, d[i], d[i + 1], d[i + 2]]); };
  const stp = Math.max(1, Math.round((w + h) / 600));
  for (let x = 0; x < w; x += stp) { add(x, 0); add(x, 1); add(x, h - 1); add(x, h - 2); }
  for (let y = 0; y < h; y += stp) { add(0, y); add(1, y); add(w - 1, y); add(w - 2, y); }
  const fit = P => {
    // mínimos cuadrados de c = a + b·x + e·y para cada canal
    let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0; const sc = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const [x, y, ...c] of P) { n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; for (let k = 0; k < 3; k++) { sc[k][0] += c[k]; sc[k][1] += c[k] * x; sc[k][2] += c[k] * y; } }
    const A = [[n, sx, sy], [sx, sxx, sxy], [sy, sxy, syy]];
    const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D0 = det(A) || 1e-9;
    return sc.map(v => [0, 1, 2].map(col => det(A.map((row, r) => row.map((x, cc) => cc === col ? v[r] : x))) / D0));
  };
  let M = fit(pts);
  const pred = (x, y) => M.map(([a, b, e]) => a + b * x + e * y);
  const res = p => { const q0 = pred(p[0], p[1]); return ((p[2] - q0[0]) ** 2 + (p[3] - q0[1]) ** 2 + (p[4] - q0[2]) ** 2) / 3; };
  const rs = pts.map(res); const mr = [...rs].sort((a, b) => a - b)[rs.length >> 1];
  const good = pts.filter((p, i) => rs[i] <= Math.max(mr * 6, 64));
  if (good.length > 20) M = fit(good);
  // ruido normal del fondo: la tolerancia nunca baja de ahí
  const rs2 = good.map(res).sort((a, b) => a - b);
  const noise = Math.sqrt(rs2[Math.floor(rs2.length * 0.9)] || 0);
  const T = Math.max(tol, noise * 2.2), T2 = T * T;
  const dm = i => { const x = i % w, y = (i / w) | 0; const q0 = pred(x / w, y / h); const r = d[i * 4] - q0[0], g = d[i * 4 + 1] - q0[1], b = d[i * 4 + 2] - q0[2]; return (r * r + g * g + b * b) / 3; };
  const isBg = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
  const seed = i => { if (!isBg[i] && dm(i) < T2 * 1.5) { isBg[i] = 1; q[qt++] = i; } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (qh < qt) {
    const i = q[qh++], x = i % w;
    const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
    for (const j of nb) {
      if (j < 0 || j >= N || isBg[j]) continue;
      if (dm(j) < T2) { isBg[j] = 1; q[qt++] = j; }
    }
  }
  let a = new Uint8ClampedArray(N);
  for (let i = 0; i < N; i++) a[i] = isBg[i] ? 0 : 255;
  // quedarse con las piezas grandes
  const lab = new Int32Array(N); const sizes = [0]; let nl = 0;
  for (let s = 0; s < N; s++) {
    if (!a[s] || lab[s]) continue;
    nl++; let n = 0; qh = qt = 0; q[qt++] = s; lab[s] = nl;
    while (qh < qt) {
      const i = q[qh++], x = i % w; n++;
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of nb) { if (j < 0 || j >= N || !a[j] || lab[j]) continue; lab[j] = nl; q[qt++] = j; }
    }
    sizes.push(n);
  }
  let big = 0; for (const n of sizes) if (n > big) big = n;
  if (big < N * 0.04 || big > N * 0.97) return null;
  for (let i = 0; i < N; i++) if (a[i] && sizes[lab[i]] < big * 0.08) a[i] = 0;
  // bordes suaves
  for (let p = 0; p < 2; p++) {
    const b2 = new Uint8ClampedArray(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; s += a[yy * w + xx]; c++; } }
      b2[y * w + x] = s / c;
    }
    a = b2;
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const id = new ImageData(w, h); const o = id.data;
  for (let i = 0; i < N; i++) { o[i * 4] = d[i * 4]; o[i * 4 + 1] = d[i * 4 + 1]; o[i * 4 + 2] = d[i * 4 + 2]; o[i * 4 + 3] = a[i]; }
  out.getContext('2d').putImageData(id, 0, 0);
  return finish(out);
}

// Foto sin quitar fondo
export function plain(src) {
  const k = Math.min(1, 640 / Math.max(src.width, src.height));
  const o = document.createElement('canvas'); o.width = Math.round(src.width * k); o.height = Math.round(src.height * k);
  o.getContext('2d').drawImage(src, 0, 0, o.width, o.height);
  return { canvas: o, pair: false, opaque: true };
}

/* ---------- Forma: una prenda estirada es simétrica. Se busca el giro que la deja más simétrica ---------- */
export function straightAngle(cv) {
  const S = 150, k = S / Math.max(cv.width, cv.height);
  const w = Math.max(8, Math.round(cv.width * k)), h = Math.max(8, Math.round(cv.height * k));
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  const tc = t.getContext('2d', { willReadFrequently: true }); tc.drawImage(cv, 0, 0, w, h);
  const d = tc.getImageData(0, 0, w, h).data, M = new Uint8Array(w * h);
  let cx = 0, cy = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 110) { M[y * w + x] = 1; cx += x; cy += y; n++; }
  if (n < 80) return 0;
  cx /= n; cy /= n;
  let R = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M[y * w + x]) R = Math.max(R, Math.hypot(x - cx, y - cy));
  R = Math.ceil(R) + 1;
  const sym = th => {
    const c = Math.cos(th), s = Math.sin(th); let I = 0, U = 0;
    const at = (u, v) => { const x = Math.round(cx + u * c + v * s), y = Math.round(cy - u * s + v * c); return x >= 0 && y >= 0 && x < w && y < h && M[y * w + x]; };
    for (let v = -R; v <= R; v++) for (let u = 0; u <= R; u++) { const a = at(u, v), b = at(-u, v); if (a || b) { U++; if (a && b) I++; } }
    return U ? I / U : 0;
  };
  const rad = Math.PI / 180, base = sym(0);
  let best = 0, bs = base;
  for (let g = -35; g <= 35; g += 1) { const v = sym(g * rad); if (v > bs + 1e-6) { bs = v; best = g; } }
  for (let g = best - 1; g <= best + 1; g += 0.2) { const v = sym(g * rad); if (v > bs + 1e-6) { bs = v; best = g; } }
  // Solo si de verdad queda más recta (un zapato de lado no es simétrico: no se toca)
  return Math.abs(best) >= 1.5 && bs > 0.72 && bs - base > 0.02 ? best : 0;
}
function rotate(cv, deg) {
  const a = deg * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const o = document.createElement('canvas'); o.width = Math.ceil(cv.width * c + cv.height * s); o.height = Math.ceil(cv.width * s + cv.height * c);
  const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(o.width / 2, o.height / 2); x.rotate(a); x.drawImage(cv, -cv.width / 2, -cv.height / 2);
  return o;
}

// Recorta al contorno de la prenda, la endereza, la escala y mira si son dos piezas (par de zapatos)
function finish(cv0) {
  const ang = straightAngle(cv0), cv = ang ? rotate(cv0, ang) : cv0;
  const w = cv.width, h = cv.height;
  const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let mnx = w, mny = h, mxx = -1, mxy = -1, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 40) { n++; if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; }
  }
  if (mxx < 0 || n < w * h * 0.02) return null;
  const cw = mxx - mnx + 1, ch = mxy - mny + 1;
  const k = Math.min(1, 600 / Math.max(cw, ch));
  const pad = Math.round(Math.max(cw, ch) * k * 0.03);
  const out = document.createElement('canvas');
  out.width = Math.round(cw * k) + pad * 2; out.height = Math.round(ch * k) + pad * 2;
  const oc = out.getContext('2d'); oc.imageSmoothingQuality = 'high';
  oc.drawImage(cv, mnx, mny, cw, ch, pad, pad, cw * k, ch * k);
  return { canvas: out, pair: countPieces(out) >= 2, opaque: false, angle: ang };
}

function countPieces(cv) {
  const S = 120, k = S / Math.max(cv.width, cv.height);
  const w = Math.max(1, Math.round(cv.width * k)), h = Math.max(1, Math.round(cv.height * k));
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  const tc = t.getContext('2d', { willReadFrequently: true }); tc.drawImage(cv, 0, 0, w, h);
  const d = tc.getImageData(0, 0, w, h).data, N = w * h;
  const on = new Uint8Array(N); for (let i = 0; i < N; i++) on[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  const lab = new Int32Array(N), q = new Int32Array(N), sizes = [];
  for (let s = 0; s < N; s++) {
    if (!on[s] || lab[s]) continue;
    let qh = 0, qt = 0, n = 0; q[qt++] = s; lab[s] = sizes.length + 1;
    while (qh < qt) { const i = q[qh++], x = i % w; n++;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= N || !on[j] || lab[j]) continue; lab[j] = lab[s]; q[qt++] = j; } }
    sizes.push(n);
  }
  let big = 0; for (const n of sizes) if (n > big) big = n;
  return sizes.filter(n => n >= big * 0.4).length;
}

// Imagen final para guardar: WebP si el móvil sabe, si no PNG. Como mucho ~420 KB
export async function encode(cv, opaque) {
  let c = cv;
  for (let i = 0; i < 4; i++) {
    let b = opaque ? await canvasToBlob(c, 'image/jpeg', 0.86) : await canvasToBlob(c, 'image/webp', 0.86);
    if (!opaque && b.type !== 'image/webp') b = await canvasToBlob(c, 'image/png');
    if (b.size <= 420000) return b;
    const s = document.createElement('canvas'); s.width = Math.round(c.width * 0.8); s.height = Math.round(c.height * 0.8);
    const sc = s.getContext('2d'); sc.imageSmoothingQuality = 'high'; sc.drawImage(c, 0, 0, s.width, s.height); c = s;
  }
  return canvasToBlob(c, 'image/jpeg', 0.8);
}

/* ---------- Color ---------- */
const PALETTE = [
  ['negro', '#1b1b1c', 'neutro'], ['gris oscuro', '#4a4a4c', 'neutro'], ['gris', '#8d8d8f', 'neutro'], ['gris claro', '#c9c9c9', 'neutro'],
  ['blanco', '#f3f3f1', 'neutro'], ['crudo', '#ebe3d2', 'neutro'], ['marino', '#1f2a44', 'neutro'],
  ['beige', '#d8c5a4', 'tierra'], ['arena', '#c6ae86', 'tierra'], ['camel', '#b5895a', 'tierra'], ['wheat', '#c99a52', 'tierra'],
  ['marrón', '#6a4a34', 'tierra'], ['chocolate', '#3d2a20', 'tierra'], ['caqui', '#8b8a5e', 'tierra'], ['oliva', '#5b6040', 'tierra'], ['verde grisáceo', '#6b6f5c', 'tierra'],
  ['verde', '#2f7d46', 'color'], ['verde botella', '#1f3d2b', 'color'], ['azul', '#2f5ea8', 'color'], ['celeste', '#9cc3e4', 'color'],
  ['rojo', '#b3262e', 'color'], ['burdeos', '#5e1a26', 'color'], ['rosa', '#e4a2b4', 'color'], ['naranja', '#e07a2e', 'color'],
  ['amarillo', '#e6c540', 'color'], ['morado', '#5b3f7a', 'color']
];
export const COLORS = PALETTE.map(([n, hex, f]) => ({ n, hex, f }));

const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function lab([r, g, b]) {
  const f = v => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
  const R = f(r), G = f(g), B = f(b);
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G * 0.7152 + B * 0.0722, z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const t = v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  x = t(x); y = t(y); z = t(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}

// Color con nombre más cercano. Pesa más el tono que lo claro u oscuro: con poca luz o con flash una prenda
// verde grisácea sale más oscura, pero sigue siendo verde, no gris
const lchs = L => { const C = Math.hypot(L[1], L[2]); return [L[0], Math.atan2(L[2], L[1]), C / Math.max(L[0], 30)]; };
let PAL = null;
export function nearColor(rgb) {
  PAL = PAL || COLORS.map(c => [c, lchs(lab(hex2rgb(c.hex)))]);
  const A = lchs(lab(rgb)); let near = COLORS[0], nd = 1e9;
  for (const [c, B] of PAL) {
    const dh = Math.abs(A[1] - B[1]), hd = Math.min(dh, 2 * Math.PI - dh), H = 2 * Math.sqrt(A[2] * B[2]) * Math.sin(hd / 2) * 55;
    const dd = (0.5 * (A[0] - B[0])) ** 2 + (55 * (A[2] - B[2])) ** 2 + H * H;
    if (dd < nd) { nd = dd; near = c; }
  }
  return near;
}
// Para el repaso de prendas antiguas: qué nombre daba la versión anterior (sin el nuevo «verde grisáceo») y cuál da ahora
let OLDP = null;
export function colorNames(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return null;
  const rgb = hex2rgb(hex), L0 = lab(rgb);
  OLDP = OLDP || COLORS.filter(c => c.n !== 'verde grisáceo').map(c => [c, lab(hex2rgb(c.hex))]);
  let old = null, od = 1e9;
  for (const [c, L1] of OLDP) { const dd = (L0[0] - L1[0]) ** 2 + (L0[1] - L1[1]) ** 2 + (L0[2] - L1[2]) ** 2; if (dd < od) { od = dd; old = c; } }
  return { old: old.n, now: nearColor(rgb).n, swatch: COLORS.some(c => c.hex.toLowerCase() === hex.toLowerCase()) };
}
// ¿La foto tiene fondo transparente (ya recortada)?
export function hasAlpha(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, st = Math.max(1, Math.round((w + h) / 160));
  let t = 0, n = 0; for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) { n++; if (d[(y * w + x) * 4 + 3] < 200) t++; }
  return t / n > 0.04;
}
// Enderezar y recortar al contorno una foto ya recortada
export const refine = cv => finish(cv);
export const hexLab = h => lab(hex2rgb(/^#[0-9a-f]{6}$/i.test(h || '') ? h : '#8e8e93'));

// El color que más se repite en la prenda
export function colorOf(cv) {
  const w = cv.width, h = cv.height;
  const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const st = Math.max(1, Math.floor(Math.sqrt(w * h / 9000)));
  const bins = new Map();
  // Los brillos del flash (lo más claro) y las sombras de los pliegues (lo más oscuro) no cuentan
  const lum = []; for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) { const i = (y * w + x) * 4; if (d[i + 3] >= 200) lum.push(d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114); }
  lum.sort((a, b) => a - b); const lo = lum[Math.floor(lum.length * .06)] ?? 0, hi = lum[Math.floor(lum.length * .9)] ?? 255;
  for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) {
    const i = (y * w + x) * 4; if (d[i + 3] < 200) continue;
    const yy = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114; if (lum.length > 200 && (yy < lo || yy > hi)) continue;
    const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4);
    let b = bins.get(k); if (!b) { b = [0, 0, 0, 0]; bins.set(k, b); }
    b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++;
  }
  if (!bins.size) return null;
  // juntar los bins vecinos del más grande
  let best = null, bk = 0;
  for (const [k, b] of bins) if (!best || b[3] > best[3]) { best = b; bk = k; }
  const br = bk >> 8, bgv = (bk >> 4) & 15, bbv = bk & 15;
  let r = 0, g = 0, b = 0, n = 0;
  for (const [k, v] of bins) {
    if (Math.abs((k >> 8) - br) <= 1 && Math.abs(((k >> 4) & 15) - bgv) <= 1 && Math.abs((k & 15) - bbv) <= 1) { r += v[0]; g += v[1]; b += v[2]; n += v[3]; }
  }
  const rgb = [r / n, g / n, b / n];
  const hex = '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const [hh, s, l] = hsl(rgb);
  const light = +((0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255).toFixed(2);
  const near = nearColor(rgb);
  let fam = near.f;
  if (fam === 'color' && s < 0.22) fam = 'neutro';
  return { hex, light, sat: +s.toFixed(2), hue: Math.round(hh), name: near.n, fam };
}

// Tela vaquera: claro, medio u oscuro
export function denimWord(light, sat) {
  if (light < 0.2 && sat < 0.18) return 'negro';
  if (light > 0.6) return 'claro';
  if (light < 0.36) return 'oscuro';
  return 'medio';
}
