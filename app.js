// MCH Fits · tu armario y el look de cada día.
import { fileToCanvas, blobToCanvas, canvasToBlob, aiCut, basicCut, plain, encode, colorOf, denimWord, COLORS, hexLab, fixLight, shrink, straightAngle, refine, colorNames, hasAlpha } from './cut.js';

const VERSION = '1.8.1';
const SB = 'https://snjrscclpttlbzrlfzzx.supabase.co';
const PK = 'sb_publishable_3jfcXLyycQ45nJuRi_wlEA_l9_4eAx-';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNuanJzY2NscHR0bGJ6cmxmenp4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2MDg5NzcsImV4cCI6MjExNDE4NDk3N30.e58Pzm4r4VOeIG7FR2joqmwUDgIrQk52RZiAV63vx1I';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ================= Modelo ================= */
const SLOTS = { abrigo: 'Abrigo', capa: 'Capa', arriba: 'Arriba', abajo: 'Abajo', calzado: 'Calzado', accesorio: 'Accesorio', interior: 'Debajo' };
const SLOTS_LONG = { abrigo: 'abrigo', capa: 'capa intermedia', arriba: 'parte de arriba', abajo: 'parte de abajo', calzado: 'calzado', accesorio: 'accesorio', interior: 'ropa de debajo' };
const SLOTS_PL = { abrigo: 'Abrigos', capa: 'Capas', arriba: 'Arriba', abajo: 'Abajo', calzado: 'Calzado', accesorio: 'Accesorios', interior: 'Debajo' };
const TIPOS = { calle: 'Diario', arreglado: 'Arreglado', deporte: 'Deporte' };
const FAM = { neutro: 'Neutro', tierra: 'Tierra', vaquero: 'Vaquero', color: 'Color vivo' };
const WARM = { 1: 'Fresquito', 2: 'Algo', 3: 'Bastante', 4: 'Mucho' };
const CAE = { tapa: 'Tapa la zapatilla', tobillo: 'Al tobillo', corto: 'Corto' };
const caeOf = i => i.cae || ({ corto: 'corto', cortodep: 'corto', mallas: 'tobillo' }[i.tk] || 'tapa');
// [clave, nombre, género (m, f, mp, fp), abriga, para, vaquero]
const TYPE_LIST = {
  abrigo: [['plumifero', 'Plumífero', 'm', 4], ['abrigo', 'Abrigo', 'm', 4, 'arreglado'], ['parka', 'Parka', 'f', 4], ['cazadora', 'Cazadora', 'f', 3], ['bomber', 'Bomber', 'f', 3], ['cuero', 'Chaqueta de cuero', 'f', 3]],
  capa: [['capucha', 'Sudadera con capucha', 'f', 3], ['sudadera', 'Sudadera', 'f', 2], ['jersey', 'Jersey', 'm', 3], ['cremallera', 'Jersey de cremallera', 'm', 3], ['cardigan', 'Cárdigan', 'm', 2], ['sobrecamisa', 'Sobrecamisa', 'f', 2], ['vaquera', 'Chaqueta vaquera', 'f', 2, 'calle', 1], ['varsity', 'Chaqueta varsity', 'f', 2], ['cortavientos', 'Cortavientos', 'm', 2], ['chandaltop', 'Chaqueta de chándal', 'f', 2]],
  arriba: [['camiseta', 'Camiseta', 'f', 1], ['mangalarga', 'Manga larga', 'f', 2], ['polo', 'Polo', 'm', 1], ['camisa', 'Camisa', 'f', 2, 'arreglado'], ['tirantes', 'Camiseta sin mangas', 'f', 1], ['tecnica', 'Camiseta técnica', 'f', 1, 'deporte']],
  abajo: [['vaquero', 'Vaquero', 'm', 2, 'calle', 1], ['cargo', 'Cargo', 'm', 2], ['chandal', 'Chándal', 'm', 2], ['pinzas', 'Pantalón de pinzas', 'm', 2, 'arreglado'], ['pantalon', 'Pantalón', 'm', 2], ['corto', 'Pantalón corto', 'm', 1], ['cortodep', 'Corto de deporte', 'm', 1, 'deporte'], ['mallas', 'Mallas', 'fp', 1, 'deporte']],
  calzado: [['zapatillas', 'Zapatillas', 'fp', 2], ['botas', 'Botas', 'fp', 3], ['mocasines', 'Mocasines', 'mp', 2, 'arreglado'], ['running', 'Zapatillas de correr', 'fp', 2, 'deporte'], ['chanclas', 'Chanclas', 'fp', 1]],
  accesorio: [['gorra', 'Gorra', 'f', 1], ['gorro', 'Gorro', 'm', 3], ['bufanda', 'Bufanda', 'f', 3], ['bolso', 'Bolso', 'm', 2], ['gafas', 'Gafas de sol', 'fp', 1]],
  interior: [['tirantesint', 'Camiseta de tirantes', 'f', 1], ['termica', 'Térmica', 'f', 3], ['mallastermicas', 'Mallas térmicas', 'fp', 2]]
};
const TYPES = {};
for (const [h, l] of Object.entries(TYPE_LIST)) for (const [k, label, g, w, t, denim] of l) TYPES[k] = { k, label, g, w, t: t || 'calle', denim: !!denim, hueco: h };

const BANDS = [{ id: 'muchoFrio', max: 5, name: 'Mucho frío' }, { id: 'frio', max: 12, name: 'Frío' }, { id: 'fresco', max: 18, name: 'Fresco' }, { id: 'templado', max: 24, name: 'Templado' }, { id: 'calor', max: 99, name: 'Calor' }];
const CAL = { friolero: -3, normal: 0, caluroso: 3 };
const NEED = {
  muchoFrio: { abrigo: [3, 4], arriba: [1, 3], abajo: [2, 4], calzado: [1, 4] },
  frio: { abrigo: [2, 3], arriba: [1, 3], abajo: [2, 4], calzado: [1, 4] },
  fresco: { capa: [1, 3], arriba: [1, 2], abajo: [1, 4], calzado: [1, 4] },
  templado: { arriba: [1, 2], abajo: [1, 3], calzado: [1, 4] },
  calor: { arriba: [1, 1], abajo: [1, 2], calzado: [1, 2] }
};
const OPT = {
  muchoFrio: { capa: [1, 4], accesorio: [2, 4] },
  frio: { capa: [1, 3], accesorio: [2, 4] },
  fresco: { accesorio: [1, 4] },
  templado: { capa: [1, 2], accesorio: [1, 2] },
  calor: { accesorio: [1, 1] }
};
const ORDER = ['abajo', 'calzado', 'abrigo', 'capa', 'arriba', 'accesorio'];

/* ================= Datos ================= */
const empty = () => ({ items: {}, favs: {}, hist: {}, del: {}, set: { cal: 'normal', u: 0 } });
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
let D = Object.assign(empty(), read('fits.data') || {});
let L = Object.assign({ key: null, user: null, rev: 0, dirty: false, upQ: [], delQ: [], loc: null, wx: null, wxAt: 0, day: '', sel: null, manual: null, occ: 'diario', look: {}, locked: {}, savedAt: 0, meta: null, hours: null, hoursDay: '', hoursDef: null, noJacketDay: '', jobs: [], av: {}, camAuto: true, fr: null, frAt: 0, frDay: '', priv: false, sharePend: null }, read('fits.local') || {});
function saveLocal() { try { localStorage.setItem('fits.data', JSON.stringify(D)); localStorage.setItem('fits.local', JSON.stringify(L)); } catch (e) { } }
const items = () => Object.values(D.items);
const byId = id => D.items[id];
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Fotos en el móvil (IndexedDB) para que la app vaya rápida y sin conexión
const idb = (() => {
  let p;
  const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('mchfits', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const run = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('photos', mode); const rq = fn(t.objectStore('photos')); t.oncomplete = () => res(rq && 'result' in rq ? rq.result : undefined); t.onerror = () => rej(t.error); }); };
  return { get: id => run('readonly', s => s.get(id)), put: (id, b) => run('readwrite', s => s.put(b, id)), del: id => run('readwrite', s => s.delete(id)), clear: () => run('readwrite', s => s.clear()) };
})();
const urls = new Map();
const img = id => urls.get(id) || '';
async function loadPhotos() {
  await Promise.all(items().map(async it => {
    if (urls.has(it.foto)) return;
    try { const b = await idb.get(it.foto); if (b) urls.set(it.foto, URL.createObjectURL(b)); } catch (e) { }
  }));
}

/* ================= Nube ================= */
async function rpc(fn, args) {
  const go = h => fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(args) });
  let r = await go({ apikey: PK });
  if (r.status === 401 || r.status === 403) r = await go({ apikey: ANON, Authorization: 'Bearer ' + ANON });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { }
  if (!r.ok) { const m = (j && (j.message || j.error)) || ('http' + r.status); const e = new Error(m); e.code = m; throw e; }
  return j;
}
function merge(a, b) {
  const o = empty();
  o.del = { ...(a.del || {}) };
  for (const k in (b.del || {})) o.del[k] = Math.max(o.del[k] || 0, b.del[k]);
  for (const m of ['items', 'favs', 'hist']) {
    const all = { ...(a[m] || {}) };
    for (const k in (b[m] || {})) if (!all[k] || (b[m][k].u || 0) > (all[k].u || 0)) all[k] = b[m][k];
    for (const k in all) { const t = o.del[m + ':' + k]; if (t && t >= (all[k].u || 0)) delete all[k]; }
    o[m] = all;
  }
  o.set = ((b.set && b.set.u) || 0) > ((a.set && a.set.u) || 0) ? b.set : (a.set || o.set);
  const old = Date.now() - 90 * 864e5;
  for (const k in o.del) if (o.del[k] < old) delete o.del[k];
  return o;
}
let syncT, syncing = false, again = false;
function touch() { L.dirty = true; saveLocal(); clearTimeout(syncT); syncT = setTimeout(sync, 1200); renderSync(); }
async function sync() {
  if (!L.user || !navigator.onLine) return;
  if (syncing) { again = true; return; }
  syncing = true;
  try {
    await flushPhotos();
    if (L.dirty) for (let i = 0; i < 4; i++) {
      const r = await rpc('fits_save', { p_key: L.key, p_data: JSON.stringify(D), p_base: L.rev, p_n: items().length });
      if (r.ok) { L.rev = r.rev; L.dirty = false; L.savedAt = Date.now(); saveLocal(); break; }
      D = merge(D, JSON.parse(r.data || '{}')); L.rev = r.rev; saveLocal();
      await loadPhotos(); renderAll(); fetchMissing();
    }
    // El look marcado con ✓ se comparte cuando sus fotos ya están en la nube
    if (L.sharePend && !L.upQ.length) try { const sp = L.sharePend; await rpc('fits_share', { p_key: L.key, p_day: sp.day, p_look: sp.look }); if (L.sharePend === sp) L.sharePend = null; saveLocal(); if (view === 'amigos') loadFriends(true); } catch (e) { }
  } catch (e) { if (e.code === 'nokey') return lost(); }
  finally { syncing = false; renderSync(); if (again) { again = false; setTimeout(sync, 400); } }
}
async function flushPhotos() {
  for (const id of [...L.upQ]) {
    const b = await idb.get(id).catch(() => null);
    if (b) { const r = await rpc('fits_photo_put', { p_key: L.key, p_id: id, p_type: b.type || 'image/png', p_data: await toB64(b) }); if (r && r.ok === false) { toast('No caben más fotos en la nube'); break; } }
    L.upQ = L.upQ.filter(x => x !== id); saveLocal();
  }
  for (const id of [...L.delQ]) { await rpc('fits_photo_del', { p_key: L.key, p_id: id }); L.delQ = L.delQ.filter(x => x !== id); saveLocal(); }
}
async function pull() {
  if (!L.user || !navigator.onLine) return;
  try {
    const r = await rpc('fits_load', { p_key: L.key });
    if (r.rev && r.rev !== L.rev) {
      D = merge(D, JSON.parse(r.data || '{}')); L.rev = r.rev;
      saveLocal(); await loadPhotos(); ensureLook(); renderAll();
    }
    if (L.dirty || L.upQ.length || L.delQ.length) sync();
    fetchMissing();
  } catch (e) { if (e.code === 'nokey') lost(); }
}
let fetching = false;
async function fetchMissing() {
  if (fetching || !navigator.onLine) return; fetching = true;
  try {
    const miss = items().map(i => i.foto).filter(id => id && !urls.has(id));
    for (let i = 0; i < miss.length; i += 6) {
      const got = await rpc('fits_photo_get', { p_key: L.key, p_ids: miss.slice(i, i + 6) });
      for (const p of got || []) { const b = fromB64(p.data, p.type); await idb.put(p.id, b).catch(() => { }); urls.set(p.id, URL.createObjectURL(b)); }
      renderAll();
    }
  } catch (e) { } finally { fetching = false; }
}
const toB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
function fromB64(s, type) { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type }); }
function lost() { L.user = null; L.rev = 0; saveLocal(); toast('Tu sesión ha caducado: vuelve a entrar'); showAuth('welcome'); }
function randKey() { const a = new Uint8Array(32); crypto.getRandomValues(a); return [...a].map(x => x.toString(16).padStart(2, '0')).join(''); }

/* ================= Tiempo ================= */
const DEF_HOURS = { a: 8, b: 20 };
const H0 = 6, H1 = 23; // la barra va de las 6 a las 23
async function refreshWeather(force) {
  if (!L.loc) return;
  if (!force && L.wx && L.wx.hours && Date.now() - L.wxAt < 40 * 60e3 && L.wx.day === dayKey()) return;
  try {
    const { lat, lon } = L.loc;
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=apparent_temperature,precipitation_probability,wind_speed_10m&timezone=auto&forecast_days=2`;
    const j = await (await fetch(u)).json();
    L.wx = parseWx(j); L.wxAt = Date.now(); saveLocal();
    if (L.manual == null) ensureLook();
    renderHoy();
  } catch (e) { if (force) toast('No llego al tiempo; prueba en un rato'); }
}
function parseWx(j) {
  const nowT = j.current.time, today = nowT.slice(0, 10), h = +nowT.slice(11, 13);
  const H = j.hourly; let day = today, nowH = h, label = '';
  if (h >= 22) { const d = new Date(today + 'T12:00'); d.setDate(d.getDate() + 1); day = dayKey(d); nowH = -1; label = 'Mañana'; }
  const hours = [];
  H.time.forEach((t, i) => { if (t.slice(0, 10) === day) hours.push({ h: +t.slice(11, 13), feels: Math.round(H.apparent_temperature[i]), rain: H.precipitation_probability[i] ?? 0, wind: Math.round(H.wind_speed_10m[i] ?? 0) }); });
  return { day: dayKey(), label, nowH, now: { t: Math.round(j.current.temperature_2m), feels: Math.round(j.current.apparent_temperature), wind: Math.round(j.current.wind_speed_10m) }, hours };
}
const range = () => (L.hoursDay === dayKey() && L.hours) || L.hoursDef || DEF_HOURS;
function hoursOut() {
  if (!L.wx || !L.wx.hours) return [];
  const r = range(); const s = L.wx.nowH >= 0 ? Math.max(r.a, L.wx.nowH) : r.a;
  return L.wx.hours.filter(x => x.h >= s && x.h <= r.b);
}
function setRange(r) {
  if (L.wx && L.wx.nowH >= 0 && r.b < L.wx.nowH) r.b = L.wx.nowH;
  L.hours = r; L.hoursDay = dayKey(); L.hoursDef = { ...r }; L.manual = null; saveLocal();
  ensureLook(); renderHoy();
}
function locate() { return new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error('nogeo')); navigator.geolocation.getCurrentPosition(p => res(p.coords), rej, { enableHighAccuracy: false, timeout: 15000, maximumAge: 30 * 60e3 }); }); }
async function placeName(lat, lon) {
  try { const j = await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=es`)).json(); return j.city || j.locality || j.principalSubdivision || ''; } catch (e) { return ''; }
}
async function useMyLocation() {
  try {
    const c = await locate();
    const lat = +c.latitude.toFixed(2), lon = +c.longitude.toFixed(2);
    L.loc = { lat, lon, city: await placeName(lat, lon), auto: true }; saveLocal();
    await refreshWeather(true);
  } catch (e) { toast(e && e.code === 1 ? 'Sin permiso de ubicación: elige tu ciudad en Ajustes' : 'No encuentro tu ubicación'); }
}
async function silentRelocate() {
  if (!L.loc || !L.loc.auto || !navigator.permissions) return;
  try {
    const st = await navigator.permissions.query({ name: 'geolocation' });
    if (st.state !== 'granted') return;
    const c = await locate(); const lat = +c.latitude.toFixed(2), lon = +c.longitude.toFixed(2);
    if (Math.abs(lat - L.loc.lat) + Math.abs(lon - L.loc.lon) > 0.05) { L.loc = { lat, lon, city: await placeName(lat, lon), auto: true }; saveLocal(); refreshWeather(true); }
  } catch (e) { }
}

