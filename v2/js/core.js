"use strict";
/* core.js — v2 foundation: storage, game-data layer, UI primitives, router, global search.
   No game logic lives here. Loaded after curated.js, before map.js / tools.js / pages.js.
   Fan-made, non-commercial. Browser-only: never touches the game process (only reads files the game itself writes,
   and only when the player explicitly picks a folder). */

const T = window.T = {VERSION: '2.0'};

/* ================= STORAGE (personal data — never evicted, never exported) ================= */
const LS = {
  raw(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
  get(k, def){ try{ const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); }catch(e){ return def; } },
  set(k, v){ try{ localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; }catch(e){ return false; } },
  del(k){ try{ localStorage.removeItem(k); }catch(e){} }
};
T.LS = LS;
/* v1 kept megabytes of game data in localStorage (quota fights, stale copies). v2 keeps ONLY personal keys there. */
const PERSONAL_KEYS = /^tkm_(pins|dead|routes|rdead|done|qdone|squad|name|lvl|layers|last|mode|ui|seen|focus|kit)$/;
(function purgeLegacyCaches(){
  try{
    const kill = [];
    for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (/^tkm_/.test(k) && !PERSONAL_KEYS.test(k)) kill.push(k); }
    kill.forEach(k => localStorage.removeItem(k));
  }catch(e){}
})();

/* ================= STATE ================= */
const S = window.S = {
  map: null, leaf: null, cfg: null, groups: {}, tile: null, cache: {}, tasks: null,
  measure: {on: false, pts: [], line: null}, pinMode: false,
  pins: LS.get('tkm_pins', []), dead: LS.get('tkm_dead', []), routes: LS.get('tkm_routes', []), rdead: LS.get('tkm_rdead', []),
  done: new Set(LS.get('tkm_done', [])), qdone: new Set(LS.get('tkm_qdone', [])),
  route: {on: false, pts: [], line: null},
  lvl: LS.raw('tkm_lvl') || '', squad: LS.raw('tkm_squad') || '', name: LS.raw('tkm_name') || '',
  mode: (LS.raw('tkm_mode') === 'pvp') ? 'pvp' : 'pve',
  syncTimer: null, syncBusy: false,
  focus: (f => (Array.isArray(f) && f.length && f.every(x => typeof x === 'string')) ? f : null)(LS.get('tkm_focus', null)), guide: null, guideStart: null, focusPts: [], focusExits: [], lastExtracts: [], items: {}
};
if (!Array.isArray(S.pins)) S.pins = [];
S.pins.forEach(p => { if (p && !p.id) p.id = Math.random().toString(36).slice(2, 10); });
function savePins(){ LS.set('tkm_pins', S.pins); LS.set('tkm_dead', S.dead); LS.set('tkm_routes', S.routes); LS.set('tkm_rdead', S.rdead); }
function saveDone(){ LS.set('tkm_done', [...S.done]); }
function saveQdone(){ LS.set('tkm_qdone', [...S.qdone]); T.emit('qdone'); }
function setLevel(v){ const n = parseInt(v); S.lvl = (n >= 1 && n <= 79) ? String(n) : ''; LS.set('tkm_lvl', S.lvl); const i = document.getElementById('hdr-lvl'); if (i && i.value !== S.lvl) i.value = S.lvl; T.emit('level'); }
const myLevel = () => parseInt(S.lvl) || 99;   /* blank level = "show everything" */

/* tiny event bus so modules can react without re-rendering the world */
const _ev = {};
T.on = (n, f) => { (_ev[n] = _ev[n] || []).push(f); };
T.emit = (n, a) => { (_ev[n] || []).slice().forEach(f => { try{ f(a); }catch(e){ console.error(e); } }); };