/* ================= El plan del día: base, capa que te quitas, ropa de debajo ================= */
// Prendas que se quitan y se llevan en la mano sin problema
const EASY = new Set(['vaquera', 'sobrecamisa', 'cremallera', 'cortavientos', 'chandaltop', 'cardigan', 'varsity', 'sudadera', 'capucha', 'cazadora', 'bomber', 'cuero']);
// Lo que cuenta como chaqueta (además de todo lo de abrigo)
const JACKET = new Set(['vaquera', 'varsity', 'cortavientos']);
const bandFor = t => BANDS.find(b => t < b.max) || BANDS[4];
const bIdx = b => BANDS.indexOf(b);
const noJacketToday = () => L.noJacketDay === dayKey();
function coldWhen(hrs, isCold) {
  if (!hrs.length) return { label: '', when: '' };
  const c = hrs.map(isCold), first = c[0], last = c[c.length - 1];
  if (first && !last) { const i = c.indexOf(false); return { label: `Hasta las ${hrs[i].h}`, when: `hasta las ${hrs[i].h}` }; }
  if (last && !first) { const i = c.lastIndexOf(false) + 1; return { label: `Desde las ${hrs[i].h}`, when: `desde las ${hrs[i].h}` }; }
  if (first && last) return { label: 'Mañana y noche', when: 'a primera y a última hora' };
  return { label: 'Un rato', when: 'un rato' };
}
function plan() {
  const cal = CAL[D.set.cal] || 0;
  let hrs = hoursOut(), f;
  const manual = L.manual != null;
  if (manual || !hrs.length) { f = [manual ? L.manual : (L.wx ? L.wx.now.feels : 14)]; hrs = []; } else f = hrs.map(x => x.feels);
  const windy = hrs.some(x => x.wind >= 30);
  const s = [...f].sort((x, y) => x - y), min = s[0], max = s[s.length - 1], med = s[Math.floor((s.length - 1) / 2)];
  const adj = v => v + cal - (windy ? 2 : 0);
  const steady = max - min < 6;
  const nj = noJacketToday();
  const P = { min, max, med, steady, windy, manual, hrs, rain: hrs.some(x => x.rain >= 50), show: steady ? min : med, noJacket: nj, under: [], removable: null, msgs: [], forceCoat: false };
  const inter = items().filter(i => i.hueco === 'interior' && i.estado !== 'lavando');
  const pickT = tk => inter.find(i => i.tk === tk);
  const term = pickT('termica'), tir = pickT('tirantesint'), mall = pickT('mallastermicas');
  const hot = adj(max) > 18;
  const tB = adj(steady ? min : med), tC = adj(min);
  let bonus = 0;
  if (nj) {
    if (term && !hot) { P.under.push(term.id); bonus += 4; }
    if (tir && bandFor(tB).id !== 'calor') { P.under.push(tir.id); bonus += 1.5; }
    if (mall && !hot && tC < 8) { P.under.push(mall.id); bonus += 1; }
  } else if (bandFor(tC).id === 'muchoFrio' && !hot) { for (const x of [tir, term, mall]) if (x) P.under.push(x.id); }
  P.base = bandFor(tB + bonus); P.cold = bandFor(tC + bonus);
  P.need = { ...NEED[P.base.id] }; P.opt = { ...OPT[P.base.id] };
  const colder = !steady && bIdx(P.cold) < bIdx(P.base);
  const isCold = x => bIdx(bandFor(adj(x.feels) + bonus)) < bIdx(P.base);
  if (nj) {
    if (tB < 3) { P.msgs.push('Con este frío hace falta abrigo, aunque hoy prefieras no llevarlo.'); P.forceCoat = true; P.need.abrigo = NEED.muchoFrio.abrigo; }
    else {
      if (P.need.abrigo) { delete P.need.abrigo; P.need.capa = [3, 4]; }
      delete P.opt.abrigo; delete P.opt.capa;
      if (colder) P.msgs.push(`Sin chaqueta pasarás algo de fresco ${coldWhen(hrs, isCold).when} (${min}°).`);
    }
  } else if (colder) {
    if (P.need.abrigo) P.need.abrigo = NEED[P.cold.id].abrigo || P.need.abrigo;
    else {
      const cw = coldWhen(hrs, isCold);
      const ch = hrs.filter(isCold), cv = ch.map(x => adj(x.feels) + bonus).sort((x, y) => x - y);
      const cb = bandFor(cv[Math.floor((cv.length - 1) / 2)]);
      const w = { muchoFrio: [3, 4], frio: [2, 3], fresco: [1, 2], templado: [1, 2], calor: [1, 1] }[cb.id];
      P.removable = { range: w, bulky: ch.filter(x => bandFor(adj(x.feels) + bonus).id === 'muchoFrio').length > 2, label: cw.label, when: cw.when };
      P.need.abrigo = w; delete P.opt.capa;
    }
  }
  return P;
}
const planKey = P => [P.base.id, P.removable ? P.cold.id + P.removable.label : '', P.noJacket, P.under.join(','), P.forceCoat].join('|');

/* ================= Calcetines ================= */
// Los que tienes: largos y cortos en blanco o negro, e invisibles
function socksFor(look, P) {
  const sh = byId(look.calzado); if (!sh) return null;
  const pa = byId(look.abajo); const cae = pa ? caeOf(pa) : 'tapa';
  const shL = +sh.claridad || .5;
  const tops = [look.arriba, look.capa, look.abajo].map(byId).filter(Boolean);
  const outfitL = tops.length ? tops.reduce((a, i) => a + (+i.claridad || .5), 0) / tops.length : .5;
  const byShoe = shL > .6 ? 'blancos' : shL < .35 ? 'negros' : (outfitL > .5 ? 'blancos' : 'negros');
  const byPant = pa ? ((+pa.claridad || .5) < .5 ? 'negros' : 'blancos') : byShoe;
  const warm = ['templado', 'calor'].includes(P.base.id);
  if (sh.tk === 'chanclas') return { t: 'Sin calcetines', why: 'con chanclas, mejor el pie al aire' };
  if (sh.tk === 'mocasines') {
    if (cae === 'corto' || warm) return { t: 'Invisibles', why: 'con mocasines y calor, que parezca que vas sin calcetines' };
    return { t: 'Largos ' + byPant, why: 'con mocasines y frío: del color del pantalón' };
  }
  if (sh.tk === 'botas') return { t: 'Largos ' + (cae === 'corto' ? 'blancos' : byPant), why: cae === 'corto' ? 'asoman por encima de la bota: blancos quedan limpios' : 'altos para que la bota no roce; casi no se ven' };
  if (L.occ === 'deporte' || sh.tk === 'running') return { t: 'Cortos ' + byShoe, why: 'para entrenar, tobilleros del color de las zapatillas' };
  if (cae === 'corto') return { t: 'Largos ' + byShoe, why: 'se ven con el pantalón corto: del color de las zapatillas' };
  if (cae === 'tobillo') return { t: 'Largos ' + byShoe, why: 'se ven por el tobillo: del color de las zapatillas' };
  if (P.base.id === 'calor') return { t: 'Cortos ' + byShoe, why: 'el pantalón los tapa y hace calor' };
  return { t: 'Largos ' + byShoe, why: 'el pantalón los tapa; del color de las zapatillas por si asoman' };
}

/* ================= Generador de looks ================= */
function okOcc(it, slot, occ, relax) {
  if (occ === 'deporte') { if (['arriba', 'abajo', 'calzado'].includes(slot)) return relax ? it.tipo !== 'arreglado' : it.tipo === 'deporte'; return it.tipo !== 'arreglado'; }
  if (occ === 'salir') return it.tipo !== 'deporte';
  return relax ? it.tipo !== 'deporte' : it.tipo === 'calle';
}
// Capas de fuera (van por encima de una sudadera o un jersey)
const OUTER = new Set(['vaquera', 'varsity', 'cortavientos', 'sobrecamisa']);
const isOuter = i => i.hueco === 'abrigo' || OUTER.has(i.tk);
function candidates(slot, range, occ, P, optional) {
  const av = items().filter(i => i.estado !== 'lavando' && i.hueco !== 'interior' && urls.has(i.foto));
  const withCapa = !!(P.need.capa || P.opt.capa);
  let pool;
  if (slot === 'abrigo' && P.removable) {
    pool = av.filter(i => (i.hueco === 'abrigo' || i.hueco === 'capa') && (EASY.has(i.tk) || (P.removable.bulky && i.hueco === 'abrigo')));
    if (withCapa) pool = pool.filter(isOuter);
  } else {
    pool = av.filter(i => i.hueco === slot);
    if (P.base.id === 'fresco' && slot === 'capa' && !P.noJacket && !P.removable) pool = pool.concat(av.filter(i => i.hueco === 'abrigo' && (+i.abriga || 2) <= 2));
    if (P.base.id === 'frio' && slot === 'abrigo') pool = pool.concat(av.filter(i => i.hueco === 'capa' && ((+i.abriga || 2) >= 3 || OUTER.has(i.tk))));
    if (slot === 'capa' && (P.removable || P.need.abrigo)) pool = pool.filter(i => !OUTER.has(i.tk));
  }
  if (P.noJacket && slot !== 'abrigo') pool = pool.filter(i => i.hueco !== 'abrigo' && !JACKET.has(i.tk));
  const inR = (i, a, z) => { const w = +i.abriga || 2; return w >= a && w <= z; };
  const warmOk = i => (slot === 'abrigo' && OUTER.has(i.tk) && i.hueco === 'capa') ? (+i.abriga || 2) >= range[0] - 1 && (+i.abriga || 2) <= range[1] : inR(i, range[0], range[1]);
  let l = pool.filter(i => warmOk(i) && okOcc(i, slot, occ, false));
  if (!l.length) l = pool.filter(i => warmOk(i) && okOcc(i, slot, occ, true));
  if (!l.length && !optional) l = pool.filter(i => inR(i, range[0] - 1, range[1] + 1) && okOcc(i, slot, occ, true));
  return l;
}
const keyOf = look => Object.values(look || {}).filter(Boolean).sort().join('_');
function recentSet() { const lim = dayKey(new Date(Date.now() - 3 * 864e5)), r = new Set(); for (const h of Object.values(D.hist)) if (h.id >= lim && h.id !== dayKey()) for (const v of Object.values(h.look || {})) r.add(v); return r; }
function likeCount() { const m = {}; for (const f of Object.values(D.favs)) for (const v of Object.values(f.look || {})) m[v] = (m[v] || 0) + 1; return m; }
const ctxNow = P => ({ occ: L.occ, likes: likeCount(), recent: recentSet(), rain: (P || plan()).rain });
/* Conjuntos: una prenda de arriba y una de abajo que van juntas (chándal, vaquera con vaquero, camisa con corto) */
const SET_TOP = ['arriba', 'capa', 'abrigo'];
const canSet = it => it && (it.hueco === 'abajo' || SET_TOP.includes(it.hueco));
const setMate = it => it && it.conj ? items().find(o => o.id !== it.id && o.conj === it.conj) || null : null;
// El conjunto entero puesto hoy: [arriba, abajo] o null
function wholeSet(look) {
  const b = byId(look.abajo); if (!b || !b.conj) return null;
  for (const s of SET_TOP) { const t = byId(look[s]); if (t && t.conj === b.conj) return [t, b]; }
  return null;
}
function score(look, ctx) {
  const its = Object.entries(look).map(([s, id]) => [s, byId(id)]).filter(x => x[1]);
  if (!its.length) return 0;
  let sc = 0;
  const col = its.filter(([s]) => s !== 'accesorio');
  const fams = new Set(col.map(([, i]) => i.familia || 'neutro'));
  const non = [...fams].filter(f => f !== 'neutro');
  if (non.length > 2) sc -= 6; if (fams.size > 3) sc -= 4;
  const strong = col.filter(([, i]) => i.familia === 'color').length; if (strong > 1) sc -= 10;
  const prints = col.filter(([, i]) => i.estampado === 'estampado').length; if (prints > 1) sc -= 10;
  if (strong + prints >= 1) sc -= col.filter(([, i]) => i.familia !== 'neutro' && i.familia !== 'color' && i.estampado !== 'estampado').length * 1.5;
  // Conjunto entero: suma un poco (no siempre, que la parte de abajo también va suelta). Piezas de dos conjuntos distintos: no
  const whole = wholeSet(look), bot = byId(look.abajo);
  if (whole) sc += ctx.setBias ?? 1;
  // Piezas de dos conjuntos distintos: se combinan como cualquier prenda, salvo si los colores son casi iguales
  // (gris con otro gris, negro con marino): eso parece un conjunto que no casa. Los dos negros sí valen
  else if (bot && bot.conj) for (const x of SET_TOP) {
    const t = byId(look[x]); if (!t || !t.conj || t.conj === bot.conj || (t.color === 'negro' && bot.color === 'negro')) continue;
    const a = hexLab(t.hex), b = hexLab(bot.hex); if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 25) sc -= 6;
  }
  const den = col.filter(([s, i]) => i.familia === 'vaquero' && s !== 'calzado').map(([, i]) => +i.claridad || .5);
  if (den.length >= 2 && !whole) { const d = Math.abs(den[0] - den[1]); sc -= (d > .12 && d < .35) ? 6 : 1; }
  if (fams.size === 1 && col.length >= 3 && !whole) { const Lg = col.map(([, i]) => +i.claridad || .5); if (Math.max(...Lg) - Math.min(...Lg) < .2) sc -= 3; }
  const top = look.capa || look.abrigo || look.arriba;
  if (top && look.abajo && byId(top) && byId(look.abajo)) { const d = Math.abs((+byId(top).claridad || .5) - (+byId(look.abajo).claridad || .5)); if (d > .25) sc += 1.5; }
  const sh = look.calzado && byId(look.calzado);
  if (sh) { const c = +sh.claridad || .5; if (col.some(([s, i]) => s !== 'calzado' && Math.abs((+i.claridad || .5) - c) < .15)) sc += .8; if (ctx.rain && (c > .8 || sh.tk === 'mocasines')) sc -= 2.5; }
  if (ctx.occ === 'salir') sc += its.filter(([, i]) => i.tipo === 'arreglado').length * 1.2;
  for (const [, i] of its) { sc += Math.min(3, (ctx.likes || {})[i.id] || 0) * .4; if (ctx.recent && ctx.recent.has(i.id)) sc -= 1.2; }
  return sc;
}
const seen = new Set(); let cyc = {}, selSlot = null;
const pick = a => a[Math.floor(Math.random() * a.length)];
function generate() {
  const P = plan(), ctx = ctxNow(P), lists = {};
  // Unas veces toca el conjunto entero y otras la parte de abajo con otra cosa
  ctx.setBias = Math.random() < .4 ? 2.5 : -.5;
  for (const s in P.need) lists[s] = candidates(s, P.need[s], L.occ, P);
  for (const s in P.opt) lists[s] = candidates(s, P.opt[s], L.occ, P, true);
  const locked = {}; for (const s in L.locked) if (byId(L.locked[s]) && (s in P.need || s in P.opt)) locked[s] = L.locked[s];
  let best = {}, bs = -1e9;
  for (let n = 0; n < 700; n++) {
    const look = {};
    for (const s in P.need) { if (locked[s]) look[s] = locked[s]; else if (lists[s].length) look[s] = pick(lists[s]).id; }
    for (const s in P.opt) { if (locked[s]) look[s] = locked[s]; else if (lists[s].length && Math.random() < (P.base.id === 'muchoFrio' && s === 'capa' ? .7 : .45)) look[s] = pick(lists[s]).id; }
    const ids = Object.values(look); if (new Set(ids).size !== ids.length) continue;
    let sc = score(look, ctx) + Math.random() * 1.5;
    if (seen.has(keyOf(look))) sc -= 40;
    if (sc > bs) { bs = sc; best = look; }
  }
  L.look = best; seen.add(keyOf(best)); cyc = {}; selSlot = null;
  L.meta = { key: planKey(P), removable: P.removable && best.abrigo ? { slot: 'abrigo', label: P.removable.label, when: P.removable.when } : null };
  saveLocal();
}
function ensureLook() {
  if (!items().length) return;
  const P = plan();
  const stale = Object.values(L.look || {}).some(id => !byId(id) || byId(id).estado === 'lavando');
  const holes = Object.keys(P.need).some(s => !byId(L.look[s]) && candidates(s, P.need[s], L.occ, P).length);
  if (!keyOf(L.look) || stale || holes || !L.meta || L.meta.key !== planKey(P)) generate();
}
function swapSlot(slot) {
  const P = plan(), range = P.need[slot] || P.opt[slot] || [1, 4];
  const others = new Set(Object.entries(L.look).filter(([s]) => s !== slot).map(([, id]) => id));
  const l = candidates(slot, range, L.occ, P, !P.need[slot]).filter(i => !others.has(i.id));
  if (l.length < 2) { toast(l.length ? 'No tienes otra prenda que encaje aquí' : 'No hay prendas para este hueco'); return; }
  const ctx = ctxNow(P);
  const ranked = l.map(i => [i.id, score({ ...L.look, [slot]: i.id }, ctx)]).sort((a, z) => z[1] - a[1]).map(x => x[0]);
  let k = (cyc[slot] ?? ranked.indexOf(L.look[slot])) + 1;
  if (ranked[k % ranked.length] === L.look[slot]) k++;
  cyc[slot] = k % ranked.length;
  L.look = { ...L.look, [slot]: ranked[cyc[slot]] }; saveLocal();
}

/* ================= Flat-lay de cabeza a pies ================= */
function layout(look) {
  const P = { abajo: [70, 196, 250, 0], calzado: [99, 388, 96, 0] };
  const outer = ['abrigo', 'capa'].filter(s => look[s]);
  if (outer.length === 2) { P.abrigo = [30, 40, 196, -7]; P.capa = [176, 50, 180, 6]; P.arriba = [122, 100, 146, 0]; P.accesorio = [282, 6, 84, 8]; }
  else if (outer.length === 1) { P[outer[0]] = [40, 32, 200, -6]; P.arriba = [164, 70, 160, 5]; P.accesorio = [286, 4, 84, 8]; }
  else { P.arriba = [102, 46, 186, 0]; P.accesorio = [282, 8, 90, 8]; }
  return P;
}
const pct = (v, t) => (v / t * 100).toFixed(2) + '%';
const LOCK = '<span class="lockdot"><svg viewBox="0 0 14 14" fill="currentColor"><rect x="2.5" y="6" width="9" height="6.5" rx="1.6"/><path d="M4.5 6V4.5a2.5 2.5 0 0 1 5 0V6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></span>';
function stageHTML(look, { interactive = false, need = null, get = byId } = {}) {
  const P = layout(look); let h = '';
  for (const s of ORDER) {
    const it = get(look[s]);
    if (!it) {
      if (interactive && need && s in need) {
        const p = P[s] || [46, 30, 196, 0]; const sz = s === 'calzado' ? 192 : p[2] * .8;
        h += `<div class="miss" style="left:${pct(p[0], 390)};top:${pct(p[1], 488)};width:${pct(sz, 390)}">Falta ${esc(SLOTS_LONG[s])}</div>`;
      }
      continue;
    }
    const [x, y, z, r] = P[s];
    const attrs = interactive ? `role="button" tabindex="0" aria-label="${esc(it.nombre)}" data-slot="${s}"${selSlot === s ? ' data-sel' : ''}` : 'aria-hidden="true"';
    const lock = (interactive && L.locked[s] === it.id ? LOCK : '') + (interactive && L.meta && L.meta.removable && L.meta.removable.slot === s ? `<span class="tag">${esc(L.meta.removable.label)}</span>` : '');
    const u = img(it.foto);
    const piece = (xx, yy, zz, cls, lk) => `<div class="pc${cls}" ${attrs} style="left:${pct(xx, 390)};top:${pct(yy, 488)};width:${pct(zz, 390)};transform:rotate(${r}deg)">${u ? `<img src="${u}" alt="">` : fMiss.has(it.foto) ? '' : '<span class="ghost"></span>'}${lk}</div>`;
    if (s === 'calzado') h += it.par ? piece(105, 360, 180, '', lock) : piece(x, y, z, '', lock) + piece(x + z, y, z, ' flip', '');
    else h += piece(x, y, z, '', lock);
  }
  return h;
}

/* ================= Pantallas ================= */
const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], MON = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const nice = d => DAYS[d.getDay()] + ', ' + d.getDate() + ' de ' + MON[d.getMonth()];
const SOCK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 2.5h6v8.2l2.9 2.6a2.6 2.6 0 0 1-3.5 3.9L7.8 13A2.6 2.6 0 0 1 7 11.1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 5h6" stroke="currentColor" stroke-width="1.5"/></svg>';
const DROP = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M5 1C3.5 3.4 1.6 5.6 1.6 7.6a3.4 3.4 0 0 0 6.8 0C8.4 5.6 6.5 3.4 5 1z" fill="currentColor"/></svg>';

// Dibujos de producto para la ropa sin foto (estilo ficha técnica con volumen)
let svgN = 0;
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const FLAT = {
  termica: {
    tex: 'waffle',
    body: 'M77 34 C85 45 115 45 123 34 L147 42 C155 45 159 50 161 57 L179 145 C180 150 177 154 172 155 L161 157 C156 158 152 155 151 150 L138 94 L138 170 C138 175 134 178 129 178 L71 178 C66 178 62 175 62 170 L62 94 L49 150 C48 155 44 158 39 157 L28 155 C23 154 20 150 21 145 L39 57 C41 50 45 45 53 42 Z',
    trim: ['M77 34 C85 45 115 45 123 34 L119 32 C112 40 88 40 81 32 Z'],
    seams: ['M62 94 C61 80 58 65 53 50', 'M138 94 C139 80 142 65 147 50', 'M62 166 L138 166', 'M24.5 142 L38 146', 'M175.5 142 L162 146']
  },
  tirantesint: {
    tex: 'rib',
    body: 'M71 26 L83 26 C85 46 115 46 117 26 L129 26 C130 47 135 63 147 71 L147 170 C147 175 143 178 138 178 L62 178 C57 178 53 175 53 170 L53 71 C65 63 70 47 71 26 Z',
    trim: ['M83 26 C85 46 115 46 117 26 L113 26 C111 41 89 41 87 26 Z', 'M71 26 C70 47 65 63 53 71 L53 76 C68 67 74 50 75 26 Z', 'M129 26 C130 47 135 63 147 71 L147 76 C132 67 126 50 125 26 Z'],
    seams: ['M53 166 L147 166']
  },
  mallastermicas: {
    tex: 'waffle',
    body: 'M67 22 L133 22 C136 34 140 48 140 62 C140 98 133 134 127 178 C126.5 181 124 183 121 183 L109 183 C106 183 104 181 104 178 L101.2 94 C100.9 89 99.1 89 98.8 94 L96 178 C96 181 94 183 91 183 L79 183 C76 183 73.5 181 73 178 C67 134 60 98 60 62 C60 48 64 34 67 22 Z',
    trim: ['M67 22 L133 22 C134 26 135 31 136 36 C112 38.5 88 38.5 64 36 C65 31 66 26 67 22 Z'],
    seams: ['M100 39 L100 88', 'M75 171 L95 171', 'M105 171 L125 171']
  }
};
function flatSVG(tk, hex, cls = 'flat') {
  const f = FLAT[tk]; if (!f) return '';
  const id = 'fl' + (++svgN), c = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#8E8E93', light = lum(c) > .62;
  const ink = light ? '0,0,0' : '255,255,255';
  const tex = f.tex === 'waffle'
    ? `<pattern id="${id}t" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 2H4M2 0V4" stroke="#000" stroke-opacity="${light ? .028 : lum(c) > .3 ? .06 : .14}" stroke-width=".8"/></pattern>`
    : `<pattern id="${id}t" width="3.2" height="10" patternUnits="userSpaceOnUse"><path d="M1.6 0V10" stroke="#000" stroke-opacity="${light ? .045 : .16}" stroke-width="1"/></pattern>`;
  return `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true"><defs>${tex}
<linearGradient id="${id}a" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${light ? .45 : .1}"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${light ? .08 : .28}"/></linearGradient>
<radialGradient id="${id}b" cx=".5" cy=".42" r=".7"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${light ? .1 : .22}"/></radialGradient></defs>
<path d="${f.body}" fill="${c}"/><path d="${f.body}" fill="url(#${id}t)"/><path d="${f.body}" fill="url(#${id}a)"/><path d="${f.body}" fill="url(#${id}b)"/>
${f.trim.map(d => `<path d="${d}" fill="${c}"/><path d="${d}" fill="rgb(${ink})" fill-opacity="${light ? .05 : .07}"/>`).join('')}
<g fill="none" stroke="rgb(${ink})" stroke-opacity="${light ? .22 : .28}" stroke-width="1.1" stroke-dasharray="2.6 2.2" stroke-linecap="round">${f.seams.map(d => `<path d="${d}"/>`).join('')}</g>
<path d="${f.body}" fill="none" stroke="rgb(0,0,0)" stroke-opacity="${light ? .2 : .45}" stroke-width="1" stroke-linejoin="round"/></svg>`;
}

const CHEV = '<svg class="chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5"/></svg>';
const NOIMG = '<svg class="noimg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M17 8l-9 5 3 9 5-2v20h16V20l5 2 3-9-9-5c-1 3-4 5-7 5s-6-2-7-5z"/></svg>';
function smooth(p) {
  if (p.length < 2) return '';
  let d = `M${p[0][0].toFixed(2)} ${p[0][1].toFixed(2)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}
const barHours = () => (L.wx && L.wx.hours ? L.wx.hours.filter(x => x.h >= H0 && x.h <= H1) : []);
function renderWx() {
  const head = $('#wxHead'), el = $('#wx');
  if (!L.loc) {
    head.innerHTML = `<div class="wxnone"><div><b>Tiempo automático</b><span>Saco la sensación térmica de hoy donde estés.</span></div><button class="soft sm press" data-act="loc">Usar mi ubicación</button></div>`;
    el.innerHTML = ''; return;
  }
  const w = L.wx, city = esc(L.loc.city || 'Tu zona');
  const refresh = `<button class="icon press" data-act="wx" aria-label="Actualizar el tiempo"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3h-3"/></svg></button>`;
  if (!w || !w.hours) { head.innerHTML = `<div class="wxhead"><b>${city}</b><span>Buscando el tiempo…</span>${refresh}</div>`; el.innerHTML = ''; return; }
  head.innerHTML = `<div class="wxhead"><b>${city}</b><span>${w.label ? 'Previsión de mañana' : `Ahora ${w.now.t}°, sensación ${w.now.feels}°`}</span>${refresh}</div>`;
  const hs = barHours(), N = hs.length; if (!N) { el.innerHTML = ''; return; }
  const fs = hs.map(x => x.feels), lo = Math.min(...fs), hi = Math.max(...fs);
  const X = i => (i + .5) / N * 100, Y = v => hi === lo ? 26 : 40 - (v - lo) / (hi - lo) * 32;
  const d = smooth(hs.map((x, i) => [X(i), Y(x.feels)]));
  const iLo = fs.indexOf(lo), iHi = fs.indexOf(hi);
  const lab = (i, cls) => `<span class="tlab${cls}" style="left:${Math.min(95, Math.max(5, X(i))).toFixed(2)}%;top:${(Y(fs[i]) - 6).toFixed(1)}px">${fs[i]}°</span>`;
  el.innerHTML = `<div class="range" role="group" aria-label="Horas que vas a estar fuera">
    <svg class="curve" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="selClip"><rect id="selRect" x="0" y="-20" width="0" height="90"/></clipPath></defs>
      <path class="area" d="${d} L${X(N - 1).toFixed(2)} 46 L${X(0).toFixed(2)} 46 Z" clip-path="url(#selClip)"/><path class="base" d="${d}"/><path class="sel" d="${d}" clip-path="url(#selClip)"/></svg>
    ${hi === lo ? lab(0, '') : lab(iHi, '') + (Math.abs(X(iHi) - X(iLo)) >= 16 ? lab(iLo, ' lo') : '')}
    <div class="drops">${hs.map((x, i) => x.rain >= 50 ? `<i style="left:${X(i).toFixed(2)}%"></i>` : '').join('')}</div>
    <div class="track"><div class="past"></div><div class="sel"></div></div>
    <div class="ticks">${hs.map((x, i) => x.h % 3 === 0 ? `<span style="left:${X(i).toFixed(2)}%">${x.h}</span>` : '').join('')}</div>
  </div>
  <div class="hsum"><b id="hRange"></b><span class="foot">Arrastra para cambiar</span></div>`;
  paintBar(range());
}
function paintBar(r) {
  const hs = barHours(), N = hs.length; if (!N) return;
  const nowH = L.wx.nowH >= 0 ? L.wx.nowH : -1;
  const a = Math.max(r.a, nowH < 0 ? r.a : nowH), b = Math.max(r.b, a);
  const ia = Math.max(0, hs.findIndex(x => x.h === a)), ib0 = hs.findIndex(x => x.h === b), ib = ib0 < 0 ? N - 1 : ib0;
  const left = ia / N * 100, width = (Math.max(ia, ib) - ia + 1) / N * 100;
  const sel = $('.track .sel'); if (sel) { sel.style.left = left + '%'; sel.style.width = `max(${width}%, 52px)`; }
  const past = $('.track .past'); if (past) { const ip = nowH < 0 ? 0 : Math.max(0, hs.findIndex(x => x.h === nowH)); past.style.width = (ip / N * 100) + '%'; }
  const rect = $('#selRect'); if (rect) { rect.setAttribute('x', left); rect.setAttribute('width', width); }
  const t = $('#hRange'); if (t) t.textContent = `Fuera de ${a} a ${b} h`;
}
function renderHoy() {
  renderWx();
  const P = plan();
  $('#deg').textContent = P.show + '°';
  let sub = P.base.name;
  if (D.set.cal !== 'normal') sub += D.set.cal === 'friolero' ? ', para friolero' : ', para caluroso';
  $('#bandName').textContent = sub;
  const note = $('#wxNote');
  if (P.manual) { note.innerHTML = 'Lo has ajustado a mano. <button class="inl" data-act="auto">Usar el tiempo</button>'; note.hidden = !L.wx; }
  else if (P.hrs.length) {
    const bits = [];
    if (P.steady) bits.push(`Look para ${P.min}°, lo más frío de tus horas fuera.`);
    else bits.push(`De ${P.min}° a ${P.max}° mientras estás fuera: la ropa es para ${P.med}°${P.removable ? ' y una capa que te quitas' : ''}.`);
    if (P.windy) bits.push('Hace viento: te abrigo un poco más.');
    if (P.rain) bits.push('Puede llover: mejor calzado que no sea claro.');
    note.textContent = bits.join(' '); note.hidden = false;
  } else note.hidden = true;
  for (const x of $$('#occ button')) x.setAttribute('aria-pressed', x.dataset.v === L.occ);
  $('#noJacket').checked = P.noJacket;
  const st = $('#stage');
  if (!items().some(i => i.hueco !== 'interior')) { st.innerHTML = items().length ? '<div class="empty"><b>Falta tu ropa</b>La ropa de debajo ya está. Añade el resto con foto y aquí te monto el look del día.<div><button class="cta press" data-add>Añadir prendas</button></div></div>' : '<div class="empty"><b>Tu armario está vacío</b>Añade unas cuantas prendas y aquí te monto el look del día.<div><button class="cta press" data-add>Añadir prendas</button></div></div>'; $('#btnOtro').disabled = true; $('#why').textContent = ''; $('#under').hidden = true; $('#socks').hidden = true; return; }
  $('#btnOtro').disabled = false;
  let h = stageHTML(L.look, { interactive: true, need: P.need });
  if (selSlot && L.look[selSlot]) {
    const Q = layout(L.look)[selSlot]; const cx = selSlot === 'calzado' ? 195 : Q[0] + Q[2] / 2; const cy = Math.max(70, Q[1] + Q[2] * .25);
    const locked = L.locked[selSlot] === L.look[selSlot];
    h += `<div class="pop" style="left:${pct(Math.min(300, Math.max(90, cx)), 390)};top:${pct(cy, 488)}"><button data-pop="swap">Cambiar</button><button data-pop="lock">${locked ? 'Soltar' : 'Fijar'}</button><button data-pop="see">Ver</button></div>`;
  }
  st.innerHTML = h;
  const und = P.under.map(byId).filter(Boolean);
  $('#under').hidden = !und.length;
  if (und.length) $('#under').innerHTML = `<span>Debajo</span>${und.map(i => `<button class="uchip press" data-item="${esc(i.id)}">${FLAT[i.tk] && !img(i.foto) ? flatSVG(i.tk, i.hex) : ''}${esc(i.nombre)}</button>`).join('')}`;
  const sk = socksFor(L.look, P);
  $('#socks').hidden = !sk;
  if (sk) $('#socks').innerHTML = `${SOCK}<b>${esc(sk.t === 'Sin calcetines' || sk.t === 'Invisibles' ? sk.t : 'Calcetines ' + sk.t.toLowerCase())}</b><span>${esc(sk.why)}</span>`;
  const isFav = !!D.favs[keyOf(L.look)];
  $('#btnFav path').setAttribute('fill', isFav ? 'currentColor' : 'none'); $('#btnFav').setAttribute('aria-pressed', isFav);
  const worn = D.hist[dayKey()] && keyOf(D.hist[dayKey()].look) === keyOf(L.look);
  $('#btnWear').setAttribute('aria-pressed', !!worn);
  const missing = Object.keys(P.need).filter(s => !byId(L.look[s]));
  const lines = [];
  const fm = L.meta && L.meta.from;
  if (fm && fm.k === keyOf(L.look)) {
    lines.push(`Parecido al look de @${fm.u}.`);
    for (const x of fm.none || []) lines.push(`No tienes nada parecido a su ${SLOTS_LONG[x]}.`);
    for (const x of fm.skip || []) lines.push(`Su ${SLOTS_LONG[x]} hoy no te hace falta.`);
  }
  const ws = wholeSet(L.look);
  if (ws) lines.push(ws[1].tk === 'chandal' ? 'Llevas el chándal entero, arriba y abajo a juego.' : `Llevas el conjunto entero: ${ws[0].nombre} y ${ws[1].nombre}.`);
  const rm = L.meta && L.meta.removable && byId(L.look[L.meta.removable.slot]);
  if (rm) lines.push(`${rm.nombre} ${L.meta.removable.when}: después, en la mano o en la mochila.`);
  lines.push(...P.msgs);
  if (missing.length) lines.push(`Para hoy te falta ${missing.map(s => s === 'abrigo' && P.removable ? 'una capa que se quite fácil (chaqueta, sobrecamisa, sudadera…)' : SLOTS_LONG[s]).join(' y ')}${L.occ !== 'diario' ? ' para esta ocasión' : ''}.`);
  if (!lines.length) lines.push('Toca una prenda para cambiarla o dejarla fija.');
  $('#why').textContent = lines.join(' ');
}
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : '';
const itemSub = i => cap(i.color) || (TYPES[i.tk] ? TYPES[i.tk].label : '');
const picOf = (i, cls) => img(i.foto) ? `<img src="${img(i.foto)}" alt="${esc(i.nombre || '')}"${cls === 'lazy' ? ' loading="lazy"' : ''}>` : (i.foto && !fMiss.has(i.foto) ? '<span class="ghost"></span>' : (FLAT[i.tk] ? flatSVG(i.tk, i.hex) : NOIMG));
const tileHTML = i => `<button class="tile press${i.estado === 'lavando' ? ' wash' : ''}${jobFor(i.id) ? ' fixing' : ''}" data-item="${esc(i.id)}"><div class="ph">${picOf(i, 'lazy')}${i.estado === 'lavando' ? '<span class="badge">Lavando</span>' : ''}</div><b>${esc(i.nombre || 'Prenda')}</b><span>${esc(itemSub(i))}</span></button>`;
let filter = 'todo', favTab = 'looks';
const oi = h => { const i = ORDER.indexOf(h); return i < 0 ? 99 : i; };
function renderArmario() {
  const its = items(), counts = {};
  for (const i of its) counts[i.hueco] = (counts[i.hueco] || 0) + 1;
  const f = [['todo', 'Todo'], ...Object.keys(SLOTS).filter(s => counts[s]).map(s => [s, SLOTS_PL[s]])];
  if (its.some(i => i.estado === 'lavando')) f.push(['lavando', 'Lavando']);
  if (!f.some(x => x[0] === filter)) filter = 'todo';
  $('#filters').innerHTML = its.length ? f.map(([k, n]) => `<button class="pill press" data-f="${k}" aria-pressed="${k === filter}">${n}</button>`).join('') : '';
  $('#count').textContent = its.length ? (its.length === 1 ? '1 prenda' : its.length + ' prendas') : 'Tu ropa';
  renderJobs();
  const sortF = (a, z) => oi(a.hueco) - oi(z.hueco) || (z.creado || 0) - (a.creado || 0);
  const emptyH = '<div class="empty"><b>Aún no hay nada aquí</b>Haz fotos a tus prendas y las guardo todas con el mismo fondo.<div><button class="cta press" data-add>Añadir prendas</button></div></div>';
  if (filter === 'todo') {
    const groups = Object.keys(SLOTS).map(h => [h, its.filter(i => i.hueco === h).sort(sortF)]).filter(([, l]) => l.length);
    $('#grid').innerHTML = groups.length ? groups.map(([h, l]) => `<section class="shelfsec"><div class="shelfhead"><h3>${SLOTS_PL[h]}</h3>${l.length > 2 ? `<button data-f="${h}">Ver todo${CHEV}</button>` : ''}</div><div class="shelf">${l.map(tileHTML).join('')}</div></section>`).join('') : emptyH;
  } else {
    const list = its.filter(i => filter === 'lavando' ? i.estado === 'lavando' : i.hueco === filter).sort(sortF);
    $('#grid').innerHTML = list.length ? `<div class="grid">${list.map(tileHTML).join('')}</div>` : emptyH;
  }
}
function renderFavs() {
  for (const x of $$('#favSeg button')) x.setAttribute('aria-pressed', x.dataset.v === favTab);
  const list = favTab === 'looks' ? Object.values(D.favs).sort((a, z) => (z.creado || 0) - (a.creado || 0)) : Object.values(D.hist).sort((a, z) => a.id < z.id ? 1 : -1);
  const bn = id => (BANDS.find(b => b.id === id) || {}).name || '';
  const on = { diario: 'Diario', salir: 'Salir', deporte: 'Deporte' };
  $('#favGrid').innerHTML = list.length ? list.map(f => {
    const cap = favTab === 'looks' ? [bn(f.banda), on[f.ocasion]].filter(Boolean).join(', ') : nice(new Date(f.id + 'T12:00'));
    return `<button class="tile press" data-fav="${esc(f.id)}"><div class="stage mini">${stageHTML(f.look || {})}</div><span style="margin-top:8px">${esc(cap)}</span></button>`;
  }).join('') : `<div class="empty" style="grid-column:1/-1"><b>${favTab === 'looks' ? 'Sin favoritos todavía' : 'Sin historial todavía'}</b>${favTab === 'looks' ? 'Cuando un look te guste, toca el corazón en Hoy.' : 'Toca el check en Hoy cuando te pongas un look y lo apunto aquí.'}</div>`;
}
let view = 'hoy';
function renderAll() { const av = $('#avatarTxt'); if (av) av.textContent = (L.user || '·')[0].toUpperCase(); renderHoy(); if (view === 'armario') renderArmario(); if (view === 'favoritos') renderFavs(); if (view === 'amigos') renderAmigos(); if (openSheets.includes('s-item')) renderItem(true); if (openSheets.includes('s-friend')) renderProfile(); }
function route() {
  const v = (location.hash || '#hoy').slice(1); view = ['hoy', 'armario', 'favoritos', 'amigos'].includes(v) ? v : 'hoy';
  for (const s of $$('[data-view]')) s.hidden = s.id !== 'v-' + view;
  for (const a of $$('[data-tab]')) { if (a.dataset.tab === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  selSlot = null; renderAll(); window.scrollTo(0, 0);
  if (view === 'amigos') loadFriends();
}
addEventListener('hashchange', route);

/* ================= Hojas, avisos ================= */
let openSheets = [];
function openSheet(id) { const el = $('#' + id); el.classList.add('on'); $('#scrim').classList.add('on'); if (!openSheets.includes(id)) { openSheets.push(id); try { history.pushState({ sheet: id }, ''); } catch (e) { } } document.body.classList.add('noscroll'); }
addEventListener('popstate', () => {
  // Atrás con la cámara abierta: se cierra la cámara (las fotos hechas no se pierden) y la hoja de añadir sigue
  if (cam && !openSheets.includes('s-ask')) { closeCam(cam.shots.length > 0); try { history.pushState({ sheet: openSheets.at(-1) }, ''); } catch (e) { } return; }
  const top = openSheets.at(-1); if (top) closeSheet(top, true);
});
function closeSheet(id, fromBack) {
  id = id || openSheets.at(-1); if (!id || !openSheets.includes(id)) return;
  if (!fromBack && history.state && history.state.sheet === id) { history.back(); return; }
  $('#' + id).classList.remove('on'); openSheets = openSheets.filter(x => x !== id);
  if (!openSheets.length) { $('#scrim').classList.remove('on'); if ($('#auth').hidden) document.body.classList.remove('noscroll'); }
  if (id === 's-add') endAdd();
  if (id === 's-ask' && askRes) { const r = askRes; askRes = null; r(null); }
}
$('#scrim').onclick = () => closeSheet();
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) closeSheet(c.closest('.sheet').id); });
let askRes = null;
function ask(title, opts) {
  return new Promise(res => {
    if (askRes) askRes(null); askRes = res;
    $('#askBody').innerHTML = (title ? `<p>${esc(title)}</p>` : '') + opts.map((o, i) => `<button class="press${o.bad ? ' bad' : ''}" data-i="${i}">${esc(o.label)}</button>`).join('') + '<button class="press strong" data-i="-1">Cancelar</button>';
    $('#askBody').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const r = askRes; askRes = null; closeSheet('s-ask'); r && r(+b.dataset.i < 0 ? null : opts[+b.dataset.i].v); };
    openSheet('s-ask');
  });
}
let toastT;
function toast(t) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), 2600); }
function renderSync() {
  const el = $('#syncState'); if (!el) return;
  el.textContent = !navigator.onLine ? 'Sin conexión: se sube cuando vuelvas a tener internet' : (L.dirty || L.upQ.length) ? 'Subiendo a la nube…' : L.savedAt ? 'Todo guardado en la nube' : 'Guardado en la nube';
}