/* ================= UTIL ================= */
const fmt = n => !n ? '?' : (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : (n >= 1e3 ? Math.round(n / 1e3) + 'k' : Math.round(n)));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const jsq = s => JSON.stringify(String(s == null ? '' : s)).replace(/"/g, '&quot;');   /* safe JS string inside an onclick="" attribute */
function el(tag, attrs, html){
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs){
    if (k === 'class') e.className = attrs[k];
    else if (k === 'style') e.style.cssText = attrs[k];
    else if (k.slice(0, 2) === 'on' && typeof attrs[k] === 'function') e[k] = attrs[k];
    else if (k === 'data') Object.assign(e.dataset, attrs[k]);
    else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  }
  if (html != null) e.innerHTML = html;
  return e;
}
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
/* typo-tolerant matching */
function levd(a, b, max){
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++){
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++){
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
function fz(text, q){
  const Tx = (text || '').toLowerCase(), Q = (q || '').toLowerCase().trim();
  if (!Q) return false;
  if (Tx.includes(Q)) return true;
  const words = Tx.split(/[^a-z0-9а-я#]+/i).filter(Boolean);
  const toks = Q.split(/[^a-z0-9а-я#]+/i).filter(Boolean);
  if (!toks.length) return false;
  return toks.every(tok => words.some(w => {
    if (w.startsWith(tok)) return true;
    if (tok.length >= 4 && (levd(w.slice(0, tok.length), tok, 1) <= 1 || levd(w.slice(0, tok.length + 1), tok, 1) <= 1)) return true;
    if (tok.length >= 5 && levd(w, tok, 2) <= 2) return true;
    return false;
  }));
}
/* 0 = exact, 1 = starts with, 2 = contains, 3 = fuzzy, 9 = no match */
function fzScore(text, q){
  const t = (text || '').toLowerCase(), Q = (q || '').toLowerCase().trim();
  if (!Q) return 9;
  if (t === Q) return 0;
  if (t.startsWith(Q)) return 1;
  if (t.includes(Q)) return 2;
  return fz(text, q) ? 3 : 9;
}
const wikiUrl = name => 'https://escapefromtarkov.fandom.com/wiki/' + encodeURIComponent(String(name || '').replace(/ /g, '_'));
T.util = {fmt, esc, jsq, el, debounce, levd, fz, fzScore, wikiUrl};

/* ================= NOTIFICATIONS =================
   note(kind, html, ttl): kind = 'info' (olive) | 'ok' (green) | 'warn' (amber) | 'err' (red — real errors only).
   Every note is dismissible and says WHY it appeared. Returns the element. */
function note(kind, html, ttl){
  const host = document.getElementById('notes'); if (!host) return null;
  const n = el('div', {class: 'nw nw-' + kind});
  n.innerHTML = '<span class="nwx" title="dismiss">&#10005;</span><div class="nwb">' + html + '</div>';
  n.querySelector('.nwx').onclick = () => n.remove();
  host.appendChild(n);
  while (host.children.length > 3) host.firstChild.remove();
  if (ttl) setTimeout(() => n.remove(), ttl);
  return n;
}
function clearNotes(kind){ const h = document.getElementById('notes'); if (h) [...h.children].forEach(c => { if (!kind || c.classList.contains('nw-' + kind)) c.remove(); }); }
const toast = (text, ms) => note('ok', esc(text), ms || 2600);

/* ================= MODALS (replace alert/confirm/prompt — those freeze the page and look like errors) ================= */
function modal(opts){
  /* opts: {title, html, wide, buttons:[{label, kind:'primary'|'danger'|'', value}], onOpen(root, close)} → Promise<value|null> */
  return new Promise(res => {
    const back = el('div', {class: 'modal-back'});
    const box = el('div', {class: 'modal' + (opts.wide ? ' wide' : '')});
    box.innerHTML = '<div class="modal-h"><b>' + (opts.title || '') + '</b><span class="modal-x" title="close">&#10005;</span></div><div class="modal-b">' + (opts.html || '') + '</div><div class="modal-f"></div>';
    const close = v => { document.removeEventListener('keydown', onKey, true); back.remove(); res(v === undefined ? null : v); };
    const onKey = e => { if (e.key === 'Escape'){ e.stopPropagation(); close(null); } };
    document.addEventListener('keydown', onKey, true);
    box.querySelector('.modal-x').onclick = () => close(null);
    back.onmousedown = e => { if (e.target === back) close(null); };
    const f = box.querySelector('.modal-f');
    (opts.buttons || [{label: 'Close', value: null}]).forEach(b => {
      const bt = el('button', {class: 'btn ' + (b.kind || '')}, b.label);
      bt.onclick = () => close(typeof b.value === 'function' ? b.value(box) : b.value);
      f.appendChild(bt);
    });
    back.appendChild(box); document.body.appendChild(back);
    if (opts.onOpen) try{ opts.onOpen(box, close); }catch(e){ console.error(e); }
    const first = box.querySelector('input,textarea,select'); if (first) setTimeout(() => { first.focus(); if (first.select) first.select(); }, 30);
  });
}
const uiAlert = (title, html) => modal({title, html, buttons: [{label: 'OK', kind: 'primary', value: true}]});
const uiConfirm = (title, html, yes, danger) => modal({title, html, buttons: [{label: 'Cancel', value: false}, {label: yes || 'OK', kind: danger ? 'danger' : 'primary', value: true}]}).then(v => !!v);
function uiPrompt(title, o){
  o = o || {};
  const big = o.multiline;
  return modal({
    title, wide: !!big,
    html: (o.text ? '<p class="modal-p">' + o.text + '</p>' : '') + (big ? '<textarea class="modal-in" rows="6" spellcheck="false">' + esc(o.value || '') + '</textarea>' : '<input class="modal-in" maxlength="' + (o.max || 200) + '" value="' + esc(o.value || '') + '" placeholder="' + esc(o.placeholder || '') + '">'),
    buttons: [{label: 'Cancel', value: null}, {label: o.ok || 'OK', kind: 'primary', value: b => b.querySelector('.modal-in').value}],
    onOpen: (b, close) => { const i = b.querySelector('.modal-in'); if (!big) i.onkeydown = e => { if (e.key === 'Enter') close(i.value); }; }
  });
}
T.ui = {note, clearNotes, toast, modal, alert: uiAlert, confirm: uiConfirm, prompt: uiPrompt};

/* ================= GAME DATA =================
   One JSON file per mode (data-pve.json / data-pvp.json), rebuilt every 6 h by a GitHub Action from tarkov.dev's
   public data feed. PvE and PvP really differ (boss chances, flea prices), so the player's mode picks the file.
   Loaded once into memory; the service worker keeps an offline copy. Nothing game-related is stored in localStorage. */
const DB = T.DB = {data: null, items: null, mode: null, _p: null, _ip: null, err: null};
DB.load = function(mode){
  mode = mode || S.mode;
  if (DB.data && DB.mode === mode) return Promise.resolve(DB.data);
  if (DB._p && DB._pm === mode) return DB._p;
  DB._pm = mode;
  DB._p = (async () => {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++){
      try{
        const r = await fetch('data-' + mode + '.json', {cache: 'no-cache'});
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const d = await r.json();
        if (!d || !d.maps || !d.tasks) throw new Error('data file is incomplete');
        DB.data = d; DB.mode = mode; DB.items = null; DB._ip = null; DB.err = null;
        S.tasks = d.tasks;
        applyTraderTable();
        T.emit('data');
        return d;
      }catch(e){ lastErr = e; await new Promise(r => setTimeout(r, 900 * (attempt + 1))); }
    }
    DB.err = lastErr; DB._p = null;
    throw lastErr;
  })();
  return DB._p;
};
DB.loadItems = function(){
  if (DB.items) return Promise.resolve(DB.items);
  if (DB._ip) return DB._ip;
  const mode = DB.mode || S.mode;
  DB._ip = (async () => {
    try{
      const r = await fetch('items-' + mode + '.json', {cache: 'no-cache'});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const o = await r.json();
      DB.items = Array.isArray(o.d) ? o.d : [];
      DB._byName = null;
    }catch(e){ DB.items = []; DB._ip = null; }
    return DB.items;
  })();
  return DB._ip;
};
DB.map = id => (DB.data && DB.data.maps && DB.data.maps[id]) || null;
DB.ageHours = () => (DB.data && DB.data.meta && DB.data.meta.built) ? Math.round((Date.now() - DB.data.meta.built) / 3600000) : null;
DB.itemByName = function(name){
  if (!DB.items) return null;
  if (!DB._byName){ DB._byName = new Map(); DB.items.forEach(x => { DB._byName.set(x.n.toLowerCase(), x); }); }
  return DB._byName.get(String(name || '').toLowerCase()) || null;
};

/* ---- trader loyalty → player level (kept current from the data file) ---- */
const TRADER_LVL = {'Prapor': [1, 6, 21, 36], 'Therapist': [1, 5, 18, 37], 'Skier': [1, 7, 22, 38], 'Peacekeeper': [1, 8, 19, 37], 'Mechanic': [1, 12, 26, 40], 'Ragman': [1, 12, 27, 42], 'Jaeger': [1, 9, 17, 33], 'Ref': [1, 15, 25, 35]};
const TRADER_REP = {};
function applyTraderTable(){
  try{ const t = (DB.data && DB.data.traders) || {}; Object.keys(t).forEach(n => { if (t[n] && Array.isArray(t[n].lvl) && t[n].lvl.length === 4){ TRADER_LVL[n] = t[n].lvl; TRADER_REP[n] = t[n].rep || []; } }); }catch(e){}
}
function llInfo(v){
  if (!v || !v.minTraderLevel || v.minTraderLevel <= 1) return {txt: '', lvl: 1};
  const t = TRADER_LVL[v.name], pl = t ? t[v.minTraderLevel - 1] : null;
  return {txt: ' LL' + v.minTraderLevel + (pl ? ' (≈L' + pl + ')' : ''), lvl: pl || 1};
}
function bestSeller(it){
  const offers = (it.buyFor || []).filter(o => o.vendor && o.vendor.name !== 'Flea Market');
  if (offers.length){ offers.sort((a, b) => a.priceRUB - b.priceRUB); const o = offers[0]; return o.vendor.name + llInfo(o.vendor).txt + ' ' + fmt(o.priceRUB) + '₽'; }
  if (it.avg24hPrice) return 'flea ≈' + fmt(it.avg24hPrice) + '₽';
  return 'not sold — craft/barter/loot only';
}

/* ---- loaders: same names/shapes the page code has always used; now they just hand out the in-memory data ---- */
const _d = k => DB.load().then(d => d[k] || null).catch(() => null);
const loadAmmo = () => _d('ammo'), loadHideout = () => _d('hideout'), loadGuns = () => _d('guns'), loadGear = () => _d('gear'),
  loadPlates = () => _d('plates'), loadBossPics = () => _d('mobs'), loadCrafts = () => _d('crafts'), loadBarters = () => _d('barters'),
  loadLoot = () => _d('loot'), loadGoons = () => _d('goons');
const loadTasks = () => DB.load().then(d => { S.tasks = d.tasks || []; return S.tasks; }).catch(() => { S.tasks = S.tasks || []; return S.tasks; });
const loadMapData = cfg => DB.load().then(d => (d.maps || {})[cfg.id] || null);

/* ---- item lookups (≈5,000 items; fetched once on first use) ---- */
function idxItem(x){
  return {name: x.n, shortName: x.sn, description: x.d || '', iconLink: x.id ? 'https://assets.tarkov.dev/' + x.id + '-icon.webp' : null,
    avg24hPrice: x.p || null, wikiLink: wikiUrl(x.n), category: {name: x.c || ''}, buyFor: x.bf || [], noFlea: !!x.nf, size: x.sz || [1, 1], types: x.t || [],
    spawnsOn: x.lm || null, sellTo: x.st || null, basePrice: x.bp || 0,
    properties: x.m ? {ergonomics: x.m[0], recoilModifier: x.m[1]} : {}};
}
const itemCache = new Map();
async function itemSearch(q, limit){
  const Q = (q || '').toLowerCase().trim();
  const ck = Q + '|' + (limit || 6);
  if (itemCache.has(ck)) return itemCache.get(ck);
  const idx = await DB.loadItems();
  const out = idx.map(x => [Math.min(fzScore(x.n, Q), fzScore(x.sn || '', Q)), x]).filter(a => a[0] < 9)
    .sort((a, b) => a[0] - b[0] || (b[1].p || 0) - (a[1].p || 0)).slice(0, limit || 6).map(a => idxItem(a[1]));
  itemCache.set(ck, out); return out;
}
/* resolve many exact item names at once (builds page) → {name: item|null} */
async function batchItems(names){
  await DB.loadItems();
  const out = {};
  (names || []).forEach(n => { if (!n) return; const x = DB.itemByName(n); out[n] = x ? idxItem(x) : null; });
  return out;
}
/* which plates fit an armor/rig: exact → contains → fuzzy */
async function plateSlots(q){
  const d = await DB.load().catch(() => null); const tbl = d && d.slots; if (!tbl) return null;
  const names = Object.keys(tbl), Q = (q || '').toLowerCase();
  const hit = names.find(n => n.toLowerCase() === Q) || names.find(n => n.toLowerCase().includes(Q)) || names.find(n => fz(n, q));
  return hit ? {name: hit, properties: {armorSlots: tbl[hit]}} : null;
}
/* container cell helpers */
function fitsCell(gr, w, h){ return (gr || []).some(([gw, gh]) => (gw >= w && gh >= h) || (gw >= h && gh >= w)); }
function gridSum(gr){
  if (!gr || !gr.length) return '';
  const m = {}; gr.forEach(([w, h]) => { const k = Math.min(w, h) + '×' + Math.max(w, h); m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).sort((a, b) => { const [aw, ah] = a[0].split('×').map(Number), [bw, bh] = b[0].split('×').map(Number); return (bw * bh) - (aw * ah); }).map(([k, c]) => c + '× ' + k).join(' · ');
}
const pickGun = (list, q) => { q = (q || '').toLowerCase(); return q ? (list || []).find(g => ((g.n || '') + ' ' + (g.sn || '')).toLowerCase().includes(q)) || null : null; };
const penCol = p => p >= 50 ? '#4ade80' : p >= 40 ? '#a3e635' : p >= 30 ? '#facc15' : '#f87171';
const mapOfNorm = n => { const m = MAPS.find(x => x.norms.includes(n)); return m ? {id: m.id, label: m.label} : null; };

/* ================= ROUTER =================
   Hash routes so Back/Forward and bookmarks work:  #/map/customs · #/missions · #/ammo · …
   A page = {id, label, icon, order, render(root, args), leave()}. render() fills `root` (the #view element). */
T.pages = {};
T.registerPage = def => { T.pages[def.id] = def; };
T.route = {page: null, args: []};
T.go = function(hash){ if (location.hash === hash) T._route(); else location.hash = hash; };
T.href = (page, ...args) => '#/' + [page, ...args].map(encodeURIComponent).join('/');
T._route = function(){
  let parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (!parts.length || !T.pages[parts[0]]) parts = ['map', LS.raw('tkm_last') || 'customs'];
  const def = T.pages[parts[0]], prev = T.pages[T.route.page];
  if (prev && prev !== def && prev.leave) try{ prev.leave(); }catch(e){ console.error(e); }
  T.route = {page: def.id, args: parts.slice(1)};
  document.body.dataset.page = def.id;
  document.querySelectorAll('#nav .nt').forEach(n => n.classList.toggle('on', n.dataset.p === def.id));
  const view = document.getElementById('view');
  if (prev !== def){ view.innerHTML = ''; view.scrollTop = 0; }
  try{ def.render(view, parts.slice(1), prev === def); }
  catch(e){ console.error(e); view.innerHTML = ''; view.appendChild(errorBox('This page hit an error while drawing.', e)); }
  document.title = (def.label || 'Tarkov') + ' · Tarkov Tactical Maps';
};
function errorBox(msg, e){
  return el('div', {class: 'errbox'}, '<b>' + esc(msg) + '</b><br><span>' + esc(e && e.message || e || '') + '</span><br><button class="btn" onclick="location.reload()">Reload the app</button>');
}
/* helper for pages: a scrolling full-screen page shell with a title + optional filter box */
T.pageShell = function(root, title, sub){
  root.innerHTML = '';
  const wrap = el('div', {class: 'pwrap'});
  wrap.innerHTML = '<div class="phead"><h1>' + title + '</h1>' + (sub ? '<div class="psub">' + sub + '</div>' : '') + '</div>';
  root.appendChild(wrap);
  return wrap;
};

/* ================= DETAIL DRAWER (shared by every page) =================
   map.js wraps this with marker highlighting; pages can call openDetail({cat,name,sub,body}) directly. */
T.detail = {
  open(m){
    const d = document.getElementById('detail'); if (!d) return;
    document.getElementById('dcat').textContent = (m.catLabel || (typeof CATS !== 'undefined' && CATS[m.cat] && CATS[m.cat].label) || m.cat || '').toUpperCase();
    document.getElementById('dtitle').textContent = m.name || '';
    document.getElementById('dbody').innerHTML = (m.sub ? '<p class="dsub">' + m.sub + '</p>' : '') + (m.body || '');
    d.classList.toggle('wide', !!m.wide); d.classList.add('open'); d.scrollTop = 0;
    T.emit('detail-open', m);
  },
  close(){ const d = document.getElementById('detail'); if (d){ d.classList.remove('open'); d.classList.remove('wide'); } T.emit('detail-close'); }
};

/* ================= GLOBAL SEARCH =================
   One box, every page. Providers return [{g: group label, s: score (lower = better), ic, color, t: title, sub, run()}].
   Sync providers answer instantly; async ones (items) append when ready. */
T.search = {providers: [], asyncProviders: []};
T.search.add = (fn, isAsync) => { (isAsync ? T.search.asyncProviders : T.search.providers).push(fn); };
const GROUP_ORDER = ['Maps', 'Pages', 'On this map', 'Missions', 'Extracts', 'Keys & locked doors', 'Bosses', 'Places', 'Guides', 'Items', 'Hideout'];
function searchRun(q){
  const box = document.getElementById('sres'); if (!box) return;
  const Q = q.trim();
  if (Q.length < 2){ box.style.display = 'none'; box.innerHTML = ''; return; }
  let res = [];
  T.search.providers.forEach(p => { try{ res = res.concat(p(Q) || []); }catch(e){ console.error(e); } });
  const token = searchRun._tok = Math.random();
  const paint = () => {
    const groups = {};
    res.forEach(r => { (groups[r.g] = groups[r.g] || []).push(r); });
    box.innerHTML = '';
    const names = Object.keys(groups).sort((a, b) => (GROUP_ORDER.indexOf(a) + 99) % 99 - (GROUP_ORDER.indexOf(b) + 99) % 99);
    let n = 0;
    names.forEach(g => {
      const list = groups[g].sort((a, b) => a.s - b.s).slice(0, g === 'Items' ? 6 : 5);
      box.appendChild(el('div', {class: 'gh'}, esc(g)));
      list.forEach(r => {
        const d = el('div', {class: 'item sr'});
        d.innerHTML = (r.img ? '<img class="iico" src="' + r.img + '" loading="lazy">' : '<span class="ic" style="background:' + (r.color || '#6b7a90') + '">' + (r.ic || '●') + '</span>') + '<span class="t"><b>' + r.t + '</b><small>' + (r.sub || '') + '</small></span>';
        d.onclick = () => { searchClose(); try{ r.run(); }catch(e){ console.error(e); } };
        box.appendChild(d); n++;
      });
    });
    if (!n) box.innerHTML = '<div class="gh">No matches</div><div class="sr-none">Nothing matched “' + esc(Q) + '”. Try fewer letters — search is typo-tolerant and covers maps, missions, extracts, keys, bosses, places and every item.</div>';
    box.style.display = 'block';
    searchRun._sel = -1;
  };
  paint();
  T.search.asyncProviders.forEach(p => { Promise.resolve().then(() => p(Q)).then(more => { if (searchRun._tok !== token || !more || !more.length) return; res = res.concat(more); paint(); }).catch(() => {}); });
}
function searchClose(){ const b = document.getElementById('sres'), i = document.getElementById('gsearch'); if (b){ b.style.display = 'none'; } if (i){ i.value = ''; i.blur(); } }
function searchKey(e){
  const box = document.getElementById('sres'); const rows = box ? [...box.querySelectorAll('.sr')] : [];
  if (e.key === 'Escape'){ searchClose(); return; }
  if (!rows.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
    e.preventDefault();
    searchRun._sel = Math.max(0, Math.min(rows.length - 1, (searchRun._sel == null ? -1 : searchRun._sel) + (e.key === 'ArrowDown' ? 1 : -1)));
    rows.forEach((r, i) => r.classList.toggle('sel', i === searchRun._sel));
    rows[searchRun._sel].scrollIntoView({block: 'nearest'});
  }else if (e.key === 'Enter'){ e.preventDefault(); (rows[searchRun._sel >= 0 ? searchRun._sel : 0]).click(); }
}

/* built-in providers that need no other module */
T.search.add(q => MAPS.filter(m => fz(m.label + ' ' + m.id, q)).map(m => ({g: 'Maps', s: fzScore(m.label, q), ic: '🗺', color: '#c8aa6e', t: esc(m.label), sub: 'open this map', run: () => T.go(T.href('map', m.id))})));
T.search.add(q => Object.values(T.pages).filter(p => p.nav !== false && p.id !== 'map' && fz(p.label + ' ' + (p.keywords || ''), q)).map(p => ({g: 'Pages', s: fzScore(p.label, q), ic: p.icon || '▤', color: '#3c4436', t: esc(p.label), sub: p.desc || 'open page', run: () => T.go(T.href(p.id))})));
T.search.add(async q => {
  const its = await itemSearch(q, 6);
  return its.map((it, i) => ({g: 'Items', s: i, img: it.iconLink, t: esc(it.name), sub: esc(it.category.name || '') + (it.avg24hPrice ? ' · flea ≈' + fmt(it.avg24hPrice) + '₽' : '') + ' · ' + esc(bestSeller(it)), run: () => T.showItem(it)}));
}, true);

/* item card used by search + My Kit: description, prices, who sells it, where it spawns */
T.showItem = function(it){
  const spawn = it.spawnsOn ? Object.entries(it.spawnsOn).sort((a, b) => b[1] - a[1]).map(([id, c]) => { const m = MAPS.find(x => x.id === id); return '<span class="tool inl" onclick="T.mapItem(' + jsq(id) + ',' + jsq(it.name) + ')">' + esc(m ? m.label : id) + ' · ' + c + ' spot' + (c > 1 ? 's' : '') + '</span>'; }).join(' ') : '';
  const sk = (typeof SPECIAL_NOTES !== 'undefined') ? Object.keys(SPECIAL_NOTES).find(k => it.name.toLowerCase().includes(k.toLowerCase())) : null;
  const isKey = (it.types || []).includes('keys');
  T.detail.open({cat: 'loot', catLabel: it.category.name || 'Item', name: it.name, sub: esc(bestSeller(it)),
    body: (it.iconLink ? '<img class="iico big" src="' + it.iconLink + '">' : '') +
      (it.description ? '<p>' + esc(it.description) + '</p>' : '') +
      '<p><b>Flea:</b> ' + (it.noFlea ? '<span class="bad">cannot be listed on the flea market</span>' : (it.avg24hPrice ? '≈' + fmt(it.avg24hPrice) + '₽ (24 h average)' : 'no recent offers')) +
      (it.sellTo ? '<br><b>Best trader to sell to:</b> ' + esc(it.sellTo[0]) + ' ' + fmt(it.sellTo[1]) + '₽' : '') +
      ((it.buyFor || []).length ? '<br><b>Sold by:</b> ' + it.buyFor.map(o => esc(o.vendor.name) + llInfo(o.vendor).txt + ' (' + fmt(o.priceRUB) + '₽)').join(' · ') : '') + '</p>' +
      (spawn ? '<p><b>Known loose-loot spawn spots</b> (click to see them on the map):<br>' + spawn + '</p>' : '') +
      (isKey ? '<p><span class="tool inl" onclick="keyOpen(' + jsq(it.name) + ')">🚪 What does this key open?</span> <span class="tool inl" onclick="keyGet(' + jsq(it.name) + ')">💎 Where do I get it?</span></p>' : '') +
      (sk ? '<div class="kitline">' + SPECIAL_NOTES[sk] + '</div>' : '') +
      '<p><a href="' + it.wikiLink + '" target="_blank" rel="noopener">Wiki page (backup) ↗</a></p>'});
};

/* ================= SHELL ================= */
T.NAV = [];   /* filled from registered pages at boot */
function buildShell(){
  const nav = document.getElementById('nav'); nav.innerHTML = '';
  Object.values(T.pages).filter(p => p.nav !== false).sort((a, b) => (a.order || 50) - (b.order || 50)).forEach(p => {
    const a = el('a', {class: 'nt', href: T.href(p.id), data: {p: p.id}}, '<span class="ni">' + (p.icon || '') + '</span><span class="nl">' + esc(p.label) + '</span>');
    if (p.id === 'map') a.onclick = e => { e.preventDefault(); T.go(T.href('map', LS.raw('tkm_last') || 'customs')); };
    nav.appendChild(a);
  });
  const gs = document.getElementById('gsearch');
  gs.oninput = debounce(() => searchRun(gs.value), 90);
  gs.onkeydown = searchKey;
  gs.onfocus = () => { if (gs.value.trim().length >= 2) searchRun(gs.value); };
  document.addEventListener('mousedown', e => { if (!e.target.closest('#searchwrap')) { const b = document.getElementById('sres'); if (b) b.style.display = 'none'; } });
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || '')) || e.target.isContentEditable;
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')){ e.preventDefault(); gs.focus(); gs.select(); }
    else if (e.key === 'Escape' && !typing){ if (document.getElementById('detail').classList.contains('open')) (window.closeDetail || T.detail.close)(); }
  });
  /* mode switch */
  const ms = document.getElementById('modesw');
  const paintMode = () => ms.querySelectorAll('span').forEach(s => s.classList.toggle('on', s.dataset.m === S.mode));
  ms.querySelectorAll('span').forEach(s => s.onclick = () => {
    if (S.mode === s.dataset.m) return;
    S.mode = s.dataset.m; LS.set('tkm_mode', S.mode); paintMode();
    DB.data = null; DB._p = null; itemCache.clear();
    bootData(true);
  });
  paintMode();
  const li = document.getElementById('hdr-lvl'); li.value = S.lvl; li.onchange = () => setLevel(li.value);
  document.getElementById('dclose').onclick = () => (window.closeDetail || T.detail.close)();
  window.addEventListener('hashchange', T._route);
}
function paintDataChip(){
  const c = document.getElementById('datachip'); if (!c) return;
  const h = DB.ageHours();
  if (h == null){ c.textContent = 'no data'; c.className = 'dchip bad'; return; }
  c.textContent = (S.mode === 'pve' ? 'PvE' : 'PvP') + ' data · ' + (h < 1 ? '<1 h' : h < 48 ? h + ' h' : Math.round(h / 24) + ' d') + ' old';
  c.className = 'dchip' + (h > 36 ? ' old' : '');
  c.title = 'Game data is rebuilt from tarkov.dev every 6 hours. ' + DB.data.meta.tasks + ' tasks · ' + DB.data.meta.maps + ' maps · built ' + new Date(DB.data.meta.built).toLocaleString();
}
async function bootData(isSwitch){
  const ld = document.getElementById('bootload'); if (ld) ld.style.display = 'flex';
  try{
    await DB.load(S.mode);
    paintDataChip();
    if (ld) ld.style.display = 'none';
    const h = DB.ageHours();
    if (h != null && h > 36) note('warn', '<b>Game data is ' + Math.round(h / 24 * 10) / 10 + ' days old.</b> Why you see this: the automatic 6-hourly refresh from tarkov.dev has not produced a new file. Everything still works; prices may be out of date.', 12000);
    if (isSwitch) toast('Switched to ' + (S.mode === 'pve' ? 'PvE' : 'PvP') + ' data — boss chances and prices now match that mode.');
    T._route();
  }catch(e){
    if (ld) ld.style.display = 'none';
    paintDataChip();
    const local = location.protocol === 'file:';
    const view = document.getElementById('view'); view.innerHTML = '';
    view.appendChild(el('div', {class: 'errbox'}, local
      ? '<b>This copy was opened as a local file.</b><br><span>The app loads its game data from the website it is hosted on, so a downloaded copy cannot fetch it. Use the hosted link instead:</span><br><a class="btn primary" href="https://deycallmedabest.github.io/tarkov-maps/">Open the hosted app</a>'
      : '<b>Could not load the game data.</b><br><span>Why you see this: the data file did not download (' + esc(e && e.message || 'network error') + '). Usually a dropped connection. Your pins, routes and progress are safe.</span><br><button class="btn primary" onclick="location.reload()">Try again</button>'));
  }
}
T.boot = function(){
  window.addEventListener('error', ev => { try{ note('err', '<b>Something broke:</b> ' + esc(ev.message || 'script error') + '<br><small>' + esc((ev.filename || '').split('/').pop() + ':' + (ev.lineno || '')) + ' — the rest of the app should keep working. Reloading usually clears it.</small>', 15000); }catch(e){} });
  buildShell();
  bootData(false);
  if ('serviceWorker' in navigator && location.protocol === 'https:'){ try{ navigator.serviceWorker.register('sw.js'); }catch(e){} }
};