/* ================= Eventos de Hoy ================= */
function setManual(t) { L.manual = Math.max(-15, Math.min(45, t)); saveLocal(); ensureLook(); renderHoy(); }
$('#tMinus').onclick = () => setManual(plan().show - 1);
$('#tPlus').onclick = () => setManual(plan().show + 1);
$('#occ').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.v === L.occ) return; L.occ = b.dataset.v; L.locked = {}; generate(); renderHoy(); };
$('#noJacket').onchange = e => { L.noJacketDay = e.target.checked ? dayKey() : ''; for (const s in L.locked) { const it = byId(L.locked[s]); if (it && (it.hueco === 'abrigo' || JACKET.has(it.tk))) delete L.locked[s]; } saveLocal(); generate(); renderHoy(); toast(e.target.checked ? 'Hoy sin chaqueta' : 'Vuelve la chaqueta si hace falta'); };
$('#under').onclick = e => { const b = e.target.closest('[data-item]'); if (b) openItem(b.dataset.item); };
$('#btnOtro').onclick = () => { generate(); renderHoy(); };
$('#v-hoy').addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (!a) return;
  if (a.dataset.act === 'loc') useMyLocation();
  if (a.dataset.act === 'wx') { a.classList.add('spinning'); refreshWeather(true).finally(() => a.classList.remove('spinning')); }
  if (a.dataset.act === 'auto') { L.manual = null; saveLocal(); ensureLook(); renderHoy(); }
});
// Selector de horas: arrastra un extremo para moverlo, o arrastra en otro sitio para marcar un tramo nuevo
let drag = null;
const colAt = x => { const t = $('.track'), hs = barHours(); if (!t || !hs.length) return 8; const r = t.getBoundingClientRect(); const i = Math.max(0, Math.min(hs.length - 1, Math.floor((x - r.left) / r.width * hs.length))); return hs[i].h; };
const dragRange = (h) => { const c = range(); if (drag.mode === 'a') return { a: Math.min(h, c.b), b: c.b }; if (drag.mode === 'b') return { a: c.a, b: Math.max(h, c.a) }; return { a: Math.min(drag.h0, h), b: Math.max(drag.h0, h) }; };
$('#wx').addEventListener('pointerdown', e => {
  const rg = e.target.closest('.range'); if (!rg || !L.wx) return; e.preventDefault();
  try { rg.setPointerCapture(e.pointerId); } catch (x) { }
  const h = colAt(e.clientX), c = range(), nowH = L.wx.nowH >= 0 ? L.wx.nowH : -1, a = Math.max(c.a, nowH);
  drag = { x0: e.clientX, h0: h, moved: false, mode: Math.abs(h - a) <= 1 ? 'a' : Math.abs(h - c.b) <= 1 ? 'b' : 'new', el: rg };
});
$('#wx').addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag.x0) > 6) { drag.moved = true; drag.el.classList.add('dragging'); } if (drag.moved) paintBar(dragRange(colAt(e.clientX))); });
$('#wx').addEventListener('pointerup', e => {
  if (!drag) return; const h = colAt(e.clientX), cur = range(); let r;
  if (drag.moved) r = dragRange(h);
  else { r = { ...cur }; if (h < cur.a) r.a = h; else if (h > cur.b) r.b = h; else if (h - cur.a < cur.b - h) r.a = h; else r.b = h; }
  drag.el.classList.remove('dragging'); drag = null; setRange(r);
});
$('#wx').addEventListener('pointercancel', () => { if (drag) drag.el.classList.remove('dragging'); drag = null; paintBar(range()); });
$('#stage').addEventListener('click', e => {
  const a = e.target.closest('[data-pop]');
  if (a) {
    const s = selSlot;
    if (a.dataset.pop === 'swap') { swapSlot(s); selSlot = s; }
    if (a.dataset.pop === 'lock') { if (L.locked[s] === L.look[s]) { delete L.locked[s]; toast('Prenda suelta'); } else { L.locked[s] = L.look[s]; toast('Fijada: se queda aunque pidas otro look'); } saveLocal(); selSlot = null; }
    if (a.dataset.pop === 'see') { openItem(L.look[s]); selSlot = null; }
    renderHoy(); return;
  }
  const p = e.target.closest('[data-slot]');
  selSlot = p && selSlot !== p.dataset.slot ? p.dataset.slot : null; renderHoy();
});
$('#stage').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.slot) { e.preventDefault(); e.target.click(); } });
$('#btnFav').onclick = () => {
  const k = keyOf(L.look); if (!k) return;
  if (D.favs[k]) { delete D.favs[k]; D.del['favs:' + k] = Date.now(); toast('Quitado de favoritos'); }
  else { D.favs[k] = { id: k, look: { ...L.look }, banda: plan().base.id, ocasion: L.occ, creado: Date.now(), u: Date.now() }; delete D.del['favs:' + k]; toast('Guardado en favoritos'); }
  touch(); renderHoy();
};
$('#btnWear').onclick = () => {
  if (!keyOf(L.look)) return; const d = dayKey();
  const P = plan(); const sk = socksFor(L.look, P); D.hist[d] = { id: d, look: { ...L.look }, banda: P.base.id, ocasion: L.occ, temp: P.show, under: P.under, socks: sk ? sk.t : '', u: Date.now() };
  const ks = Object.keys(D.hist).sort(); while (ks.length > 120) delete D.hist[ks.shift()];
  L.sharePend = { day: d, look: shareSnap(L.look, P) };
  touch(); toast(L.fr && L.fr.friends && L.fr.friends.length ? 'Apuntado. Tus amigos ya lo ven' : 'Apuntado: hoy llevas este look'); renderHoy();
};
$('#btnAjustes').onclick = () => { renderSettings(); openSheet('s-set'); };

/* ================= Armario y favoritos ================= */
$('#filters').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { filter = b.dataset.f; renderArmario(); } };
$('#grid').onclick = e => { const f = e.target.closest('[data-f]'); if (f) { filter = f.dataset.f; renderArmario(); window.scrollTo({ top: 0 }); return; } const b = e.target.closest('[data-item]'); if (b) openItem(b.dataset.item); };
$('#favSeg').onclick = e => { const b = e.target.closest('button'); if (b) { favTab = b.dataset.v; renderFavs(); } };
$('#favGrid').onclick = async e => {
  const b = e.target.closest('[data-fav]'); if (!b) return;
  const src = favTab === 'looks' ? D.favs : D.hist; const f = src[b.dataset.fav]; if (!f) return;
  const opts = [{ label: 'Ponerlo en Hoy', v: 'use' }];
  if (favTab === 'looks') opts.push({ label: 'Quitar de favoritos', v: 'del', bad: true });
  const r = await ask(null, opts);
  if (r === 'use') { L.look = { ...f.look }; L.locked = {}; cyc = {}; saveLocal(); location.hash = 'hoy'; }
  if (r === 'del') { delete D.favs[f.id]; D.del['favs:' + f.id] = Date.now(); touch(); renderFavs(); }
};
document.addEventListener('click', e => { if (e.target.closest('[data-add]')) startAdd(); });
$('#tabAdd').onclick = () => startAdd();

/* ================= Nombre y color de la prenda ================= */
const VAR = new Set(['negro', 'blanco', 'crudo', 'rojo', 'amarillo', 'morado', 'claro', 'oscuro', 'medio']);
const INV = new Set(['beige', 'caqui', 'oliva', 'marino', 'camel', 'arena', 'burdeos', 'rosa', 'naranja', 'chocolate', 'wheat']);
function inflect(c, g) {
  if (!c) return ''; if (c.includes(' ')) return c;
  let w = c; const fem = g[0] === 'f', pl = g.length > 1;
  if (VAR.has(w) && fem) w = w.slice(0, -1) + 'a';
  if (pl && !INV.has(c)) w = /[aeiou]$/.test(w) ? w + 's' : (w === 'marrón' ? 'marrones' : w + 'es');
  return w;
}
function autoName(f) {
  const t = TYPES[f.tk]; if (!t) return '';
  const dw = t.denim ? denimWord(+f.claridad, f.sat || .3) : '';
  const adj = t.denim ? (dw === 'medio' ? '' : inflect(dw, t.g)) : inflect(f.color, t.g);
  return (t.label + ' ' + (adj || '')).trim();
}
function famFor(f) { const t = TYPES[f.tk]; if (t && t.denim && f.color !== 'negro') return 'vaquero'; const c = COLORS.find(x => x.n === f.color); return c ? c.f : (f.familia || 'neutro'); }

/* ================= Formulario de prenda ================= */
function typeOptions(v) {
  return Object.entries(TYPE_LIST).map(([h, l]) => `<optgroup label="${SLOTS[h]}">${l.map(([k, n]) => `<option value="${k}"${v === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('');
}
const opt = (m, v) => Object.entries(m).map(([k, n]) => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${esc(n)}</option>`).join('');
// Fila con valor a la derecha; el selector nativo va invisible encima y se abre al tocar la fila
const pickRow = (id, label, key, options, shown) => `<label class="row pick" for="${id}"><span class="lab">${label}</span><span class="val">${esc(shown)}</span>${CHEV}<select id="${id}" data-k="${key}">${options}</select></label>`;
const swatches = (v, id) => `<div class="swatches" id="${id}" role="radiogroup" aria-label="Color">${COLORS.map(c => `<button type="button" class="swt" data-color="${esc(c.n)}" style="--c:${c.hex}" role="radio" aria-checked="${v === c.n}" aria-pressed="${v === c.n}" aria-label="${esc(cap(c.n))}"></button>`).join('')}</div><p class="swname">Color: <b>${esc(cap(v) || 'elige uno')}</b></p>`;
function detailFields(o) {
  const parOpts = `<option value="0"${!o.par ? ' selected' : ''}>Un zapato</option><option value="1"${o.par ? ' selected' : ''}>El par</option>`;
  return `<div class="group">
  ${pickRow('f-abriga', 'Abriga', 'abriga', opt(WARM, o.abriga), WARM[o.abriga] || 'Algo')}
  ${pickRow('f-estampado', 'Dibujo', 'estampado', opt({ liso: 'Liso', estampado: 'Estampado' }, o.estampado), o.estampado === 'estampado' ? 'Estampado' : 'Liso')}
  <div class="row"><label for="f-corte">Corte</label><input id="f-corte" data-k="corte" value="${esc(o.corte)}" placeholder="Ancho, recto…"></div>
  ${o.hueco === 'abajo' ? pickRow('f-cae', 'Cómo cae', 'cae', opt(CAE, caeOf(o)), CAE[caeOf(o)]) : ''}
  ${o.hueco === 'calzado' ? pickRow('f-par', 'En la foto sale', 'par', parOpts, o.par ? 'El par' : 'Un zapato') : ''}
  </div>`;
}
function readField(el) { const k = el.dataset.k; let v = el.value; if (k === 'abriga') v = +v; if (k === 'par') v = v === '1'; return [k, v]; }
// Al elegir en un selector, la fila enseña lo elegido
document.addEventListener('change', e => { const sel = e.target.closest('.pick select'); if (!sel) return; const v = sel.closest('.pick').querySelector('.val'); if (v) v.textContent = sel.options[sel.selectedIndex]?.text || ''; });
const lightOf = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return +((.299 * r + .587 * g + .114 * b) / 255).toFixed(2); };

/* ================= Ficha de prenda ================= */
let itemId = null;
function openItem(id) { itemId = id; renderItem(); openSheet('s-item'); $('#s-item').scrollTop = 0; }
function pairsFor(it) {
  const ctx = { occ: 'diario', likes: likeCount() };
  if (it.hueco === 'interior') return [];
  const m = setMate(it);
  return items().filter(o => o.hueco !== it.hueco && o.hueco !== 'interior' && o.estado !== 'lavando').map(o => [o, (m && o.id === m.id ? 99 : 0) + score({ [it.hueco]: it.id, [o.hueco]: o.id }, ctx) + (o.tipo === it.tipo ? 1 : 0)]).sort((a, z) => z[1] - a[1]).slice(0, 8).map(x => x[0]);
}
function setOptions(it) {
  const other = it.hueco === 'abajo' ? SET_TOP : ['abajo'], cur = setMate(it);
  const list = items().filter(o => o.id !== it.id && other.includes(o.hueco)).sort((a, z) => other.indexOf(a.hueco) - other.indexOf(z.hueco) || (a.nombre || '').localeCompare(z.nombre || ''));
  return `<option value=""${!cur ? ' selected' : ''}>No es de un conjunto</option>` + list.map(o => `<option value="${o.id}"${cur && cur.id === o.id ? ' selected' : ''}>${esc(o.nombre || (TYPES[o.tk] || {}).label || 'Prenda')}</option>`).join('');
}
function linkSet(it, otherId) {
  const now = Date.now(), o = otherId ? byId(otherId) : null;
  const unlink = x => { if (!x || !x.conj) return; const m = setMate(x); x.conj = null; x.u = now; if (m) { m.conj = null; m.u = now; } };
  unlink(it); unlink(o);
  if (o) { const c = 'c' + now.toString(36) + Math.random().toString(36).slice(2, 6); it.conj = c; o.conj = c; o.u = now; }
  it.u = now; touch(); ensureLook();
  toast(o ? `Conjunto con ${o.nombre || 'esa prenda'}` : 'Ya no va en conjunto');
}
function renderItem(soft) {
  const it = byId(itemId); if (!it) { closeSheet('s-item'); return; }
  if (soft && document.activeElement && document.activeElement.closest('#itemBody')) return;
  $('#itemTitle').textContent = it.nombre || 'Prenda';
  const pairs = pairsFor(it);
  $('#itemBody').innerHTML = `<div class="hero${jobFor(it.id) ? ' fixing' : ''}" id="itemHero">${picOf(it)}<span class="fixnote"><span class="spin"></span>Afinando la foto</span></div>
  <div class="seg" id="estSeg" style="margin-top:16px"><button data-v="ok" aria-pressed="${it.estado !== 'lavando'}">Disponible</button><button data-v="lavando" aria-pressed="${it.estado === 'lavando'}">Lavando</button></div>
  <button class="cta bigbtn press" id="btnTry">Montar un look con esta</button>
  <div class="gt">Qué es</div>
  <div class="group">
    <div class="row"><label for="f-nombre">Nombre</label><input id="f-nombre" data-k="nombre" value="${esc(it.nombre)}"></div>
    ${pickRow('f-tk', 'Prenda', 'tk', typeOptions(it.tk), TYPES[it.tk] ? TYPES[it.tk].label : 'Elige')}
    ${it.hueco === 'interior' ? '' : pickRow('f-tipo', 'Para', 'tipo', opt(TIPOS, it.tipo), TIPOS[it.tipo] || 'Diario')}
    ${canSet(it) ? pickRow('f-conj', 'Conjunto con', 'conj', setOptions(it), (setMate(it) || {}).nombre || 'Nada') : ''}
  </div>
  <div class="gt">Color</div>${swatches(it.color, 'itemSw')}
  <details class="more"><summary>Más detalles${CHEV}</summary>${detailFields(it)}${it.foto ? `<div class="gt">Si el recorte no ha quedado bien</div><div class="seg" id="recutSeg"><button data-v="ai">Recorte IA</button><button data-v="basic">Básico</button><button data-v="plain">Sin recortar</button></div>` : ''}</details>
  ${pairs.length ? `<div class="gt">Combina bien con</div><div class="shelf">${pairs.map(tileHTML).join('')}</div>` : ''}
  <button class="soft bigbtn danger press" id="btnDel">Borrar prenda</button>`;
}
let editT;
$('#itemBody').addEventListener('input', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  const it = byId(itemId); if (!it) return;
  if (el.dataset.k === 'conj') { linkSet(it, el.value); renderItem(); return; }
  const [k, v] = readField(el); it[k] = v;
  if (k === 'tk') { it.hueco = TYPES[v].hueco; it.familia = famFor(it); }
  it.u = Date.now(); clearTimeout(editT); editT = setTimeout(() => { touch(); if (k === 'tk') renderItem(); if (k === 'nombre') $('#itemTitle').textContent = it.nombre || 'Prenda'; }, k === 'nombre' || k === 'corte' ? 500 : 50);
});
function setItemColor(it, n) {
  it.color = n; it.ac = false; const c = COLORS.find(x => x.n === n); if (c) { it.hex = c.hex; if (!img(it.foto)) it.claridad = lightOf(c.hex); }
  it.familia = famFor(it); it.u = Date.now(); touch();
  for (const b of $$('#itemSw .swt')) { const on = b.dataset.color === n; b.setAttribute('aria-pressed', on); b.setAttribute('aria-checked', on); }
  const nm = $('#itemSw + .swname b'); if (nm) nm.textContent = cap(n);
  if (!img(it.foto) && FLAT[it.tk]) { const h = $('#itemBody .hero'); if (h) h.innerHTML = picOf(it); }
}
$('#itemBody').addEventListener('click', async e => {
  const it = byId(itemId); if (!it) return;
  const sw = e.target.closest('#itemSw .swt'); if (sw) { setItemColor(it, sw.dataset.color); return; }
  const rc = e.target.closest('#recutSeg button'); if (rc) { recut(it, rc.dataset.v); return; }
  const sb = e.target.closest('#estSeg button');
  if (sb) { it.estado = sb.dataset.v; it.u = Date.now(); touch(); for (const x of $$('#estSeg button')) x.setAttribute('aria-pressed', x === sb); toast(sb.dataset.v === 'lavando' ? 'No sale en los looks hasta que vuelva' : 'Disponible otra vez'); ensureLook(); return; }
  if (e.target.closest('#btnTry')) { L.locked = { [it.hueco]: it.id }; closeSheet('s-item'); location.hash = 'hoy'; generate(); renderHoy(); return; }
  const t = e.target.closest('[data-item]'); if (t) { itemId = t.dataset.item; renderItem(); $('#s-item').scrollTop = 0; return; }
  if (e.target.closest('#btnDel')) {
    const r = await ask('Se borra la prenda y su foto, también de la nube. No se puede deshacer.', [{ label: 'Borrar prenda', v: 1, bad: true }]);
    if (!r) return;
    { const m = setMate(it); if (m) { m.conj = null; m.u = Date.now(); } }
    idb.del('src:' + it.id).catch(() => { }); L.jobs = L.jobs.filter(j => j.id !== it.id);
    delete D.items[it.id]; D.del['items:' + it.id] = Date.now();
    if (it.foto) { L.upQ = L.upQ.filter(x => x !== it.foto); L.delQ.push(it.foto); idb.del(it.foto).catch(() => { }); }
    for (const s in L.locked) if (L.locked[s] === it.id) delete L.locked[s];
    touch(); closeSheet('s-item'); ensureLook(); renderAll(); toast('Prenda borrada');
  }
});

/* ================= Añadir prendas ================= */
let queue = [], qi = 0, cur = null, aiOk = true;
function startAdd() { queue = []; qi = 0; cur = null; renderAdd(); openSheet('s-add'); }
function endAdd() { queue = []; cur = null; }
function guessHueco(cv) { const ar = cv.height / cv.width; return ar > 1.45 ? 'abajo' : ar < 0.78 ? 'calzado' : 'arriba'; }
function renderAdd() {
  $('#addCount').textContent = queue.length > 1 ? `${qi + 1} de ${queue.length}` : '';
  $('#addTitle').textContent = 'Nueva prenda';
  if (!cur) {
    $('#addBody').innerHTML = `<button class="drop press" id="btnCam"><svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="34" height="26" rx="5"/><circle cx="22" cy="23" r="7"/><path d="M15 10l2.5-4h9L29 10"/></svg><b>Hacer fotos</b><span class="foot">La cámara te avisa cuando el móvil está recto y dispara sola</span></button>
    <label class="soft bigbtn press galbtn" for="files">Elegir de la galería<input id="files" type="file" accept="image/*" multiple></label>
    <ul class="tips"><li>Una prenda por foto, entera y estirada en el suelo o la cama.</li><li>Móvil recto encima, paralelo al suelo: así todas salen desde el mismo sitio.</li><li>Con luz de día y sin flash: el color sale fiel.</li><li>Zapatillas: una sola de lado y la app pinta el par.</li></ul>
    <button class="soft bigbtn press" id="btnNoPhoto">Añadir ropa de debajo sin foto</button>
    <p class="foot" style="margin:8px 16px 0">Tirantes, térmica o mallas térmicas: no salen en el look, pero la app las usa para abrigarte sin chaqueta.</p>`;
    $('#files').onchange = e => { queue = [...e.target.files]; qi = 0; if (queue.length) loadCur(); };
    $('#btnCam').onclick = openCam;
    $('#btnNoPhoto').onclick = () => { cur = { nophoto: true, f: { tk: '', hueco: 'interior', nombre: '', tipo: 'calle', abriga: 2, familia: 'neutro', color: 'negro', hex: '#1b1b1c', claridad: .1, estampado: 'liso', corte: '', par: false }, touched: new Set(['color']), nameEdited: false, hueco: 'interior' }; renderAdd(); };
    return;
  }
  if (cur.nophoto) {
    const f = cur.f;
    $('#addTitle').textContent = 'Ropa de debajo';
    $('#addBody').innerHTML = `<div class="gt">Qué es</div>
    <div class="chips" id="typeChips">${TYPE_LIST.interior.map(([k, n]) => `<button class="chip press" data-tk="${k}" aria-pressed="${f.tk === k}">${esc(n)}</button>`).join('')}</div>
    <div class="gt">Color</div>${swatches(f.color, 'addSw')}
    <div class="gt">Nombre</div>
    <div class="group"><div class="row"><label for="a-nombre">Nombre</label><input id="a-nombre" value="${esc(f.nombre)}" placeholder="Elige qué es"></div></div>
    <div class="hero" id="npHero" style="margin-top:22px;max-height:220px">${f.tk ? flatSVG(f.tk, f.hex) : NOIMG}</div>
    <button class="cta bigbtn press" id="btnSave"${f.tk ? '' : ' disabled'}>Guardar</button>`;
    return;
  }
  const c = cur, f = c.f;
  $('#addBody').innerHTML = `<div class="hero" id="addHero"><span class="status" id="addStatus"></span></div>
  <p class="foot heronote">Guárdala ya: el fondo, el enderezado y el color se terminan de afinar solos después.</p>
  <div class="gt">Qué es</div>
  <div class="pills tight" id="huecoPills">${Object.keys(SLOTS).map(h => `<button class="pill press" data-h="${h}" aria-pressed="${c.hueco === h}">${SLOTS[h]}</button>`).join('')}</div>
  <div class="chips" id="typeChips">${TYPE_LIST[c.hueco].map(([k, n]) => `<button class="chip press" data-tk="${k}" aria-pressed="${f.tk === k}">${esc(n)}</button>`).join('')}</div>
  <div class="gt">Para</div>
  <div class="seg" id="tipoSeg">${Object.entries(TIPOS).map(([k, n]) => `<button data-v="${k}" aria-pressed="${f.tipo === k}">${n}</button>`).join('')}</div>
  <div class="gt">Color</div>${swatches(f.color, 'addSw')}
  <div class="gt">Nombre</div>
  <div class="group"><div class="row"><label for="a-nombre">Nombre</label><input id="a-nombre" value="${esc(f.nombre)}" placeholder="Elige qué es"></div></div>
  <details class="more"><summary>Más detalles${CHEV}</summary><div id="addDetails">${detailFields(f)}</div></details>
  <button class="cta bigbtn press" id="btnSave"${f.tk && c.res ? '' : ' disabled'}>Guardar prenda</button>
  <button class="soft bigbtn press" id="btnSkip" style="margin-top:10px">${queue.length > qi + 1 ? 'Saltar esta' : 'Descartar'}</button>`;
  showCut(); setStatus();
}
function setStatus() { const el = $('#addStatus'); if (!el || !cur) return; el.hidden = !cur.status; el.innerHTML = cur.status ? (cur.busy ? '<span class="spin"></span>' : '') + esc(cur.status) : ''; }
function showCut() { const h = $('#addHero'); if (!h || !cur) return; h.querySelector('canvas')?.remove(); if (cur.res) h.prepend(cur.res.canvas); }
function applyColor(c) {
  const col = c.res && colorOf(c.res.canvas); if (!col) return;
  c.f.hex = col.hex; c.f.sat = col.sat;
  if (!c.touched.has('claridad')) c.f.claridad = col.light;
  if (!c.touched.has('color')) c.f.color = col.name;
  c.f.familia = famFor(c.f);
  if (!c.nameEdited) c.f.nombre = autoName(c.f);
}
function refreshAddForm() {
  const c = cur; if (!c) return;
  const n = $('#a-nombre'); if (n && !c.nameEdited) n.value = c.f.nombre;
  for (const b of $$('#addSw .swt')) { const on = b.dataset.color === c.f.color; b.setAttribute('aria-pressed', on); b.setAttribute('aria-checked', on); }
  const nm = $('#addSw + .swname b'); if (nm) nm.textContent = cap(c.f.color) || 'elige uno';
  const d = $('#addDetails'); if (d) d.innerHTML = detailFields(c.f);
  if (c.nophoto) { const cc = COLORS.find(x => x.n === c.f.color); if (cc) c.f.claridad = lightOf(cc.hex); const np = $('#npHero'); if (np) np.innerHTML = c.f.tk ? flatSVG(c.f.tk, c.f.hex) : NOIMG; }
  const b = $('#btnSave'); if (b && !c.saving) b.disabled = !(c.f.tk && (c.res || c.nophoto));
}
// Al añadir solo se hace lo rápido (recorte básico pequeño y color) para poder guardar al momento.
// El recorte con IA y el enderezado buenos se hacen después, en segundo plano (runJobs)
async function loadCur() {
  const c = cur = { f: { tk: '', hueco: '', nombre: '', tipo: 'calle', abriga: 2, familia: 'neutro', color: '', hex: '', claridad: .5, estampado: 'liso', corte: '', par: false }, touched: new Set(), nameEdited: false, res: null, src: null, hueco: 'arriba', status: 'Cargando foto', busy: true };
  renderAdd(); $('#s-add').scrollTop = 0;
  try { c.src = fixLight(await fileToCanvas(queue[qi], 1280)).canvas; } catch (e) { c.status = 'No puedo abrir esta foto'; c.busy = false; setStatus(); return; }
  if (cur !== c) return;
  await new Promise(r => setTimeout(r, 0));
  c.res = basicCut(shrink(c.src, 520), 30) || plain(c.src);
  c.hueco = guessHueco(c.res.opaque ? c.src : c.res.canvas);
  c.busy = false; c.status = '';
  if (c.res && c.f.hueco === 'calzado') c.f.par = c.res.pair;
  applyColor(c); renderAdd(); refreshAddForm();
}
$('#addBody').addEventListener('click', async e => {
  const c = cur; if (!c) return;
  const hp = e.target.closest('[data-h]');
  if (hp) { c.hueco = hp.dataset.h; for (const x of $$('#huecoPills .pill')) x.setAttribute('aria-pressed', x === hp); $('#typeChips').innerHTML = TYPE_LIST[c.hueco].map(([k, n]) => `<button class="chip press" data-tk="${k}" aria-pressed="${c.f.tk === k}">${esc(n)}</button>`).join(''); return; }
  const tk = e.target.closest('[data-tk]');
  if (tk) {
    const t = TYPES[tk.dataset.tk]; const f = c.f;
    f.tk = t.k; f.hueco = t.hueco;
    if (!c.touched.has('abriga')) f.abriga = t.w;
    if (!c.touched.has('tipo')) f.tipo = t.t;
    if (!c.touched.has('cae')) f.cae = caeOf({ tk: t.k });
    if (t.hueco === 'calzado' && c.res && !c.touched.has('par')) f.par = c.res.pair;
    f.familia = famFor(f); if (!c.nameEdited) f.nombre = autoName(f);
    for (const x of $$('#typeChips .chip')) x.setAttribute('aria-pressed', x === tk);
    for (const x of $$('#tipoSeg button')) x.setAttribute('aria-pressed', x.dataset.v === f.tipo);
    refreshAddForm(); return;
  }
  const sw = e.target.closest('#addSw .swt');
  if (sw) { c.f.color = sw.dataset.color; c.touched.add('color'); const cc = COLORS.find(x => x.n === c.f.color); if (cc) c.f.hex = cc.hex; c.f.familia = famFor(c.f); if (!c.nameEdited) c.f.nombre = autoName(c.f); refreshAddForm(); return; }
  const tp = e.target.closest('#tipoSeg button');
  if (tp) { c.f.tipo = tp.dataset.v; c.touched.add('tipo'); for (const x of $$('#tipoSeg button')) x.setAttribute('aria-pressed', x === tp); return; }
  if (e.target.closest('#btnSkip')) { nextInQueue(); return; }
  if (e.target.closest('#btnSave')) await saveCur();
});
$('#addBody').addEventListener('input', e => {
  const c = cur; if (!c) return;
  if (e.target.id === 'a-nombre') { c.f.nombre = e.target.value; c.nameEdited = true; return; }
  const el = e.target.closest('[data-k]');
  if (el) { const [k, v] = readField(el); c.f[k] = v; c.touched.add(k); }
});
async function saveCur() {
  const c = cur; if (!c || (!c.res && !c.nophoto) || !c.f.tk || c.saving) return;
  c.saving = true; const b = $('#btnSave'); b.disabled = true; b.innerHTML = '<span class="spin inv"></span> Guardando';
  try {
    const id = newId(), f = c.f;
    if (!c.nophoto) {
      const blob = await encode(c.res.canvas, c.res.opaque);
      await idb.put(id, blob);
      urls.set(id, URL.createObjectURL(blob));
    }
    D.items[id] = { id, nombre: f.nombre || autoName(f) || 'Prenda', tk: f.tk, hueco: f.hueco, tipo: f.tipo, abriga: +f.abriga || 2, familia: f.familia, color: f.color, hex: f.hex, ac: !c.touched.has('color'), claridad: +f.claridad || .5, estampado: f.estampado, corte: f.corte || '', par: !!f.par, cae: f.hueco === 'abajo' ? (f.cae || caeOf(f)) : undefined, foto: c.nophoto ? null : id, estado: 'ok', creado: Date.now(), u: Date.now() };
    if (!c.nophoto) {
      L.upQ.push(id);
      try {
        await idb.put('src:' + id, await canvasToBlob(c.src, 'image/jpeg', 0.9));
        L.av[id] = ANALYSIS;
        L.jobs.push({ id, mode: 'ai', color0: f.color, name0: D.items[id].nombre, ac: !c.touched.has('color'), an: !c.nameEdited, par: c.touched.has('par') });
      } catch (e) { }
    }
    touch();
    ensureLook(); toast('Guardada en tu armario'); renderAll(); nextInQueue(); setTimeout(runJobs, 400);
  } catch (e) { toast('No he podido guardarla; prueba otra vez'); c.saving = false; b.disabled = false; b.textContent = 'Guardar prenda'; }
}
function nextInQueue() { if (cur && cur.nophoto) { closeSheet('s-add'); return; } if (qi + 1 < queue.length) { qi++; loadCur(); } else closeSheet('s-add'); }

/* ================= Cámara guiada ================= */
// Móvil paralelo al suelo = todas las prendas vistas desde el mismo sitio. Sin flash = color fiel
let cam = null;
async function openCam() {
  // En iPhone el nivel necesita permiso (se pide al tocar). Si no llega la inclinación, la cámara funciona igual a mano
  try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission(); } catch (e) { }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false }); }
  catch (e) { toast('No puedo abrir la cámara: elige las fotos de la galería'); return; }
  cam = { stream, shots: [], tilt: null, steady: 0, armed: true, seen: false, taking: false };
  const v = $('#camV'); v.srcObject = stream; v.play().catch(() => { });
  $('#cam').hidden = false; document.documentElement.classList.add('camon');
  addEventListener('deviceorientation', onTilt);
  paintCam();
}
function closeCam(use) {
  if (!cam) return;
  const shots = cam.shots;
  for (const t of cam.stream.getTracks()) t.stop();
  removeEventListener('deviceorientation', onTilt);
  $('#camV').srcObject = null; $('#cam').hidden = true; document.documentElement.classList.remove('camon'); cam = null;
  if (use && shots.length) { queue = shots; qi = 0; loadCur(); }
}
function onTilt(e) {
  if (!cam || e.beta == null || e.gamma == null) return;
  cam.seen = true; cam.b = e.beta; cam.g = e.gamma; cam.tilt = Math.hypot(e.beta, e.gamma);
  const now = performance.now(), level = cam.tilt < 3;
  if (level) { if (!cam.steady) cam.steady = now; } else cam.steady = 0;
  if (cam.tilt > 12) cam.armed = true; // has levantado el móvil para poner otra prenda
  if (L.camAuto !== false && cam.armed && level && now - cam.steady > 700 && !cam.taking) shoot();
  paintCam();
}
function paintCam() {
  if (!cam) return;
  const lv = $('#camLevel'), hint = $('#camHint'), lvl = cam.seen && cam.tilt < 3;
  lv.hidden = !cam.seen;
  if (cam.seen) { const k = 3.2, cl = v => Math.max(-34, Math.min(34, v)); $('#camBub').style.transform = `translate(${cl(-cam.g * k)}px,${cl(-cam.b * k)}px)`; lv.classList.toggle('ok', lvl); }
  hint.textContent = !cam.seen ? 'Pon el móvil recto encima de la prenda, sin flash'
    : !cam.armed && cam.shots.length ? 'Hecha. Pon la siguiente prenda'
    : lvl ? (L.camAuto !== false ? 'Recto. No te muevas' : 'Recto. Ya puedes hacer la foto')
    : 'Inclina el móvil hasta que el punto quede en el centro';
  $('#camN').textContent = cam.shots.length || '';
  $('#camThumb').classList.toggle('empty', !cam.shots.length);
  $('#camDone').disabled = !cam.shots.length;
  $('#camAuto').setAttribute('aria-pressed', L.camAuto !== false);
}
async function shoot() {
  const v = $('#camV'); if (!cam || cam.taking || !v.videoWidth) return;
  cam.taking = true;
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  const fl = $('#camFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  try {
    const b = await canvasToBlob(c, 'image/jpeg', 0.92);
    if (!cam) return;
    cam.shots.push(b); cam.armed = false;
    const im = $('#camThumb img'); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(b);
  } catch (e) { toast('No se ha podido hacer la foto'); }
  if (cam) { cam.taking = false; paintCam(); }
}
$('#camShot').onclick = () => shoot();
$('#camDone').onclick = () => closeCam(true);
$('#camAuto').onclick = () => { L.camAuto = L.camAuto === false; saveLocal(); paintCam(); };
$('#camClose').onclick = async () => {
  if (cam && cam.shots.length) { const n = cam.shots.length; const r = await ask(n === 1 ? '¿Descartar la foto que has hecho?' : `¿Descartar las ${n} fotos que has hecho?`, [{ label: 'Descartar', v: 1, bad: true }]); if (!r) return; }
  closeCam(false);
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && cam) { const v = $('#camV'); v.pause(); } else if (cam) $('#camV').play().catch(() => { }); });

/* ================= Arreglar fotos en segundo plano ================= */
// Quita el fondo con IA (o básico si no carga), endereza y afina el color. Una foto detrás de otra, sin bloquear
let jobBusy = false;
const jobFor = id => L.jobs.find(j => j.id === id);
async function runJobs() {
  if (jobBusy || !L.user) return; jobBusy = true; renderJobs();
  try {
    while (L.jobs.length) {
      const j = L.jobs[0], it = D.items[j.id];
      const blob = it ? await idb.get('src:' + j.id).catch(() => null) : null;
      let res = null;
      if (blob) {
        try {
          const src = await blobToCanvas(blob);
          if (j.mode === 'plain') res = plain(src);
          else {
            if (j.mode === 'ai' && aiOk) { try { res = await aiCut(src); } catch (e) { if (e.message === 'nolib') aiOk = false; } }
            if (!res) res = basicCut(src, 30) || plain(src);
          }
        } catch (e) { res = null; }
      }
      if (res && D.items[j.id]) await applyJob(D.items[j.id], j, res);
      L.jobs = L.jobs.filter(x => x !== j); saveLocal(); renderJobs();
      await new Promise(r => setTimeout(r, 80));
    }
  } finally { jobBusy = false; renderJobs(); }
  reviewOld();
}
/* Versión del análisis de prendas. Cada vez que el análisis mejora, se sube este número y la app
   repasa sola, en segundo plano, todas las prendas que se analizaron con una versión anterior.
   1: el de siempre · 2: enderezar, colores oscuros con tono, verde grisáceo
   El color solo se cambia si lo puso la app (nunca si lo elegiste tú en las muestras) */
const ANALYSIS = 2;
if (L.oldDone) { for (const id of L.oldDone) L.av[id] = 2; delete L.oldDone; }
let reviewing = false, reviewLeft = 0;
async function reviewOld() {
  if (reviewing || !L.user || L.jobs.length) return; reviewing = true;
  try {
    const todo = items().filter(i => (L.av[i.id] || 1) < ANALYSIS && !jobFor(i.id) && i.hueco !== 'interior');
    reviewLeft = todo.length; renderJobs();
    for (const it0 of todo) {
      if (L.jobs.length || !L.user) break;
      const it = D.items[it0.id]; if (!it) { reviewLeft--; continue; }
      let ok = true;
      // ¿El color lo puso la app? Las prendas nuevas lo apuntan (ac); en las de antes se deduce
      const cn = it.hex && colorNames(it.hex);
      const auto = cn && !cn.swatch && (it.ac === true || (it.ac === undefined && cn.old === it.color));
      if (auto && it.ac === undefined) it.ac = true;
      if (auto && cn.now !== it.color) {
        const was = autoName(it); it.color = cn.now; it.familia = famFor(it);
        if (it.nombre === was) it.nombre = autoName(it) || it.nombre;
        it.u = Date.now(); touch();
      }
      if (it.foto) {
        const b = await idb.get(it.foto).catch(() => null);
        if (!b) ok = false; // la foto aún no ha bajado de la nube: se repasa otro día
        else try {
          const cv = await blobToCanvas(b);
          if (hasAlpha(cv) && straightAngle(cv)) { const r = refine(cv); await applyJob(it, { ac: false, par: true }, { canvas: r.canvas, pair: r.pair, opaque: false }); }
        } catch (e) { }
      }
      if (ok) { L.av[it.id] = ANALYSIS; saveLocal(); }
      reviewLeft--; renderJobs();
      await new Promise(r => setTimeout(r, 40));
    }
  } finally { reviewing = false; reviewLeft = 0; renderJobs(); renderAll(); }
}
async function applyJob(it, j, res) {
  const blob = await encode(res.canvas, res.opaque), nid = newId(), old = it.foto;
  await idb.put(nid, blob); urls.set(nid, URL.createObjectURL(blob));
  it.foto = nid; it.u = Date.now();
  // El color se afina con el recorte bueno, salvo que lo hayas cambiado tú
  if (!res.opaque && j.ac && it.color === j.color0) {
    const col = colorOf(res.canvas);
    if (col) { it.hex = col.hex; it.claridad = col.light; it.color = col.name; it.ac = true; it.familia = famFor(it); if (j.an && it.nombre === j.name0) it.nombre = autoName(it) || it.nombre; }
  }
  if (it.hueco === 'calzado' && !j.par && !res.opaque) it.par = res.pair;
  if (old && old !== nid) {
    if (L.upQ.includes(old)) L.upQ = L.upQ.filter(x => x !== old); else L.delQ.push(old);
    idb.del(old).catch(() => { }); const u = urls.get(old); urls.delete(old); if (u) setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  L.upQ.push(nid); touch(); renderAll();
  // La ficha abierta no siempre se vuelve a pintar (si estás tocando algo en ella): la foto se cambia aquí
  const h = $('#itemHero'); if (h && itemId === it.id) { const n = h.querySelector('.fixnote'); h.innerHTML = picOf(it); if (n) h.append(n); }
}
function renderJobs() {
  const n = L.jobs.length, el = $('#jobsNote');
  if (el) { el.hidden = !n && !reviewLeft; el.innerHTML = n ? `<span class="spin"></span>${n === 1 ? 'Afinando 1 foto' : `Afinando ${n} fotos`}` : reviewLeft ? `<span class="spin"></span>Repasando tus prendas` : ''; }
  for (const t of $$('[data-item]')) t.classList.toggle('fixing', !!jobFor(t.dataset.item));
  const h = $('#itemHero'); if (h) h.classList.toggle('fixing', !!jobFor(itemId));
}
// Volver a recortar una prenda desde su ficha
async function recut(it, mode) {
  let b = await idb.get('src:' + it.id).catch(() => null);
  if (!b && it.foto) { // prendas de antes: si se guardaron sin recortar, su foto sirve de original
    const pb = await idb.get(it.foto).catch(() => null);
    if (pb && !hasAlpha(await blobToCanvas(pb))) { b = pb; await idb.put('src:' + it.id, pb).catch(() => { }); }
  }
  if (!b) { toast(mode === 'plain' ? 'Esta foto ya está recortada y la original no está en este móvil' : 'La foto original no está en este móvil'); return; }
  L.jobs = L.jobs.filter(j => j.id !== it.id);
  L.jobs.unshift({ id: it.id, mode, color0: it.color, name0: it.nombre, ac: false, an: false, par: true });
  saveLocal(); renderJobs(); runJobs(); toast(mode === 'plain' ? 'Pongo la foto sin recortar' : 'Recortando otra vez');
}

/* ================= Ajustes ================= */
function renderSettings() {
  $('#setUser').textContent = '@' + (L.user || '');
  for (const x of $$('#calSeg button')) x.setAttribute('aria-pressed', x.dataset.v === D.set.cal);
  $('#setLoc').textContent = L.loc ? (L.loc.city || 'Tu zona') : 'Sin elegir';
  $('#version').textContent = 'MCH Fits ' + VERSION;
  $('#privSw').checked = !!L.priv;
  renderSync();
}
$('#calSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; D.set = { ...D.set, cal: b.dataset.v, u: Date.now() }; touch(); renderSettings(); ensureLook(); renderHoy(); };
$('#btnMyLoc').onclick = async () => { await useMyLocation(); renderSettings(); };
let cityT;
$('#citySearch').addEventListener('input', e => {
  clearTimeout(cityT); const q = e.target.value.trim();
  if (q.length < 2) { $('#cityList').innerHTML = ''; return; }
  cityT = setTimeout(async () => {
    try {
      const j = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=es`)).json();
      const r = j.results || [];
      $('#cityList').innerHTML = r.length ? r.map((x, i) => `<button class="row press" data-city="${i}"><span>${esc(x.name)}</span><span class="foot">${esc([x.admin1, x.country].filter(Boolean).join(', '))}</span></button>`).join('') : '<div class="row foot">No la encuentro</div>';
      $('#cityList').onclick = ev => { const b = ev.target.closest('[data-city]'); if (!b) return; const x = r[+b.dataset.city]; L.loc = { lat: +x.latitude.toFixed(2), lon: +x.longitude.toFixed(2), city: x.name, auto: false }; saveLocal(); $('#citySearch').value = ''; $('#cityList').innerHTML = ''; renderSettings(); refreshWeather(true); toast('Tiempo de ' + x.name); };
    } catch (err) { $('#cityList').innerHTML = '<div class="row foot">Sin conexión</div>'; }
  }, 350);
});
$('#btnPin').onclick = () => pinSheet('Nuevo PIN', 'Elige 6 números que no sean fáciles de adivinar.', async p1 => {
  const r = await rpc('fits_pin', { p_key: L.key, p_pin: p1 });
  if (!r.ok) return 'Ese PIN es demasiado fácil';
  toast('PIN cambiado'); return null;
}, true);
$('#btnLogout').onclick = async () => {
  const r = await ask('Para volver a entrar necesitarás tu usuario y tu PIN. Tu armario se queda en la nube.', [{ label: 'Cerrar sesión', v: 1, bad: true }]);
  if (!r) return;
  try { await sync(); await rpc('fits_logout', { p_key: L.key }); } catch (e) { }
  await wipeLocal(); closeSheet('s-set'); showAuth('welcome');
};
$('#btnBye').onclick = async () => {
  const r = await ask('Se borra tu cuenta, tu armario y todas tus fotos, también de la nube. No se puede deshacer.', [{ label: 'Borrar mi cuenta', v: 1, bad: true }]);
  if (!r) return;
  pinSheet('Escribe tu PIN', 'Para confirmar que eres tú.', async p => {
    const x = await rpc('fits_bye', { p_key: L.key, p_pin: p });
    if (!x.ok) return 'PIN incorrecto';
    await wipeLocal(); closeSheet('s-set'); showAuth('welcome'); toast('Cuenta borrada'); return null;
  }, false);
};
async function wipeLocal() {
  for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear();
  await idb.clear().catch(() => { });
  D = empty(); const keep = { key: randKey() }; L = Object.assign({ key: null, user: null, rev: 0, dirty: false, upQ: [], delQ: [], loc: L.loc, wx: L.wx, wxAt: L.wxAt, day: dayKey(), sel: null, manual: null, occ: 'diario', look: {}, locked: {}, savedAt: 0 }, keep);
  saveLocal();
}
addEventListener('online', () => { renderSync(); sync(); fetchMissing(); loadFriends(true); });
addEventListener('offline', renderSync);

/* ================= PIN: teclado propio, como el de desbloqueo del iPhone ================= */
const DEL = '<svg viewBox="0 0 28 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M9 2h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9L1 11z"/><path d="M13 7.5l7 7M20 7.5l-7 7"/></svg>';
function padHTML(title, sub) {
  return `<div class="pinpad"><h2 class="pintitle">${esc(title)}</h2><p class="pinsub">${esc(sub || '')}</p><div class="dots" aria-hidden="true">${'<i></i>'.repeat(6)}</div><p class="pinerr" role="alert"></p>
  <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" class="key" data-n="${n}">${n}</button>`).join('')}<span></span><button type="button" class="key" data-n="0">0</button><button type="button" class="key ghost" data-n="del" aria-label="Borrar">${DEL}</button></div></div>`;
}
function wirePad(root, onDone) {
  let v = '';
  const pad = root.querySelector('.pinpad'), dots = root.querySelectorAll('.dots i'), err = root.querySelector('.pinerr');
  const paint = () => dots.forEach((d, i) => d.classList.toggle('on', i < v.length));
  const api = {
    reset(msg) { v = ''; paint(); err.textContent = msg || ''; pad.classList.remove('pinbusy'); },
    shake(msg) { const d = root.querySelector('.dots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); setTimeout(() => api.reset(msg), 380); },
    busy(on) { pad.classList.toggle('pinbusy', on); },
    title(t, sub) { root.querySelector('.pintitle').textContent = t; root.querySelector('.pinsub').textContent = sub || ''; }
  };
  const press = k => {
    if (pad.classList.contains('pinbusy')) return;
    if (k === 'del') { v = v.slice(0, -1); paint(); return; }
    if (v.length >= 6) return;
    v += k; err.textContent = ''; paint();
    if (v.length === 6) { const val = v; pad.classList.add('pinbusy'); setTimeout(() => { pad.classList.remove('pinbusy'); onDone(val, api); }, 140); }
  };
  root.querySelector('.keys').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) press(b.dataset.n); });
  const live = () => root.isConnected && !(root.closest('.sheet') && !root.closest('.sheet').classList.contains('on')) && !(root.closest('#auth') && $('#auth').hidden);
  const kd = e => { if (!root.isConnected) { removeEventListener('keydown', kd); return; } if (!live()) return; if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); };
  addEventListener('keydown', kd);
  return api;
}
function pinSheet(title, hint, done, twice) {
  const body = $('#pinBody'); body.innerHTML = `<div class="padwrap">${padHTML(title, hint)}</div>`;
  let first = null;
  wirePad(body.firstElementChild, async (v, pad) => {
    if (twice && first == null) { first = v; pad.title('Repite el PIN', 'Para asegurarnos de que lo recuerdas.'); pad.reset(); return; }
    if (twice && v !== first) { first = null; pad.title(title, hint); pad.shake('No coinciden. Empieza otra vez.'); return; }
    pad.busy(true);
    try { const e = await done(v); if (e) { first = null; pad.title(title, hint); pad.shake(e); } else closeSheet('s-pin'); }
    catch (err) { pad.reset('Sin conexión. Prueba otra vez.'); }
  });
  openSheet('s-pin');
}

/* ================= Instalar: en el navegador solo se instala, la app vive en el icono ================= */
const UA = navigator.userAgent;
const isAndroid = /Android/i.test(UA);
const isMobile = /iPhone|iPad|iPod|Android|Mobi/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inApp = /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Snapchat|LinkedInApp|GSA\//i.test(UA);
const safariVer = +((UA.match(/Version\/(\d+)/) || [])[1] || 0);
const APP_URL = location.origin + location.pathname.replace(/index\.html$/, '');
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!$('#auth').hidden && $('#auth').dataset.step === 'install') renderInstall($('#auth')); });
addEventListener('appinstalled', () => { installEvt = null; if (!$('#auth').hidden && $('#auth').dataset.step === 'install') renderInstall($('#auth'), true); });
const IC = {
  dots: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="7" cy="14" r="2.2" fill="currentColor"/><circle cx="14" cy="14" r="2.2" fill="currentColor"/><circle cx="21" cy="14" r="2.2" fill="currentColor"/></svg>',
  share: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 17V4M9.5 8.5 14 4l4.5 4.5M9 12H7.5v12h13V12H19"/></svg>',
  add: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="5" y="5" width="18" height="18" rx="5"/><path d="M14 10v8M10 14h8"/></svg>',
  toggle: '<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="8" width="22" height="12" rx="6" fill="currentColor"/><circle cx="19" cy="14" r="4.5" fill="var(--paper)"/></svg>',
  menu: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="7" r="2.2" fill="currentColor"/><circle cx="14" cy="14" r="2.2" fill="currentColor"/><circle cx="14" cy="21" r="2.2" fill="currentColor"/></svg>',
  safari: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="14" cy="14" r="10"/><path d="m17.5 10.5-2.3 4.7-4.7 2.3 2.3-4.7z" fill="currentColor" stroke-linejoin="round"/></svg>'
};
function stepsHTML(list) { return `<ol class="isteps">${list.map(([ic, t, sub], i) => `<li style="--i:${i}"><span class="iic">${ic}</span><div><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</div></li>`).join('')}</ol>`; }
function renderInstall(a, done) {
  a.dataset.step = 'install';
  const logo = '<img class="logo" src="icon-192.png" alt="" width="84" height="84">';
  let body = '';
  if (done) body = `<p class="lead">Ya la tienes en tu pantalla de inicio. Ábrela desde el icono de MCH Fits.</p>`;
  else if (!isMobile) {
    body = `<p class="lead">MCH Fits es para el móvil. Escanea el código con la cámara y añádela a tu pantalla de inicio.</p>
      <div class="qr" id="qr" aria-label="Código QR para abrir MCH Fits en el móvil"></div>
      <p class="foot center" style="margin-top:14px">${esc(APP_URL)}</p>`;
  } else if (inApp) {
    body = `<p class="lead">Estás dentro de otra app. Para instalar MCH Fits, ábrela en ${isAndroid ? 'Chrome' : 'Safari'}.</p>
      ${stepsHTML([[IC.dots, isAndroid ? 'Toca el menú ⋮' : 'Toca ⋯ o el icono de compartir', ''], [isAndroid ? IC.menu : IC.safari, isAndroid ? 'Elige «Abrir en Chrome»' : 'Elige «Abrir en Safari»', '']])}
      <button class="soft bigbtn press" id="copyUrl">Copiar el enlace</button>`;
  } else if (isAndroid) {
    body = installEvt
      ? `<p class="lead">Instálala y se abre como cualquier app, a pantalla completa.</p><button class="cta bigbtn press" id="doInstall">Instalar MCH Fits</button>`
      : `<p class="lead">Añádela a tu pantalla de inicio y se abre como cualquier app.</p>
        ${stepsHTML([[IC.menu, 'Toca el menú ⋮', 'Arriba a la derecha en Chrome'], [IC.add, 'Elige «Instalar aplicación»', 'O «Añadir a pantalla de inicio»'], [IC.toggle, 'Toca «Instalar»', 'Y ábrela desde el icono']])}`;
  } else if (/CriOS|FxiOS|EdgiOS/.test(UA)) {
    body = `<p class="lead">Añádela a tu pantalla de inicio y se abre como cualquier app.</p>
      ${stepsHTML([[IC.share, 'Toca el icono de compartir', 'En la barra de direcciones'], [IC.add, 'Elige «Añadir a pantalla de inicio»', 'Baja un poco si no lo ves'], [IC.toggle, 'Deja «Abrir como app web» activado', 'Toca «Añadir» y ábrela desde el icono']])}`;
  } else if (safariVer >= 26) {
    body = `<p class="lead">Añádela a tu pantalla de inicio y se abre como cualquier app.</p>
      ${stepsHTML([[IC.dots, 'Toca ⋯ en la barra de Safari', 'Abajo, junto a la dirección'], [IC.share, 'Toca «Compartir»', ''], [IC.add, 'Elige «Añadir a pantalla de inicio»', 'Baja un poco si no lo ves'], [IC.toggle, 'Deja «Abrir como app web» activado', 'Toca «Añadir» y ábrela desde el icono']])}`;
  } else {
    body = `<p class="lead">Añádela a tu pantalla de inicio y se abre como cualquier app.</p>
      ${stepsHTML([[IC.share, 'Toca el icono de compartir', 'En la barra de abajo de Safari'], [IC.add, 'Elige «Añadir a pantalla de inicio»', 'Baja un poco si no lo ves'], [IC.toggle, 'Toca «Añadir»', 'Y ábrela desde el icono']])}`;
  }
  a.innerHTML = `<div class="authbox">${logo}<h1>Instala MCH&nbsp;Fits</h1>${body}</div>`;
  const di = $('#doInstall'); if (di) di.onclick = async () => { const e = installEvt; if (!e) return; e.prompt(); try { const r = await e.userChoice; if (r && r.outcome === 'accepted') renderInstall(a, true); } catch (x) { } };
  const cu = $('#copyUrl'); if (cu) cu.onclick = async () => { try { await navigator.clipboard.writeText(APP_URL); toast('Enlace copiado'); } catch (x) { toast(APP_URL); } };
  if ($('#qr')) drawQR($('#qr'));
}
function drawQR(el) {
  const paint = () => { try { const q = window.qrcode(0, 'M'); q.addData(APP_URL); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); } catch (e) { el.hidden = true; } };
  if (window.qrcode) return paint();
  const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; sc.onload = paint; sc.onerror = () => { el.hidden = true; }; document.head.append(sc);
}

/* ================= Entrada: crear cuenta, entrar ================= */
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ERR = { taken: 'Ese usuario ya existe', badname: 'De 3 a 20 letras, números, punto o guion bajo', badpin: 'Ese PIN es demasiado fácil: prueba otros números', wait: 'Demasiados intentos. Espera unos minutos', nouser: 'No existe ese usuario', full: 'No caben más cuentas', blocked: 'Esta cuenta está bloqueada' };
function showAuth(step, data = {}) {
  const a = $('#auth'); a.hidden = false; a.dataset.step = step; document.body.classList.add('noscroll');
  const logo = '<img class="logo" src="icon-192.png" alt="" width="84" height="84">';
  if (step === 'install') { renderInstall(a); return; }
  if (step === 'welcome') {
    a.innerHTML = `<div class="authbox">${logo}<h1>Bienvenido a MCH&nbsp;Fits</h1><p class="lead">Tu armario y el look de cada día.</p>
    <ul class="feats">
      <li><svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 11.5a3 3 0 1 0-3-3M17 11.5v2.2L4.6 22.6a1.7 1.7 0 0 0 1 3.1h22.8a1.7 1.7 0 0 0 1-3.1L17 13.7"/></svg><div><b>Todo tu armario, igual de limpio</b><span>Haz una foto y la prenda se guarda recortada, sobre el mismo fondo que las demás.</span></div></li>
      <li><svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="13" r="5"/><path d="M13 3.5v2M13 20.5v2M3.5 13h2M5.8 5.8l1.4 1.4M18.8 7.2l1.4-1.4"/><path d="M14 27.5h12.5a4.5 4.5 0 0 0 .4-9 6.5 6.5 0 0 0-12.4 1.6A3.7 3.7 0 0 0 14 27.5z"/></svg><div><b>Según el tiempo de verdad</b><span>Mira la sensación térmica de cada hora que vas a estar fuera, con lluvia y viento.</span></div></li>
      <li><svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="5" width="22" height="24" rx="5"/><path d="M12 12h10M12 17h10M12 22h6"/></svg><div><b>Un look pensado, no al azar</b><span>Colores que combinan, capas que te quitas y hasta qué calcetines ponerte.</span></div></li>
    </ul>
    <button class="cta bigbtn press" id="goJoin">Crear cuenta</button><button class="soft bigbtn press" id="goLogin" style="margin-top:10px">Ya tengo cuenta</button></div>`;
    $('#goJoin').onclick = () => showAuth('join');
    $('#goLogin').onclick = () => showAuth('login');
    return;
  }
  if (step === 'join' || step === 'login') {
    const join = step === 'join';
    const BACK = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2 4 7l5 5"/></svg>';
    a.innerHTML = `<div class="authbox"><button class="xb back press" id="aBack" aria-label="Atrás">${BACK}</button><h1>${join ? 'Crea tu cuenta' : 'Entra'}</h1>
    <p class="lead">${join ? 'Sin correo ni contraseña: un usuario y un PIN de 6 números. Con eso recuperas tu armario en cualquier móvil.' : 'Con tu usuario y tu PIN vuelve todo tu armario.'}</p>
    <div class="group"><div class="row"><label for="aUser">Usuario</label><input id="aUser" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="tu.nombre" value="${esc(data.user || '')}"></div></div>
    <p class="foot" style="margin:8px 16px 0">${join ? 'De 3 a 20 letras o números. Puede llevar punto o guion bajo.' : ''}</p>
    <p class="err" id="aErr" role="alert">${esc(data.err || '')}</p>
    <button class="cta bigbtn press" id="aNext">Seguir</button></div>`;
    $('#aBack').onclick = () => showAuth('welcome');
    const user = () => $('#aUser').value.trim().toLowerCase().replace(/^@/, '');
    const goPin = u => {
      document.activeElement && document.activeElement.blur();
      a.innerHTML = `<div class="authbox pinbox"><button class="xb back press" id="pBack" aria-label="Atrás">${BACK}</button><p class="pinuser">@${esc(u)}</p>${padHTML(join ? 'Elige un PIN' : 'Tu PIN', join ? '6 números que no sean fáciles de adivinar' : '')}</div>`;
      $('#pBack').onclick = () => showAuth(step, { user: u });
      let first = null;
      wirePad(a.querySelector('.authbox'), async (v, pad) => {
        if (join && first == null) { first = v; pad.title('Repite el PIN', 'Para asegurarnos de que lo recuerdas'); pad.reset(); return; }
        if (join && v !== first) { first = null; pad.title('Elige un PIN', '6 números que no sean fáciles de adivinar'); pad.shake('No coinciden. Empieza otra vez.'); return; }
        pad.busy(true);
        try {
          const r = await rpc(join ? 'fits_join' : 'fits_login', { p_key: L.key, p_username: u, p_pin: v });
          if (!r.ok) {
            first = null;
            if (r.e === 'taken' || r.e === 'badname' || r.e === 'nouser') return showAuth(step, { user: u, err: ERR[r.e] });
            if (join) pad.title('Elige un PIN', '6 números que no sean fáciles de adivinar');
            return pad.shake(r.e === 'pin' ? (r.left > 0 ? `PIN incorrecto. Te quedan ${r.left} intentos` : 'PIN incorrecto. Espera 15 minutos') : (ERR[r.e] || 'Algo ha fallado'));
          }
          L.user = r.username; L.rev = 0; saveLocal();
          if (join) { L.dirty = true; touch(); }
          await enterApp(true);
          toast(join ? 'Cuenta creada' : 'Hola de nuevo, @' + r.username);
        } catch (e) { pad.reset('Sin conexión. Prueba otra vez.'); }
      });
    };
    $('#aNext').onclick = () => { const u = user(); if (!/^[a-z0-9_.]{3,20}$/.test(u)) { $('#aErr').textContent = ERR.badname; return; } goPin(u); };
    $('#aUser').addEventListener('keydown', e => { if (e.key === 'Enter') $('#aNext').click(); });
    setTimeout(() => { const u = $('#aUser'); if (u && !data.user) u.focus(); }, 80);
  }
}
async function enterApp(fresh) {
  $('#auth').hidden = true; $('#auth').innerHTML = ''; document.body.classList.remove('noscroll');
  if (fresh) await pull();
  await loadPhotos(); ensureLook(); route();
  if (!fresh) pull();
  refreshWeather(); silentRelocate(); renderBadge(); loadFriends(true); pruneFriendPhotos(); setTimeout(runJobs, 1500);
}

/* ================= Amigos ================= */
// Las prendas de los amigos llevan delante "f:usuario:" para no mezclarse nunca con las tuyas
const FRI = new Map(), PROF = new Map(), fMiss = new Set();
const fid = (u, id) => id ? 'f:' + u + ':' + id : null;
const getF = id => FRI.get(id);
let FC = read('fits.fc') || {}, frBusy = false, frErr = false, prof = null, frQ = '', frRes = null, frT, reT;
const HEART = on => `<svg viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`;
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const LOCKI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
const XS = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8"/></svg>';
const ava = (u, cls = '') => `<span class="ava${cls}" aria-hidden="true">${esc((u || '?')[0].toUpperCase())}</span>`;
const hhmm = t => { const d = new Date(t); return isNaN(d) ? '' : d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
const people = l => l.length === 1 ? `A @${l[0]} le gusta` : l.length === 2 ? `A @${l[0]} y @${l[1]} les gusta` : `A @${l[0]} y ${l.length - 1} más les gusta`;
const frToday = () => L.fr && L.frDay === dayKey() ? L.fr : L.fr ? { ...L.fr, friends: (L.fr.friends || []).map(f => ({ ...f, look: null, likes: 0, liked: false })), mine: null, mylikes: [] } : null;

// Lo que ven tus amigos: solo lo de encima, nunca la ropa de debajo
function shareSnap(look, P) {
  const slots = {};
  for (const [s, id] of Object.entries(look || {})) {
    const i = byId(id); if (!i || i.hueco === 'interior') continue;
    slots[s] = { id: i.id, nombre: i.nombre, tk: i.tk, hueco: i.hueco, color: i.color || '', hex: i.hex || '', familia: i.familia || '', claridad: +i.claridad || .5, foto: i.foto, par: !!i.par, conj: i.conj || '' };
  }
  return { v: 1, slots, temp: P.show, banda: P.base.id, ocasion: L.occ };
}
function normF(u, i) { const n = { ...i, id: fid(u, i.id), raw: i.id, foto: fid(u, i.foto), estado: 'ok' }; FRI.set(n.id, n); return n; }
function sharedLook(u, sh) { const look = {}; for (const [s, i] of Object.entries((sh && sh.slots) || {})) if (ORDER.includes(s)) look[s] = normF(u, i).id; return look; }

/* Fotos de los amigos: en el móvil (IndexedDB) para no gastar datos cada vez */
function reFr() { cancelAnimationFrame(reT); reT = requestAnimationFrame(() => { if (view === 'amigos') renderAmigos(); if (openSheets.includes('s-friend')) renderProfile(); }); }
async function friendPhotos(u, raw) {
  const want = [...new Set(raw.filter(Boolean))].filter(id => !urls.has(fid(u, id)) && !fMiss.has(fid(u, id)));
  if (!want.length) return;
  const net = [];
  for (const id of want) { const k = fid(u, id); const b = await idb.get(k).catch(() => null); if (b) { urls.set(k, URL.createObjectURL(b)); FC[k] = Date.now(); } else net.push(id); }
  if (net.length < want.length) reFr();
  for (let i = 0; i < net.length && navigator.onLine; i += 6) {
    const part = net.slice(i, i + 6); let got;
    try { got = await rpc('fits_friend_photos', { p_key: L.key, p_username: u, p_ids: part }) || []; } catch (e) { break; }
    const ok = new Set();
    for (const p of got) { const k = fid(u, p.id), b = fromB64(p.data, p.type); idb.put(k, b).catch(() => { }); urls.set(k, URL.createObjectURL(b)); FC[k] = Date.now(); ok.add(p.id); }
    for (const id of part) if (!ok.has(id)) fMiss.add(fid(u, id));
    reFr();
  }
  try { localStorage.setItem('fits.fc', JSON.stringify(FC)); } catch (e) { }
}
async function pruneFriendPhotos() {
  const ks = Object.keys(FC).sort((a, z) => FC[z] - FC[a]), old = Date.now() - 30 * 864e5;
  const drop = ks.filter((k, i) => i >= 400 || FC[k] < old);
  for (const k of drop) { delete FC[k]; idb.del(k).catch(() => { }); }
  if (drop.length) try { localStorage.setItem('fits.fc', JSON.stringify(FC)); } catch (e) { }
}

/* Lista de amigos, solicitudes y quién ha reaccionado a tu look */
async function loadFriends(force) {
  if (!L.user || frBusy) return;
  if (!navigator.onLine || (!force && L.fr && L.frDay === dayKey() && Date.now() - L.frAt < 15000)) { renderBadge(); if (view === 'amigos') renderAmigos(); return; }
  frBusy = true; let err = null;
  try {
    const r = await rpc('fits_friends', { p_key: L.key, p_day: dayKey() });
    if (r && r.friends) { L.fr = r; L.frAt = Date.now(); L.frDay = dayKey(); if (typeof r.private === 'boolean') L.priv = r.private; saveLocal(); }
  } catch (e) { err = e; if (e.code === 'nokey') { frBusy = false; return lost(); } }
  frBusy = false;
  frErr = err && !L.fr;
  renderBadge(); if (view === 'amigos') renderAmigos();
  if (openSheets.includes('s-addf')) renderAddF();
  for (const f of (L.fr && L.fr.friends) || []) if (f.look && L.frDay === dayKey()) friendPhotos(f.username, Object.values(f.look.slots || {}).map(i => i.foto));
}
function renderBadge() { const a = $('[data-tab=amigos]'); if (a) a.classList.toggle('dot', !!(L.fr && L.fr.incoming && L.fr.incoming.length)); }

function cardHTML(f) {
  const look = sharedLook(f.username, f.look), when = [f.at ? 'A las ' + hhmm(f.at) : '', f.look && Number.isFinite(f.look.temp) ? `con ${f.look.temp}°` : ''].filter(Boolean).join(', ');
  return `<article class="fcard">
    <button class="fhead press" data-prof="${esc(f.username)}">${ava(f.username)}<span class="who"><b>${esc(f.username)}</b><small>${esc(when || 'Hoy')}</small></span>${CHEV}</button>
    <button class="stage" data-prof="${esc(f.username)}" aria-label="Ver lo que lleva ${esc(f.username)}">${stageHTML(look, { get: getF })}</button>
    <div class="facts"><button class="soft like press" data-like="${esc(f.username)}" aria-pressed="${!!f.liked}" aria-label="Me gusta">${HEART(f.liked)}<span>${f.likes || ''}</span></button><button class="soft press" data-sim="${esc(f.username)}">Montar uno parecido</button></div>
  </article>`;
}
function renderAmigos() {
  const r = frToday(), box = $('#frBody'); if (!box) return;
  const n = r && r.friends ? r.friends.length : 0;
  $('#frSub').textContent = n ? (n === 1 ? '1 amigo' : n + ' amigos') : 'Tus colegas';
  if (!r) {
    box.innerHTML = frErr || !navigator.onLine
      ? `<div class="empty"><b>${navigator.onLine ? 'No se ha podido cargar' : 'Sin conexión'}</b>${navigator.onLine ? 'Prueba otra vez en un momento.' : 'Cuando vuelvas a tener internet verás aquí a tus amigos.'}<div><button class="cta press" data-frretry>Reintentar</button></div></div>`
      : '<div class="frwait" aria-label="Cargando"><i></i><i></i></div>';
    return;
  }
  let h = '';
  if (r.incoming && r.incoming.length) h += `<div class="gt first">Te quieren añadir</div><div class="group">${r.incoming.map(u => `<div class="row frrow">${ava(u)}<span class="nm">${esc(u)}</span><button class="pillbtn on press" data-acc="${esc(u)}">Aceptar</button><button class="xs press" data-dec="${esc(u)}" aria-label="Rechazar a ${esc(u)}">${XS}</button></div>`).join('')}</div>`;
  if (n) {
    const mine = r.mine && r.mine.look, ml = r.mylikes || [];
    if (mine) {
      const look = {}; for (const [s, i] of Object.entries(mine.slots || {})) if (byId(i.id)) look[s] = i.id;
      h += `<button class="mine press" data-go="hoy"><div class="stage mini">${stageHTML(look)}</div><div><b>Tu look de hoy</b><span>${esc(ml.length ? people(ml) : 'Tus amigos ya lo ven')}</span></div>${CHEV}</button>`;
    } else if (items().some(i => i.hueco !== 'interior')) h += `<button class="mine press" data-go="hoy"><span class="mi">${CHECK}</span><div><b>Comparte tu look</b><span>Toca ✓ en Hoy y tus amigos verán lo que llevas.</span></div>${CHEV}</button>`;
    const withLook = r.friends.filter(f => f.look), without = r.friends.filter(f => !f.look);
    h += withLook.map(cardHTML).join('');
    if (without.length) h += `<div class="gt${withLook.length ? '' : ' first'}">${withLook.length ? 'Aún sin look hoy' : 'Hoy nadie ha marcado su look'}</div><div class="group">${without.map(f => `<button class="row act frrow press" data-prof="${esc(f.username)}">${ava(f.username)}<span class="nm">${esc(f.username)}</span><span class="val">${f.private ? 'Armario oculto' : 'Ver armario'}</span>${CHEV}</button>`).join('')}</div>`;
  } else if (!(r.incoming && r.incoming.length)) {
    h += `<div class="empty"><b>Añade a tus colegas</b>Busca su usuario. Cuando acepten, veréis el look que os ponéis cada día y vuestros armarios.<div><button class="cta press" data-addf>Buscar amigos</button></div></div>`;
  }
  if (r.outgoing && r.outgoing.length && n) h += `<p class="foot frfoot">${r.outgoing.length === 1 ? 'Tienes 1 solicitud' : 'Tienes ' + r.outgoing.length + ' solicitudes'} esperando respuesta.</p>`;
  box.innerHTML = h;
}

/* Perfil de un amigo */
async function openFriend(u) {
  prof = { u, tab: (prof && prof.u === u && prof.tab) || 'armario' };
  renderProfile(); openSheet('s-friend'); $('#s-friend').scrollTop = 0;
  try {
    const d = await rpc('fits_friend', { p_key: L.key, p_username: u, p_day: dayKey() });
    if (!d || !d.ok) { toast(`@${u} ya no está entre tus amigos`); closeSheet('s-friend'); loadFriends(true); return; }
    PROF.set(u, d); if (prof && prof.u === u) renderProfile();
    const its = (d.items || []).slice().sort((a, z) => oi(a.hueco) - oi(z.hueco) || (z.creado || 0) - (a.creado || 0));
    friendPhotos(u, [...Object.values((d.look && d.look.slots) || {}).map(i => i.foto), ...its.map(i => i.foto)]);
  } catch (e) { if (prof && prof.u === u && !PROF.has(u)) { $('#frProf').innerHTML = '<div class="empty"><b>Sin conexión</b>Prueba otra vez en un momento.</div>'; } }
}
const ftile = i => `<div class="tile"><div class="ph">${picOf(i, 'lazy')}</div><b>${esc(i.nombre || 'Prenda')}</b><span>${esc(itemSub(i))}</span></div>`;
function renderProfile() {
  if (!prof) return;
  const u = prof.u, d = PROF.get(u), f = ((L.fr && L.fr.friends) || []).find(x => x.username === u);
  $('#frTitle').textContent = '';
  const box = $('#frProf');
  const its = d ? (d.items || []).map(i => normF(u, i)) : [];
  let h = `<div class="ptop">${ava(u, ' big')}<div><b>${esc(u)}</b><span>${d ? (d.private ? 'Armario oculto' : its.length === 1 ? '1 prenda' : its.length + ' prendas') : '&nbsp;'}</span></div></div>`;
  if (!d) { box.innerHTML = h + '<div class="frwait" aria-label="Cargando"><i></i><i></i></div>'; return; }
  if (d.look) {
    const when = [d.at ? 'Se lo ha puesto a las ' + hhmm(d.at) : 'Lo lleva hoy', Number.isFinite(d.look.temp) ? `con ${d.look.temp}°` : ''].filter(Boolean).join(', ');
    h += `<div class="stage">${stageHTML(sharedLook(u, d.look), { get: getF })}</div>
      <div class="facts"><button class="soft like press" data-like="${esc(u)}" aria-pressed="${!!d.liked}" aria-label="Me gusta">${HEART(d.liked)}<span>${d.likes || ''}</span></button><button class="soft press" data-sim="${esc(u)}">Montar uno parecido</button></div>
      <p class="foot pwhen">${esc(when)}.</p>`;
  } else h += '<p class="nolook">Hoy aún no ha marcado ningún look.</p>';
  if (d.private) h += `<div class="lockcard">${LOCKI}<b>Armario oculto</b><span>${esc(u)} solo enseña el look que se pone cada día.</span></div>`;
  else {
    h += `<div class="seg ptabs" role="group" aria-label="Qué ver"><button data-ptab="armario" aria-pressed="${prof.tab === 'armario'}">Armario</button><button data-ptab="favs" aria-pressed="${prof.tab === 'favs'}">Favoritos</button></div>`;
    if (prof.tab === 'armario') {
      const groups = Object.keys(SLOTS).filter(x => x !== 'interior').map(x => [x, its.filter(i => i.hueco === x).sort((a, z) => (z.creado || 0) - (a.creado || 0))]).filter(([, l]) => l.length);
      h += groups.length ? groups.map(([x, l]) => `<section class="shelfsec"><div class="shelfhead"><h3>${SLOTS_PL[x]}</h3></div><div class="shelf">${l.map(ftile).join('')}</div></section>`).join('') : '<p class="nolook">Todavía no tiene prendas.</p>';
    } else {
      const favs = (d.favs || []).map(l => { const o = {}; for (const [s, id] of Object.entries(l || {})) if (FRI.has(fid(u, id))) o[s] = fid(u, id); return o; }).filter(o => Object.keys(o).length);
      h += favs.length ? `<div class="grid">${favs.map((o, i) => `<button class="tile press" data-pfav="${i}"><div class="stage mini">${stageHTML(o, { get: getF })}</div></button>`).join('')}</div>` : '<p class="nolook">Aún no tiene looks favoritos.</p>';
      prof.favs = favs;
    }
  }
  h += `<div class="group pbye"><button class="row act press" data-unf="${esc(u)}"><span style="color:var(--danger)">Quitar de amigos</span></button></div>`;
  box.innerHTML = h;
  if (f && d) { f.liked = d.liked; f.likes = d.likes; }
}

/* Montar uno parecido con tu ropa: mismo tipo de prenda y el color más cercano */
const SIMG = { capucha: 'sud', sudadera: 'sud', jersey: 'jer', cremallera: 'jer', cardigan: 'jer', sobrecamisa: 'chq', chandaltop: 'chq', vaquera: 'chq', varsity: 'chq', cortavientos: 'chq', camiseta: 'cam', polo: 'cam', tirantes: 'cam', tecnica: 'cam', mangalarga: 'ml', camisa: 'ml', vaquero: 'pan', cargo: 'pan', pantalon: 'pan', pinzas: 'pan', chandal: 'dep', mallas: 'dep', corto: 'cor', cortodep: 'cor', zapatillas: 'zap', running: 'zap', plumifero: 'abr', parka: 'abr', abrigo: 'abr', cazadora: 'caz', bomber: 'caz', cuero: 'caz', gorra: 'cab', gorro: 'cab' };
function simScore(m, t) {
  let sc = m.tk === t.tk ? 5 : SIMG[m.tk] && SIMG[m.tk] === SIMG[t.tk] ? 2.5 : 0;
  const a = hexLab(m.hex), b = hexLab(t.hex), dE = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  sc += Math.max(0, 4 - dE / 12) + (m.color && m.color === t.color ? 1.5 : 0) + ((m.familia || 'neutro') === (t.familia || 'neutro') ? 1 : 0);
  return sc;
}
function similarTo(u, slots) {
  const P = plan(), ctx = ctxNow(P), look = {}, none = [], skip = [];
  const mine = items().filter(i => i.estado !== 'lavando' && i.hueco !== 'interior' && urls.has(i.foto));
  if (!mine.length) { toast('Añade tu ropa y te monto uno parecido'); return; }
  const used = () => new Set(Object.values(look));
  for (const s of ORDER) {
    const t = slots[s]; if (!t) continue;
    if (!(s in P.need) && !(s in P.opt)) { skip.push(s); continue; }
    const u2 = used(), pool = mine.filter(i => (i.hueco === s || i.hueco === t.hueco) && !u2.has(i.id) && !(P.noJacket && s !== 'abrigo' && i.hueco === 'abrigo'));
    if (!pool.length) { none.push(s); continue; }
    look[s] = pool.map(i => [i.id, simScore(i, t)]).sort((a, z) => z[1] - a[1])[0][0];
  }
  // Si tu amigo lleva un conjunto entero y tú tienes uno parecido, te lo pone entero
  const tb = slots.abajo, ts = tb && tb.conj ? SET_TOP.find(x => slots[x] && slots[x].conj === tb.conj && (x in P.need || x in P.opt)) : null;
  if (ts) {
    const cur = (look[ts] ? simScore(byId(look[ts]), slots[ts]) : 0) + (look.abajo ? simScore(byId(look.abajo), tb) : 0);
    let best = null, bs = cur - 1.5;
    for (const b of mine.filter(i => i.hueco === 'abajo' && i.conj)) {
      const t = setMate(b); if (!t || !urls.has(t.foto) || t.estado === 'lavando' || !(t.hueco === ts || t.hueco === slots[ts].hueco)) continue;
      const sc = simScore(t, slots[ts]) + simScore(b, tb); if (sc > bs) { bs = sc; best = [t, b]; }
    }
    if (best) { for (const x of Object.keys(look)) if (look[x] === best[0].id || look[x] === best[1].id) delete look[x]; look[ts] = best[0].id; look.abajo = best[1].id; }
  }
  for (const s in P.need) if (!look[s]) {
    const u2 = used(), l = candidates(s, P.need[s], L.occ, P).filter(i => !u2.has(i.id));
    if (l.length) look[s] = l.map(i => [i.id, score({ ...look, [s]: i.id }, ctx)]).sort((a, z) => z[1] - a[1])[0][0];
  }
  if (!keyOf(look)) { toast('No tienes prendas parecidas todavía'); return; }
  L.look = look; L.locked = {}; cyc = {}; selSlot = null;
  L.meta = { key: planKey(P), removable: P.removable && look.abrigo ? { slot: 'abrigo', label: P.removable.label, when: P.removable.when } : null, from: { u, k: keyOf(look), none, skip } };
  saveLocal();
  for (const id of [...openSheets]) closeSheet(id, true);
  if (location.hash === '#hoy') route(); else location.hash = 'hoy';
  toast(`Look parecido al de @${u}`);
}

/* Me gusta: se ve al momento y se guarda en la nube */
async function toggleLike(u) {
  const f = ((L.fr && L.fr.friends) || []).find(x => x.username === u), d = PROF.get(u), o = f || d; if (!o) return;
  const on = !o.liked, before = [f, d].map(x => x && { liked: x.liked, likes: x.likes });
  for (const x of [f, d]) if (x) { x.liked = on; x.likes = Math.max(0, (+x.likes || 0) + (on ? 1 : -1)); }
  reFr();
  try {
    const r = await rpc('fits_like', { p_key: L.key, p_username: u, p_day: dayKey(), p_on: on });
    if (!r || !r.ok) throw new Error('nofriend');
    for (const x of [f, d]) if (x) x.likes = r.likes;
  } catch (e) { [f, d].forEach((x, i) => { if (x) Object.assign(x, before[i]); }); toast(navigator.onLine ? 'No se ha podido guardar' : 'Sin conexión'); }
  saveLocal(); reFr();
}

/* Buscar y añadir amigos */
function relBtn(u, rel) {
  if (rel === 'friend') return '<span class="val">Amigos</span>';
  if (rel === 'sent') return `<button class="pillbtn press" data-cancel="${esc(u)}">Enviada</button>`;
  if (rel === 'received') return `<button class="pillbtn on press" data-acc="${esc(u)}">Aceptar</button>`;
  return `<button class="pillbtn on press" data-req="${esc(u)}">Añadir</button>`;
}
function renderAddF() {
  $('#frMe').innerHTML = `Tu usuario es <b>@${esc(L.user || '')}</b>. Pásaselo a tus colegas para que te encuentren.`;
  const q = frQ.replace(/^@/, '');
  let h = '';
  if (q.length >= 2) h = frRes === null ? '<p class="foot frsearch">Buscando…</p>' : frRes.length ? `<div class="group">${frRes.map(x => `<div class="row frrow">${ava(x.username)}<span class="nm">${esc(x.username)}</span>${relBtn(x.username, x.rel)}</div>`).join('')}</div>` : `<p class="foot frsearch">No hay nadie con el usuario «${esc(q)}».</p>`;
  $('#frRes').innerHTML = h;
  const shown = new Set(q.length >= 2 && frRes ? frRes.map(x => x.username) : []), out = ((L.fr && L.fr.outgoing) || []).filter(u => !shown.has(u));
  $('#frOut').innerHTML = out.length ? `<div class="gt">Solicitudes enviadas</div><div class="group">${out.map(u => `<div class="row frrow">${ava(u)}<span class="nm">${esc(u)}</span><button class="pillbtn press" data-cancel="${esc(u)}">Cancelar</button></div>`).join('')}</div>` : '';
}
function openAddF() { frQ = ''; frRes = null; $('#frQ').value = ''; renderAddF(); openSheet('s-addf'); setTimeout(() => $('#frQ').focus(), 380); loadFriends(true); }
$('#frQ').addEventListener('input', e => {
  frQ = e.target.value.trim().toLowerCase(); clearTimeout(frT); frRes = null; renderAddF();
  const q = frQ.replace(/^@/, ''); if (q.length < 2) return;
  frT = setTimeout(async () => {
    try { const r = await rpc('fits_search', { p_key: L.key, p_q: q }); if (frQ.replace(/^@/, '') === q) { frRes = r || []; renderAddF(); } }
    catch (e) { if (frQ.replace(/^@/, '') === q) { frRes = []; $('#frRes').innerHTML = `<p class="foot frsearch">${navigator.onLine ? 'No se ha podido buscar. Prueba otra vez.' : 'Sin conexión.'}</p>`; } }
  }, 260);
});
$('#frQ').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
const setRel = (u, rel) => { if (frRes) for (const x of frRes) if (x.username === u) x.rel = rel; };
const FRERR = { nouser: 'Ese usuario no existe', self: 'Ese eres tú', full: 'Has llegado al máximo de amigos', wait: 'Has enviado muchas solicitudes hoy. Prueba mañana', nofriend: 'Ya no sois amigos' };
async function frAct(fn, args, okMsg, rel, u) {
  try {
    const r = await rpc(fn, { p_key: L.key, ...args });
    if (r && r.ok === false) { toast(FRERR[r.e] || 'No se ha podido hacer'); return; }
    if (r && r.rel) rel = r.rel;
    if (u && rel !== undefined) setRel(u, rel);
    if (okMsg) toast(typeof okMsg === 'function' ? okMsg(rel) : okMsg);
  } catch (e) { toast(navigator.onLine ? 'No se ha podido hacer' : 'Sin conexión'); return; }
  if (openSheets.includes('s-addf')) renderAddF();
  await loadFriends(true);
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-prof],[data-like],[data-sim],[data-acc],[data-dec],[data-req],[data-cancel],[data-unf],[data-ptab],[data-pfav],[data-go],[data-addf],[data-frretry]'); if (!t) return;
  const v = k => t.dataset[k];
  if (v('addf') !== undefined) return openAddF();
  if (v('frretry') !== undefined) { frErr = false; renderAmigos(); return loadFriends(true); }
  if (v('go')) { location.hash = v('go'); return; }
  if (v('prof')) return openFriend(v('prof'));
  if (v('like')) return toggleLike(v('like'));
  if (v('ptab')) { prof.tab = v('ptab'); return renderProfile(); }
  if (v('sim')) {
    const u = v('sim'), d = PROF.get(u), f = ((L.fr && L.fr.friends) || []).find(x => x.username === u), sh = (d && d.look) || (f && f.look);
    if (sh) similarTo(u, sh.slots || {}); return;
  }
  if (v('pfav') !== undefined) {
    const o = prof && prof.favs && prof.favs[+v('pfav')]; if (!o) return;
    const r = await ask(null, [{ label: 'Montar uno parecido con mi ropa', v: 1 }]);
    if (r) { const slots = {}; for (const [s, id] of Object.entries(o)) slots[s] = FRI.get(id); similarTo(prof.u, slots); }
    return;
  }
  if (v('acc')) { const u = v('acc'); return frAct('fits_answer', { p_username: u, p_accept: true }, `Ya sois amigos con @${u}`, 'friend', u); }
  if (v('dec')) { const u = v('dec'); return frAct('fits_answer', { p_username: u, p_accept: false }, null, null, u); }
  if (v('req')) { const u = v('req'); return frAct('fits_request', { p_username: u }, rel => rel === 'friend' ? `Ya sois amigos con @${u}` : `Solicitud enviada a @${u}`, 'sent', u); }
  if (v('cancel')) { const u = v('cancel'); return frAct('fits_unfriend', { p_username: u }, 'Solicitud cancelada', null, u); }
  if (v('unf')) {
    const u = v('unf');
    const r = await ask(`@${u} dejará de ver tu look y tu armario, y tú los suyos.`, [{ label: 'Quitar de amigos', v: 1, bad: true }]);
    if (!r) return;
    closeSheet('s-friend', true); PROF.delete(u);
    return frAct('fits_unfriend', { p_username: u }, `@${u} ya no está entre tus amigos`, null, u);
  }
});
$('#privSw').addEventListener('change', async e => {
  const on = e.target.checked;
  try { const r = await rpc('fits_set_private', { p_key: L.key, p_on: on }); L.priv = !!(r && r.private); saveLocal(); toast(on ? 'Tu armario ya no se ve' : 'Tus amigos ya ven tu armario'); }
  catch (er) { e.target.checked = !on; toast(navigator.onLine ? 'No se ha podido cambiar' : 'Sin conexión'); }
});
$('#btnAddFriend').onclick = openAddF;

/* ================= Arranque ================= */
$('#today').textContent = nice(new Date());
function dayReset() { const d = dayKey(); if (L.day !== d) { L.day = d; L.manual = null; L.look = {}; L.locked = {}; L.meta = null; saveLocal(); } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && L.user) { dayReset(); $('#today').textContent = nice(new Date()); pull(); refreshWeather(); ensureLook(); renderAll(); loadFriends(); }
  if (document.visibilityState === 'hidden' && L.user && L.dirty) sync();
});
// Sin zoom: ni con dos toques ni con dos dedos, como una app de verdad
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
let lastTouch = 0;
document.addEventListener('touchend', e => { const t = Date.now(); if (t - lastTouch < 300 && !e.target.closest('button,a,label,input,textarea,select,summary,.range')) e.preventDefault(); lastTouch = t; }, { passive: false });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea,select')) e.preventDefault(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { });
function hideBoot() { const b = $('#boot'); if (!b) return; b.classList.add('gone'); setTimeout(() => b.remove(), 450); }
(async function boot() {
  dayReset();
  if (!L.key) { L.key = randKey(); saveLocal(); }
  const dev = /[?&]dev\b/.test(location.search);
  if (!standalone && !dev) { showAuth('install'); hideBoot(); return; }
  if (!L.user) { showAuth('welcome'); hideBoot(); return; }
  await enterApp(false); hideBoot();
})();
