"use strict";
/* map.js — the Map page (v2). Ported from v1's renderMap monolith and split into named steps.
   Loaded after curated.js + core.js, before tools.js / pages.js. All scripts share one global scope:
   names that other files call keep their v1 names (renderMap, openDetail, addMarker, …); everything private to this
   file is prefixed mp / lives in MPG.
   Data comes only from the in-memory game-data file (loadMapData / loadTasks) — no network calls of its own except
   map imagery (tiles / SVG art from assets.tarkov.dev). */

/* ============ CATEGORIES ============ */
const CATS = {
  extract: {label: "Extracts", color: "var(--extract)", tip: "PMC and shared extracts. Lettered green squares. Click one for exactly how to use it (keys, switches, flares, payment)."},
  scavx: {label: "Scav extracts", color: "var(--scavx)", tip: "Exits only usable when you play as a Scav."},
  transit: {label: "Transits", color: "var(--transit)", tip: "Doors that carry your raid on to another map. Not an extract: you still have to extract on the next map."},
  quest: {label: "Mission guides", color: "var(--quest)", tip: "Hand-written walkthrough markers for popular missions (stars)."},
  qapi: {label: "Mission objectives", color: "var(--qapi)", tip: "Yellow rings: the exact spot of every mission objective on this map, from the game data. Hidden for missions you ticked as done."},
  key: {label: "Keys & locks", color: "var(--key)", tip: "Every locked door and what key opens it, with the key's current price."},
  loot: {label: "Loot areas", color: "var(--loot)", tip: "Hand-picked high-value loot areas."},
  hazard: {label: "Hazards", color: "var(--hazard)", tip: "Minefields, sniper zones and artillery strike zones. Red outlines are deadly areas."},
  boss: {label: "Boss zones", color: "var(--boss)", tip: "Where each boss can spawn on this map, with the chance for your game mode (PvE or PvP)."},
  gun: {label: "Mounted guns", color: "var(--gun)", tip: "Stationary machine guns and grenade launchers."},
  spawn: {label: "PMC spawns", color: "var(--spawn)", tip: "Where PMCs start the raid. Click the one you spawned at to get directions."},
  land: {label: "Landmarks", color: "var(--land)", tip: "Big recognisable places to orient yourself."},
  lbl: {label: "Place names", color: "#a9bad2", tip: "Names of areas written on the map."},
  sw: {label: "Switches", color: "#2dd4bf", tip: "Power switches, levers and buttons (some extracts need them)."},
  cont: {label: "Containers", color: "#6b7a90", tip: "Every lootable container and hidden stash. Many dots: turn on only when you need it."},
  looseloot: {label: "Loose loot", color: "#d8b4fe", tip: "Spots where specific items can spawn lying in the open. Click a dot to see which items."},
  gem: {label: "Notable loot", color: "#f0abfc", tip: "Researched spawns of rare or valuable items and keys."},
  btr: {label: "BTR stops", color: "#94a3b8", tip: "Where the BTR armoured taxi stops (maps that have one)."},
  pin: {label: "My pins", color: "var(--pin)", tip: "Notes you (and your squad) dropped on the map."}
};
const DEF_ON = {extract: 1, scavx: 0, transit: 1, quest: 1, qapi: 1, key: 1, loot: 1, hazard: 1, boss: 1, gun: 1, spawn: 0, land: 1, lbl: 1, sw: 1, cont: 0, looseloot: 0, gem: 1, btr: 0, pin: 1};
const colorOf = c => ({extract: "#4ade80", scavx: "#7dd3fc", transit: "#a78bfa", quest: "#fbbf24", qapi: "#fde047", key: "#22d3ee", loot: "#fb923c", hazard: "#f87171", boss: "#ef4444", gun: "#facc15", spawn: "#e2e8f0", land: "#f472b6", lbl: "#a9bad2", sw: "#2dd4bf", cont: "#6b7a90", looseloot: "#d8b4fe", gem: "#f0abfc", btr: "#94a3b8", pin: "#ffffff"})[c];
window.CATS = CATS; window.DEF_ON = DEF_ON; window.colorOf = colorOf;   /* core.js looks these up on window */
function layerState(){ const o = LS.get('tkm_layers', {}); return (o && typeof o === 'object') ? o : {}; }
function saveLayerState(o){ LS.set('tkm_layers', o); }

/* file-private state */
const MPG = {tok: 0, drawn: null, floor: null, redrawT: null, secState: {}, filter: '', svgP: {}, idx: null, pend: {}, itemHi: null, noData: null, canvas: null, setFloor: null};
const mpActive = () => T.route.page === 'map' && !!S.leaf && !!document.getElementById('map');
const mpCfg = id => MAPS.find(m => m.id === id) || MAPS.find(m => m.id === 'customs') || MAPS[0];
const mpRouteId = () => mpCfg((T.route.args && T.route.args[0]) || LS.raw('tkm_last') || 'customs').id;
const mpMyName = () => (S.squad && typeof myName === 'function') ? myName() : S.name;
function mpPinsChanged(){ savePins(); if (S.squad && typeof squadSync === 'function'){ try{ squadSync(true); }catch(e){ console.warn(e); } } }
function mpRedraw(){ if (mpActive() && S.cfg) return mpDrawSafe(S.cfg.id, true); }
function mpRedrawSoon(){ clearTimeout(MPG.redrawT); MPG.redrawT = setTimeout(() => { if (mpActive()) mpRedraw(); }, 40); }
const mpTool = (html, onclick) => '<div class="tool inl" onclick="' + onclick + '">' + html + '</div>';

/* ============ DONE MARKS / EXTRACT FOCUS / CROSS-MAP JUMPS ============ */
function doneKey(m){ return m.cat + '|' + m.name + '|' + (m._ll ? Math.round(m._ll[1]) + ',' + Math.round(m._ll[0]) : ''); }
/* ---- extract focus: click an extract → mission-style markers on its switches + path ---- */
const EXR = {rings: [], line: null, on: false};
function mpDimAll(op){
  Object.values(S.groups || {}).forEach(g => g && g.eachLayer && g.eachLayer(m => { if (m.setOpacity) m.setOpacity(op == null ? (m._op || 1) : op); }));
}
function clearExFocus(){
  try{ EXR.rings.forEach(r => S.leaf && S.leaf.removeLayer(r)); if (EXR.line && S.leaf) S.leaf.removeLayer(EXR.line); }catch(e){}
  EXR.rings = []; EXR.line = null; EXR.on = false;
  mpDimAll(null);
  const fb = document.getElementById('focusbar'); if (fb && !S.focus && !MPG.itemHi) fb.style.display = 'none';
}
/* jump to another map AND select a marker there — it gets the pulsing ring via openDetail */
function gotoMarker(mapId, q){
  S.pendingHi = (q || '').toLowerCase();
  if (mpActive() && S.cfg && S.cfg.id === mapId) hiPending(); else renderMap(mapId);
}
function hiPending(){
  if (!S.pendingHi) return;
  const q = S.pendingHi; S.pendingHi = null;
  const all = Object.values(S.items || {}).flat().filter(x => x && x._ll);
  const m = all.find(x => (x.name || '').toLowerCase() === q) || all.find(x => ((x.name || '') + ' ' + (x.sub || '')).toLowerCase().includes(q));
  if (!m || !S.leaf) return;
  mpLayerSet(m.cat, true, false);   /* the marker may sit in a layer that is switched off */
  try{ S.leaf.setView(m._ll, Math.min(S.cfg.mxz - 0.5, 4.5)); }catch(e){}
  openDetail(m);
}

/* ============ KEY NAVIGATION ============ */
function keyTokens(n){
  n = (n || '').toLowerCase().replace(/\(key\)/g, '').replace(/ key\b.*/, '').replace(/ keycard\b.*/, '');
  const stop = {the: 1, room: 1, spawn: 1, guaranteed: 1, and: 1, with: 1};
  const words = n.split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !stop[w]).sort((a, b) => b.length - a.length);
  return {prefix: n.trim(), words};
}
function keyMsg(t){
  const d = document.getElementById('detail'), db = document.getElementById('dbody');
  if (d && db && d.classList.contains('open')) db.insertAdjacentHTML('afterbegin', `<div class="kitline" style="margin-bottom:8px">${t}</div>`);
  else note('info', t, 12000);
}
function keyScore(tk, n){
  n = (n || '').toLowerCase(); let s = 0;
  if (tk.prefix && n.includes(tk.prefix)) s += 10;
  tk.words.forEach(w => { if (n.includes(w)) s += (/^\d+$/.test(w) ? 3 : 1); }); /* numbers (303, 209…) are the distinctive part of key names */
  return s;
}
function keyBest(tk, cands, nameOf){
  let best = null, bs = 0;
  cands.forEach(c => { const s = keyScore(tk, nameOf(c)); if (s > bs){ bs = s; best = c; } });
  return best;
}
function keyGet(kn){
  const tk = keyTokens(kn);
  const cand = (CURATED || []).filter(c => (c.cat === 'gem' && /key|keycard/i.test(c.name)) || /spawn/i.test(c.name || ''));
  const hit = keyBest(tk, cand, c => c.name);
  if (hit){ closeDetail(); gotoMarker(hit.map, hit.name); return; }
  keyMsg('No researched spawn pin for this key yet — general sources: jackets, drawers, scav pockets and bags, or the flea (live price above). Ask me to research this key and I\'ll pin its exact spawn like the Overseer key.');
}
function keyOpen(kn){
  const tk = keyTokens(kn);
  const cHit = keyBest(tk, (CURATED || []).filter(c => c.cat === 'key' && !/spawn/i.test(c.name)), c => c.name);
  let lockHit = null, lockMap = null;
  for (const mp of MAPS){
    const d = DB.map(mp.id);
    const l = keyBest(tk, ((d && d.locks) || []).filter(l => l.key && l.key.name), l => l.key.name);
    if (l && (!lockHit || keyScore(tk, l.key.name) > keyScore(tk, lockHit.key.name))){ lockHit = l; lockMap = mp.id; }
  }
  /* prefer the live lock if it scores at least as well as the curated door */
  if (lockHit && (!cHit || keyScore(tk, lockHit.key.name) >= keyScore(tk, cHit.name))){ closeDetail(); gotoMarker(lockMap, lockHit.key.name); return; }
  if (cHit){ closeDetail(); gotoMarker(cHit.map, cHit.name); return; }
  keyMsg('Couldn\'t find this key\'s door on any map — the door isn\'t in the lock data (a few keys are quest-only or open unmarked rooms).');
}
function extractFocus(name){
  clearExFocus(); closeDetail();
  const ex = (S.lastExtracts || []).find(e => e.name === name);
  if (!ex || !S.leaf) return;
  EXR.on = true;
  const sw = [...(ex.switches || [])].filter(s => s && s.position).reverse(); /* data lists extract-button first; reversed = the order you actually press them */
  const pts = [...sw.map(s => [s.position.z, s.position.x]), ex.ll];
  mpDimAll(0.18);
  pts.forEach((ll, i) => {
    const last = i === pts.length - 1;
    const r = L.marker(ll, {icon: L.divIcon({className: '', html: `<div class="exring">${last ? '🚪' : '⚡' + (i + 1)}</div><div class="mklab" style="left:30px;top:6px">${last ? esc(name) : esc(sw[i].name || 'switch')}</div>`, iconSize: [38, 38], iconAnchor: [19, 19]}), interactive: false, zIndexOffset: 1900});
    r.addTo(S.leaf); EXR.rings.push(r);
  });
  if (pts.length > 1) EXR.line = L.polyline(pts, {color: '#fbbf24', weight: 3, dashArray: '7 9', opacity: .9}).addTo(S.leaf);
  const fb = document.getElementById('focusbar');
  if (fb){
    fb.innerHTML = `🚪 <b>${esc(name)}</b> — ${sw.length ? sw.map((s, i) => '⚡' + (i + 1) + ' ' + esc(s.name || 'switch')).join(' → ') + ' → extract' : 'no switches needed, just reach it'} <u onclick="clearExFocus()">✕ clear</u>`;
    fb.style.display = 'block';
  }
  try{ S.leaf.fitBounds(L.latLngBounds(pts).pad(0.4)); }catch(e){}
}

/* ============ TASK INFO ============ */
function taskReqHTML(t){
  const bits = [];
  if (t.minPlayerLevel) bits.push('player level <b>' + t.minPlayerLevel + '</b>');
  if (t.ll) bits.push((t.trader ? t.trader.name : 'trader') + ' loyalty <b>LL' + t.ll + '</b>' + (TRADER_LVL[t.trader && t.trader.name] ? ' (≈ level ' + TRADER_LVL[t.trader.name][t.ll - 1] + ')' : ''));
  if (t.req && t.req.length) bits.push('finish first: ' + t.req.map(n => '<u style="cursor:pointer" onclick="taskByName(' + jsq(n) + ')">' + esc(n) + '</u>').join(', '));
  if (t.faction) bits.push('<b>' + esc(t.faction) + '</b> only');
  let h = bits.length ? '<p style="color:#a9bad2;margin-bottom:6px"><b>Unlocks when:</b> ' + bits.join(' · ') + '</p>' : '';
  const flags = [];
  if (t.kappa) flags.push('<span style="color:#f0abfc">★ needed for Kappa</span>');
  if (t.lk) flags.push('<span style="color:#7dd3fc">⚡ needed for Lightkeeper</span>');
  if (t.canFail) flags.push('<span style="color:#fca5a5" title="This task has a fail condition in the game data — read the objectives before you start it.">⚠ can be failed</span>');
  if (t.xp) flags.push(fmt(t.xp) + ' XP');
  if (t.keys && t.keys.length) flags.push('🔑 keys: ' + t.keys.map(k => '<u style="cursor:pointer" onclick="keyOpen(' + jsq(k) + ')">' + esc(k) + '</u>').join(', '));
  if (flags.length) h += '<p style="margin-bottom:8px">' + flags.join(' · ') + '</p>';
  return h;
}
function taskByName(n){ const t = (S.tasks || []).find(x => x.name === n); if (t) showTaskInfo(t); }
function mpRewardsHTML(t){
  const r = t.rw; if (!r) return '';
  const rows = [];
  if ((r.rep || []).length) rows.push('<b>Trader rep:</b> ' + r.rep.map(([n, v]) => esc(n) + ' <b style="color:' + (v < 0 ? '#fca5a5' : '#8fdc9b') + '">' + (v > 0 ? '+' : '') + v + '</b>').join(' · '));
  if ((r.items || []).length) rows.push('<b>Items:</b> ' + r.items.map(([n, c]) => esc(n) + (c > 1 ? ' ×' + Number(c).toLocaleString('en-US') : '')).join(' · '));
  if ((r.offers || []).length) rows.push('<b>Unlocks trader offers:</b> ' + r.offers.map(([it, tr, ll]) => esc(it) + ' <span style="color:#a9bad2">(' + esc(tr || '?') + (ll ? ' LL' + ll : '') + ')</span>').join(' · '));
  if ((r.traders || []).length) rows.push('<b>Unlocks trader:</b> ' + r.traders.map(esc).join(', '));
  if ((r.maps || []).length) rows.push('<b>Unlocks map:</b> ' + r.maps.map(n => { const m = mapOfNorm(n); return esc(m ? m.label : n); }).join(', '));
  return rows.length ? '<div class="kitline"><b>🎁 Rewards</b><br>' + rows.join('<br>') + '</div>' : '';
}
function taskInfoHTML(t){
  let h = taskReqHTML(t);
  (t.objectives || []).forEach(o => {
    if (!o.description && !o.item && !o.qitem) return;
    const extra = [];
    if (o.optional) extra.push('<i style="color:#8b98ab">optional</i>');
    if (o.type === 'shoot' && o.count) extra.push('×' + o.count + (o.targets && o.targets.length && o.targets[0] !== 'Any' ? ' ' + o.targets.join('/') : ''));
    if (o.dist) extra.push('from ' + o.dist.replace('>=', '≥ ').replace('<=', '≤ '));
    if (o.weapons && o.weapons.length) extra.push('with ' + o.weapons.join(' / '));
    h += '<p style="margin-bottom:4px">• ' + (o.description || o.type || '') + (extra.length ? ' <span style="color:#a9bad2">(' + extra.join(' · ') + ')</span>' : '') + '</p>';
    if (o.item){
      h += `<div style="display:flex;align-items:center;gap:8px;margin:2px 0 8px 12px">${o.item.iconLink ? `<img class="iico" src="${o.item.iconLink}" loading="lazy">` : ''}<span><b>${o.item.name}</b>${o.alts > 1 ? ' <span style="color:#a9bad2">or any of ' + (o.alts - 1) + ' other accepted items</span>' : ''}${o.count ? ' ×' + o.count : ''}<br>${o.foundInRaid ? '<b style="color:#fbbf24">⭐ FOUND IN RAID required</b> — must be looted in raid & extracted, flea-bought won\'t count' : '<span style="color:#8fdc9b">no FIR needed — buying works</span>'}</span></div>`;
    }else if (o.qitem){
      h += `<div style="display:flex;align-items:center;gap:8px;margin:2px 0 8px 12px">${o.qitem.iconLink ? `<img class="iico" src="${o.qitem.iconLink}" loading="lazy">` : ''}<span><b>${o.qitem.name}</b> <span style="color:#a9bad2">— quest item, spawns only in raid at the marked spot(s)</span></span></div>`;
    }
  });
  h += mpRewardsHTML(t);
  return h || '<p>No detailed objective data.</p>';
}
/* normalizedNames of the maps where a task has marked zones */
function mpTaskNorms(t){
  const per = {};
  (t.objectives || []).forEach(o => {
    (o.zones || []).forEach(z => { if (z.map && z.position) per[z.map.normalizedName] = 1; });
    (o.possibleLocations || []).forEach(pl => { if (pl.map && (pl.positions || []).length) per[pl.map.normalizedName] = 1; });
  });
  return Object.keys(per);
}
function showTaskInfo(t){
  if (!t) return;
  const wiki = t.wiki || wikiUrl(t.name);
  const seen = {}, jumps = mpTaskNorms(t).map(mapOfNorm).filter(m => m && !seen[m.id] && (seen[m.id] = 1))
    .map(m => mpTool('🎯 Show on ' + esc(m.label), 'focusOnMap(' + jsq(m.id) + ',' + jsq(missionOf(t.name)) + ')')).join(' ');
  openDetail({cat: 'quest', name: t.name, sub: (t.trader ? t.trader.name : '') + (t.minPlayerLevel ? ' · unlocks at level ' + t.minPlayerLevel : ''),
    body: taskInfoHTML(t) + (jumps ? '<p>' + jumps + '</p>' : '') + `<p><a href="${wiki}" target="_blank" rel="noopener">Full wiki guide ↗</a></p>`});
}

/* ============ MISSION FOCUS ============ */
/* Focus is LOCKED until the player exits it on purpose (the ✕ in the yellow bar or "Exit mission focus" in the panel).
   It survives map switches, page changes, redraws and reloads (saved as tkm_focus). Nothing else may clear it. */
function mpSaveFocus(){ if (S.focus && S.focus.length) LS.set('tkm_focus', S.focus); else LS.del('tkm_focus'); }
function setFocus(mission){ S.focus = mission ? [mission] : null; S.guide = null; S.guideStart = null; mpSaveFocus(); if (S.cfg) return renderMap(S.cfg.id, true); }
function toggleFocus(mission){
  if (!S.focus) S.focus = [mission];
  else{
    const i = S.focus.indexOf(mission);
    if (i >= 0){ if (S.focus.length > 1) S.focus.splice(i, 1); else { toast('That is the only focused mission — use ✕ Exit mission focus to leave focus.'); return; } }
    else S.focus.push(mission);
  }
  S.guide = null; mpSaveFocus(); if (S.cfg) return renderMap(S.cfg.id, true);
}
function inFocus(name){ return !!(S.focus && S.focus.includes(missionOf(name))); }
function focusOnMap(mapId, mission){ S.focus = [mission]; S.guide = null; S.guideStart = null; mpSaveFocus(); closeDetail(); return renderMap(mapId, false); }
function drawGuide(startLL){
  if (!S.focus || !S.focusPts.length || !S.leaf) return;
  S.guideStart = {map: S.cfg && S.cfg.id, ll: startLL};   /* remembered so the route is redrawn after any refresh */
  if (S.guide){ S.leaf.removeLayer(S.guide); S.guide = null; }
  const pts = S.focusPts.map(p => Array.isArray(p) ? {ll: p, name: 'Objective'} : p);
  const path = [{ll: startLL, name: 'Your spawn'}];
  let cur = startLL;
  const rem = [...pts];
  while (rem.length){
    let bi = 0, bd = 1e12;
    rem.forEach((p, i) => { const d = Math.hypot(p.ll[0] - cur[0], p.ll[1] - cur[1]); if (d < bd){ bd = d; bi = i; } });
    const nx = rem.splice(bi, 1)[0]; path.push(nx); cur = nx.ll;
  }
  if (S.focusExits.length){
    let be = S.focusExits[0], bd = 1e12, bn = 'Exit';
    S.focusExits.forEach(e => { const xl = Array.isArray(e) ? e : e.ll; const d = Math.hypot(xl[0] - cur[0], xl[1] - cur[1]); if (d < bd){ bd = d; be = xl; bn = (e.name || 'Nearest exit'); } });
    path.push({ll: Array.isArray(be) ? be : be.ll, name: bn});
  }
  let dist = 0; const legs = [];
  for (let i = 1; i < path.length; i++){
    const d = Math.hypot(path[i].ll[0] - path[i - 1].ll[0], path[i].ll[1] - path[i - 1].ll[1]);
    dist += d;
    legs.push(`<b>${i}.</b> ${String(path[i].name).replace(/ \(.*?\)| —.*$/g, '').slice(0, 30)} <span style="opacity:.7">(${d.toFixed(0)}m)</span>`);
  }
  S.guide = L.layerGroup();
  const lls = path.map(p => L.latLng(p.ll[0], p.ll[1]));
  L.polyline(lls, {color: '#fbbf24', weight: 4, opacity: .9, dashArray: '10 8'}).addTo(S.guide);
  lls.forEach((p, i) => { if (i > 0 && i < lls.length - 1) L.circleMarker(p, {radius: 9, color: '#0b0e13', weight: 2, fillColor: '#fbbf24', fillOpacity: .95}).addTo(S.guide); });
  S.guide.addTo(S.leaf);
  const fb = document.getElementById('focusbar');
  if (fb){ fb.innerHTML = `🎯 <b>${S.focus.join(' + ')}</b> · <b>${dist.toFixed(0)} m</b> (~${Math.ceil(dist / 6.5)}s sprint)<br><span style="font-size:11.5px">${legs.join(' → ')}</span><br><span style="font-size:11px;opacity:.8">Lines show direction &amp; order — follow roads/cover between points. Click each ★ for dangers at that step.</span> <u onclick="setFocus(null)">✕ exit focus</u>`; fb.style.display = 'block'; }
}

/* ============ CRS ============ */
function makeCRS(cfg){
  const th = (cfg.rot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return L.extend({}, L.CRS.Simple, {
    transformation: new L.Transformation(cfg.t[0], cfg.t[1], -cfg.t[2], cfg.t[3]),
    projection: {
      project: ll => { const x = ll.lng, y = ll.lat; return L.point(x * c - y * s, x * s + y * c); },
      unproject: pt => { const rx = pt.x, ry = pt.y; return L.latLng(-rx * s + ry * c, rx * c + ry * s); },
      bounds: L.bounds([-4000, -4000], [4000, 4000])
    }
  });
}
function contType(n){
  const s = (n || '').toLowerCase();
  if (s.includes('cache') || s.includes('buried')) return ['Hidden stashes', '#4ade80'];
  if (s.includes('safe') || s.includes('register')) return ['Safes & registers', '#c8aa6e'];
  if (s.includes('weapon') || s.includes('gun')) return ['Weapon boxes', '#f87171'];
  if (s.includes('med')) return ['Medical', '#38bdf8'];
  if (s.includes('pc ') || s === 'pc block' || s.includes('computer')) return ['PC blocks', '#a78bfa'];
  if (s.includes('grenade') || s.includes('ammo')) return ['Grenades & ammo', '#fb923c'];
  if (s.includes('toolbox') || s.includes('technical') || s.includes('tool')) return ['Toolboxes & tech', '#facc15'];
  if (s.includes('dead') || s.includes('body') || s.includes('corpse')) return ['Bodies', '#8b98ab'];
  if (s.includes('jacket')) return ['Jackets', '#7dd3fc'];
  if (s.includes('duffle') || s.includes(' bag')) return ['Duffle bags', '#e2e8f0'];
  if (s.includes('drawer')) return ['Drawers', '#9ca3af'];
  return ['Crates & misc', '#6b7a90'];
}
/* ============ SPAWN CLUSTERING ============ */
function clusterSpawns(spawns){
  const pts = spawns.filter(s => s.categories && s.categories.includes('player') && s.sides && (s.sides.includes('pmc') || s.sides.includes('all'))).map(s => s.position);
  const cl = [];
  pts.forEach(p => {
    const c = cl.find(c => Math.hypot(c.x - p.x, c.z - p.z) < 25);
    if (c){ c.n++; c.x = (c.x * (c.n - 1) + p.x) / c.n; c.z = (c.z * (c.n - 1) + p.z) / c.n; }
    else cl.push({x: p.x, z: p.z, n: 1});
  });
  return cl;
}

/* ============ MARKERS / SIDEBAR SECTIONS / DETAIL ============ */
function icon(cls, size, bg, inner){ return L.divIcon({className: '', html: `<div class="${cls}" style="width:${size}px;height:${size}px;background:${bg};position:relative">${inner}</div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2]}); }
function addMarker(cat, ll, name, sub, body, opts){
  const o = opts || {};
  let ic;
  if (o.badge) ic = icon('mk sq', 26, colorOf(cat) || '#fbbf24', `${o.badge}<div class="mklab">${name}</div>`);
  else if (cat === 'quest') ic = icon('mk star', 22, 'none', '★');
  else if (cat === 'qapi') ic = icon('mk qz', 18, 'none', '◎');
  else if (cat === 'hazard') ic = icon('mk tri', 22, 'none', o.skull ? '☠' : (o.glyph || '⚠'));
  else if (cat === 'spawn') ic = icon('mk sp', S.focus ? 24 : 16, colorOf(cat), o.num || '');
  else if (cat === 'land') ic = icon('mk dm', 15, colorOf(cat), '<span></span>');
  else if (cat === 'pin') ic = icon('mk pin', 24, 'none', '📍');
  else if (cat === 'boss') ic = icon('mk sq mkboss', 24, colorOf(cat), `☠<div class="mklab" style="color:#fecaca">${name}</div>`);
  else if (cat === 'btr') ic = icon('mk sq', 20, colorOf(cat), 'B');
  else if (cat === 'extract' || cat === 'scavx' || cat === 'transit'){
    const bg = o.vex ? '#f59e0b' : (o.coop ? '#38bdf8' : colorOf(cat));
    const lab = cat === 'extract' ? name : (cat === 'transit' ? name.replace(/^Transit to /i, '⇄ ') : '');
    ic = icon('mk sq', 22, bg, (cat === 'transit' ? '⇄' : (o.glyph || 'E')) + (lab ? `<div class="mklab"${cat === 'transit' ? ' style="color:#d8ccff"' : ''}>${lab}</div>` : ''));
  }
  else ic = icon('mk em', 22, 'none', cat === 'gun' ? '🔫' : (cat === 'key' ? '🔑' : (cat === 'sw' ? '⚡' : (cat === 'gem' ? '💎' : '💰'))));
  const mk = L.marker(ll, {icon: ic});
  const rec = {cat, name, sub, body, _ll: ll, _mk: mk};
  if (o.pinIdx !== undefined) rec._pin = o.pinIdx;
  if (o.pinId) rec._pinId = o.pinId;
  if (o.glyph) rec.glyph = o.glyph;
  mk._op = S.done.has(doneKey(rec)) ? 0.3 : 1;
  if (mk._op < 1) mk.setOpacity(mk._op);
  mk.on('click', () => { if (S.focus && cat === 'spawn'){ drawGuide(ll); return; } openDetail(rec); });
  if (S.groups && S.groups[cat]) mk.addTo(S.groups[cat]);
  return rec;
}
/* a collapsible sidebar section that remembers whether the player opened/closed it across redraws */
function mpSec(key, title, open, bodyHTML){
  const s = el('div', {class: 'sec'}); s.dataset.k = key;
  const st = MPG.secState[key];
  s.classList.toggle('closed', st === undefined ? !open : st);
  s.innerHTML = `<h2>${title}</h2><div class="body">${bodyHTML || ''}</div>`;
  s.querySelector('h2').onclick = () => { MPG.secState[key] = s.classList.toggle('closed'); mpSecFill(s); };
  return s;
}
/* heavy lists are only built when their section is first opened */
function mpLazy(s, fill){ s._fill = fill; mpSecFill(s); return s; }
function mpSecFill(s){ if (s._fill && !s.classList.contains('closed')){ const f = s._fill; s._fill = null; try{ f(s.querySelector('.body')); }catch(e){ console.error(e); } mpApplyFilter(); } }
function mpOpenSec(key){ const s = document.querySelector('#side .sec[data-k="' + key + '"]'); if (s){ s.classList.remove('closed'); MPG.secState[key] = false; mpSecFill(s); } return s; }
function mpItemRow(m){
  const d = el('div', {class: 'item'}); d.dataset.n = ((m.name || '') + ' ' + (m.sub || '')).toLowerCase();
  d.innerHTML = `<span class="ic" style="background:${colorOf(m.cat)}">${m.cat === 'quest' ? '★' : (m.cat === 'qapi' ? '◎' : (m.cat === 'hazard' ? '!' : (m.cat === 'boss' ? '☠' : (m.glyph || '•'))))}</span><span class="t"><b>${m.name}</b><small>${m.sub || ''}</small></span>`;
  d.onclick = () => {
    if (S.leaf && m._ll){ try{ S.leaf.setView(m._ll, Math.min(S.cfg.mxz - 0.5, 4.5)); }catch(e){} }
    const sd = document.getElementById('side'); if (sd) sd.classList.remove('open');
    openDetail(m);
  };
  return d;
}
function section(title, items, open, extra){
  const s = mpSec(String(title).replace(/\s*[(—].*$/, ''), title, open);
  const b = s.querySelector('.body');
  (items || []).forEach(m => b.appendChild(mpItemRow(m)));
  if (extra) b.appendChild(el('div', {class: 'note'}, extra));
  const side = document.getElementById('side'); if (side) side.appendChild(s);
  return s;
}
function mpApplyFilter(){
  const q = (MPG.filter || '').toLowerCase().trim();
  document.querySelectorAll('#side .item').forEach(i => i.classList.toggle('hid', q.length >= 2 && !fz(i.dataset.n || '', q)));
}
function mpRing(ll){
  if (S.selRing && S.leaf){ try{ S.leaf.removeLayer(S.selRing); }catch(e){} }
  S.selRing = null;
  if (ll && S.leaf){
    S.selRing = L.marker(ll, {icon: L.divIcon({className: '', html: '<div class="selring"></div>', iconSize: [46, 46], iconAnchor: [23, 23]}), interactive: false, zIndexOffset: 1800});
    S.selRing.addTo(S.leaf);
  }
}
/* Works from ANY page: fills the global drawer. Leaflet is only touched when a map is live and the item has a position. */
function openDetail(m){
  if (!m) return;
  const onMap = !!(m._ll && mpActive());
  mpRing(onMap ? m._ll : null);   /* highlight the exact clicked marker with a pulsing ring */
  T.detail.open({cat: m.cat, catLabel: m.catLabel, name: m.name, sub: m.sub, body: m.body, wide: m.wide});
  const detail = document.getElementById('detail'), db = document.getElementById('dbody'), dc = document.getElementById('dcat');
  if (!detail || !db) return;
  if (dc) dc.style.background = colorOf(m.cat) || '';
  const btn = (cls, text, fn) => { const b = el('button', {class: cls}); b.textContent = text; b.onclick = fn; db.appendChild(b); return b; };
  if (m._pin !== undefined || m._pinId){
    btn('del', 'Delete pin', () => {
      const i = m._pinId ? S.pins.findIndex(p => p && p.id === m._pinId) : m._pin;
      const p = S.pins[i];
      if (p){ if (p.id) S.dead.push(p.id); S.pins.splice(i, 1); mpPinsChanged(); }
      closeDetail(); mpRedraw();
    });
  }
  if (m._route){
    btn('del', 'Delete route', () => { S.rdead.push(m._route); S.routes = S.routes.filter(r => r.id !== m._route); mpPinsChanged(); closeDetail(); mpRedraw(); });
  }
  if (onMap && m.cat !== 'pin' && !m._nodone && CATS[m.cat]){
    const k = doneKey(m);
    const b = btn('del', '', () => {
      S.done.has(k) ? S.done.delete(k) : S.done.add(k); saveDone();
      /* dim / un-dim the marker in place — no map redraw needed */
      const dn = S.done.has(k), mk = m._mk;
      if (mk && mk.setOpacity){ mk._op = dn ? 0.3 : 1; mk.setOpacity(mk._op); }
      else if (mk && mk.setStyle) mk.setStyle({fillOpacity: dn ? 0.15 : 0.95});
      else{ closeDetail(); mpRedraw(); return; }
      b.textContent = dn ? '↩ Un-mark done' : '✔ Mark done (dims it)';
    });
    b.style.borderColor = '#3a5a3a'; b.style.background = '#1f3a1f'; b.style.color = '#c0f0c0';
    b.textContent = S.done.has(k) ? '↩ Un-mark done' : '✔ Mark done (dims it)';
  }
  if (m.cat === 'qapi'){
    const qb = btn('del', '✓ Task complete — hide its markers', () => { S.qdone.add(m.name); closeDetail(); saveQdone(); });   /* 'qdone' event redraws the map */
    qb.style.marginLeft = '6px';
  }
  /* photo dossier: wiki guide screenshots beside the map */
  const media = MISSION_MEDIA[missionOf(m.name || '')];
  if ((m.cat === 'quest' || m.cat === 'qapi') && !(media && media.length)){
    const wn = (m.cat === 'qapi' ? m.name : missionOf(m.name).replace(/\s*\(.*\)$/, ''));
    btn('dosbtn', '📖 Photo guide — wiki walkthrough with screenshots', () => window.open(wikiUrl(wn) + '#Guide', '_blank'));
  }
  if (media && media.length){
    const gb = btn('dosbtn', '📖 Photo guide (' + media.length + ' images) — open beside the map', () => {
      detail.classList.add('wide'); gb.remove();
      db.appendChild(el('div', null, '<p style="font-size:11px;color:var(--dim)">Wiki guide screenshots (CC BY-NC-SA) — in walkthrough order. Map stays live behind this panel.</p>' +
        media.map(x => `<img class="gimg" loading="lazy" src="${x.i}"><div class="gcap">${x.c}</div>`).join('')));
    });
    btn('dosbtn', '⛶ Wide view', () => detail.classList.toggle('wide'));
  }
}
function closeDetail(){ mpRing(null); T.detail.close(); }

/* ============ MEASURE ============ */
function clearMeasure(){
  if (S.measure.line && S.leaf){ try{ S.leaf.removeLayer(S.measure.line); }catch(e){} }
  S.measure.line = null; S.measure.pts = [];
  const mo = document.getElementById('measureout'); if (mo) mo.style.display = 'none';
}
function measureClick(ll){
  const mo = document.getElementById('measureout'); if (!mo || !S.leaf) return;
  S.measure.pts.push(ll);
  if (S.measure.pts.length === 1){ mo.textContent = 'Click the second point…'; mo.style.display = 'block'; return; }
  const [a, c] = S.measure.pts;
  const d = Math.hypot(a.lat - c.lat, a.lng - c.lng);
  if (S.measure.line) S.leaf.removeLayer(S.measure.line);
  S.measure.line = L.polyline([a, c], {color: '#7dd3fc', weight: 2, dashArray: '6 6'}).addTo(S.leaf);
  mo.textContent = `${d.toFixed(0)} m · ~${Math.ceil(d / 6.5)}s sprint · ${Math.ceil(d / 3.7)}s walk`; mo.style.display = 'block';
  S.measure.pts = [];
}

/* ============ MAP TOOLS REGISTRY (tools.js adds Squad / Track me / Auto-map / Share pins) ============ */
T.mapTools = T.mapTools || [];
T.addMapTool = def => { if (!def || !def.id) return; const i = T.mapTools.findIndex(t => t.id === def.id); if (i >= 0) T.mapTools[i] = def; else T.mapTools.push(def); if (document.getElementById('toolrow') && S.cfg) mpDrawTools(S.cfg); };
T.refreshMapTools = () => { if (document.getElementById('toolrow') && S.cfg) mpDrawTools(S.cfg); };

/* 🏆 meta tier list (curated · patch 1.0.6 era, community-ranked mid-July 2026) — also used by the Weapons page */
T.META_TIERS = [
['S','#f87171',[
 ['DT MDR .308 + M80/M62 (M61 rich)','The community consensus best-overall: elite ergonomics for a .308, minimal mods needed, huge damage-per-shot with 43-60 pen ammo, strong velocity. Build: suppressor + tactical grip + best stock pad — it barely needs more.','MDR 7.62',['7.62x51mm M80','7.62x51mm M62','7.62x51mm M61']],
 ['M4A1 + M855A1/M995','The eternal laser. Post-recoil-rework it out-controls almost everything full-auto. Build: 14.5" Sopmod-style — REAP-IR/T-1, RK-1 grip, ergo furniture; M855A1 (44 pen) daily, M995 (53) for juicers.','M4A1',['M855A1','M995']],
 ['SR-25 / RSASS + M80 or M61','DMR meta: one-taps thorax on 43+ pen with sniper velocity. Build: 16" barrel, suppressor, low-power variable optic. Punishes every open lane on Customs/Woods/Shoreline.','SR-25',['7.62x51mm M80','7.62x51mm M61']],
 ['RD-704 + 7.62x39 PP/BP','The 7.62 platform that recoils like a 5.45 when built. Build: full recoil furniture + muzzle brake; PP (41 pen) from Prapor keeps it affordable.','RD-704',['7.62x39mm PP','7.62x39mm BP']],
 ['MP7A2 + AP SX/FMJ SX','CQB king: absurd fire rate, AP SX (53 pen) melts class 5 up close, tiny and fast. Build: barely needs one — sight + suppressor. The push-angles gun for Interchange/Factory/dorms.','MP7A2',['AP SX','FMJ SX']]]],
['A','#fb923c',[
 ['AUG A3 + M855A1','Flattest-shooting AR family; effortless control, great for newer aim. Slightly worse ergo/mags than M4.','AUG A3',['M855A1']],
 ['AK-12 / AK-74M + 7N40','Your level-19 sweet spot: Prapor-bought 7N40 (42 pen) + cheap recoil mods = 80% of the S-tier for a third of the cost.','AK-12',['7N40']],
 ['MCX Spear + 6.8 Hybrid','47-pen hybrid rounds hit like a truck at every range; ammo cost is the only thing keeping it out of S.','MCX-SPEAR',['6.8x51mm SIG Hybrid']],
 ['VSS/VAL + SP-6','Integrally suppressed 9x39: silent thorax deletion inside 100m. SP-6 (48 pen) trader-bought. Ammo-hungry and drops fast past 120m.','AS VAL',['9x39mm SP-6']],
 ['.338 Mjölnir / AXMC + FMJ','One shot, one kill on anything not faceshielded. Slow, expensive, glorious. Jaeger sells .338 FMJ (47 pen).','Mk-18 .338',['.338 Lapua Magnum FMJ']]]],
['B','#facc15',[
 ['SKS + PS/PP','Budget DMR that still respects the damage math; mod with cheap ergo parts.','SKS',['7.62x39mm PS','7.62x39mm PP']],
 ['Mosin/SV-98 + 7.62x54R PS','45-pen bolt gun for pocket change — the classic armor-ignorer for broke PMCs.','Mosin',['7.62x54mm R PS']],
 ['MXLR + .308 ME','Sleeper: 42-pen lever gun at 523₽/round from Mechanic. Slow follow-ups, but every hit matters.','MXLR',['Marlin Express']],
 ['KS-23 + Barrikada','280₽ slugs with 39 pen and 192 damage. Comedy that kills.','KS-23',['Barrikada']],
 ['MP-133/590 + Poleva-6u or flechette','Scav-fighting & leg-meta workhorse; flechette (31 pen) even threatens armor.','MP-133',['Poleva-6u','12/70 flechette']]]],
['⚠','#8b98ab',[
 ['M1A — NERFED','Heavy recoil since the rework; still good ammo, no longer meta. Community moved to SR-25/MDR.','M1A',['7.62x51mm M80']],
 ['Anything + flesh ammo vs PMCs','HP/SP/RIP rounds bounce off class 4+. Check pen in the 🔫 sheet before you trust a magazine.','',[]]]],
];
if (window.META_TIERS === undefined) window.META_TIERS = T.META_TIERS;

/* ============ PAGE SKELETON ============ */
function mpBuildSkeleton(root){
  root.innerHTML =
    '<div id="mapbar">' +
      '<div class="barrow"><span class="barlbl">Map</span><div id="mappick"></div><div class="chips" id="metachips"></div></div>' +
      '<div class="barrow" id="layerrow"><span class="barlbl">Layers</span></div>' +
      '<div class="barrow" id="toolrow"><span class="barlbl">Tools</span></div>' +
      '<div class="barrow" id="floorrow" style="display:none"><span class="barlbl">Floor</span></div>' +
    '</div>' +
    '<div id="main"><aside id="side"></aside><div id="mapwrap"><div id="map"></div><div id="loading">Loading map…</div><div id="coords"></div><div id="focusbar"></div><div id="measureout"></div>' +
      '<div class="compass"><div class="arrow" id="cArrow"></div><small id="cTxt"></small></div><div class="tool" id="sidebtn">☰ Panels</div></div></div>';
  const pick = root.querySelector('#mappick');
  MAPS.forEach(m => {
    const b = el('div', {class: 'mp', data: {id: m.id}}, esc(m.label));
    b.onclick = () => { if (S.cfg && S.cfg.id !== m.id){ S.guide = null; S.guideStart = null; } renderMap(m.id); };   /* mission focus stays locked across maps */
    pick.appendChild(b);
  });
  root.querySelector('#sidebtn').onclick = e => { e.stopPropagation(); root.querySelector('#side').classList.toggle('open'); };
  MPG.drawn = null;
}

/* ============ DRAW: orchestration ============ */
function mpTeardown(){
  if (S.leaf){ try{ S.leaf.remove(); }catch(e){ console.warn(e); } }
  S.leaf = null; S.tile = null; S.selRing = null; S.guide = null;
  EXR.rings = []; EXR.line = null; EXR.on = false;
  MPG.itemHi = null; MPG.canvas = null; MPG.setFloor = null;
  S.measure.line = null; S.measure.pts = []; S.route.line = null;
}
function mpDrawSafe(id, keepView){
  return mpDraw(id, keepView).catch(e => {
    console.error(e);
    const ld = document.getElementById('loading'); if (ld) ld.style.display = 'none';
    note('err', '<b>The map hit an error while drawing.</b> ' + esc(e && e.message || e) + '<br><small>Why you see this: a bug in the map page, not your connection. Picking the map again or reloading usually clears it.</small>', 15000);
  });
}
async function mpDraw(id, keepView){
  const cfg = mpCfg(id);
  if (!document.getElementById('mapbar')) mpBuildSkeleton(document.getElementById('view'));
  clearTimeout(MPG.redrawT);
  const tok = ++MPG.tok;
  const sameMap = MPG.drawn === cfg.id;
  const sideEl = document.getElementById('side');
  let view = null;
  if (keepView && sameMap && S.leaf){ try{ view = {c: S.leaf.getCenter(), z: S.leaf.getZoom()}; }catch(e){} }
  const sideScroll = sameMap ? sideEl.scrollTop : 0;
  if (!sameMap){ MPG.floor = null; MPG.filter = ''; MPG.noData = null; S.route.on = false; S.route.pts = []; }
  S.cfg = cfg; MPG.drawn = cfg.id; LS.set('tkm_last', cfg.id);
  T.emit('map-render', cfg);
  document.querySelectorAll('#mappick .mp').forEach(b => b.classList.toggle('on', b.dataset.id === cfg.id));
  const ld = document.getElementById('loading'); ld.style.display = 'block';
  mpTeardown();
  /* --- everything up to the data await is synchronous: one Leaflet map, never two --- */
  const leaf = L.map('map', {crs: makeCRS(cfg), minZoom: cfg.mnz - 0.5, maxZoom: cfg.mxz + 1.5, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 90, attributionControl: true});
  leaf.attributionControl.setPrefix('');
  leaf.createPane('basePane').style.zIndex = 350; /* map art always below markers & container dots */
  S.leaf = leaf;
  const b = cfg.bounds;
  const llb = L.latLngBounds([[b[0][1], b[0][0]], [b[1][1], b[1][0]]]);
  leaf.fitBounds(llb); leaf.setMaxBounds(llb.pad(0.35));
  if (view){ try{ leaf.setView(view.c, view.z, {animate: false}); }catch(e){} }
  const ctx = {cfg, leaf, llb, tok, data: null, tasks: [], items: {}};
  mpDrawLayers(ctx);
  mpDrawBase(ctx);
  mpDrawTools(cfg);
  mpWireMap(ctx);
  mpFocusBar();
  document.getElementById('cArrow').textContent = cfg.compass === false ? '?' : (cfg.northDown ? '▼' : '▲');
  document.getElementById('cTxt').innerHTML = cfg.compass === false ? 'orientation<br>not verified' : (cfg.northDown ? 'N (in-game)<br>points down' : 'N');
  if (S.route.on && S.route.pts.length) S.route.line = L.polyline(S.route.pts, {color: '#f0abfc', weight: 3, dashArray: '8 6'}).addTo(leaf);

  /* --- data (in memory after boot; the await is one microtask) --- */
  let data = null, failed = false, hide = null, ammo = null, goons = null;
  try{ data = await loadMapData(cfg); }catch(e){ failed = true; }
  if (!failed){ [ctx.tasks, hide, ammo, goons] = await Promise.all([loadTasks(), loadHideout(), loadAmmo(), loadGoons()]); }
  else ctx.tasks = S.tasks || [];
  if (tok !== MPG.tok || S.leaf !== leaf) return;   /* a newer draw (or leaving the page) superseded this one */
  ld.style.display = 'none';
  ctx.data = data; ctx.tasks = ctx.tasks || [];
  if (!data && MPG.noData !== cfg.id){
    MPG.noData = cfg.id;
    note('warn', failed
      ? '<b>' + esc(cfg.label) + ': only the hand-made guide markers are shown.</b> Why you see this: the game-data file failed to load, so extracts, locked doors, spawns and prices are missing. Reload the page to try again.'
      : '<b>' + esc(cfg.label) + ': only the hand-made guide markers are shown.</b> Why you see this: this map has no entry in the game-data file yet, so extracts, locked doors and spawns cannot be drawn. Curated markers, missions and search still work.', 12000);
  }
  const items = ctx.items; Object.keys(CATS).forEach(c => { if (c !== 'lbl' && c !== 'looseloot') items[c] = []; });
  S.focusPts = []; S.focusExits = []; S.lastExtracts = [];
  mpChips(ctx);
  let conts = null;
  if (data){
    mpDrawExtracts(ctx); mpDrawTransits(ctx); mpDrawLocks(ctx); mpDrawSwitches(ctx);
    conts = mpDrawContainers(ctx);
    mpDrawHazards(ctx); mpDrawGuns(ctx); mpDrawSpawns(ctx); mpDrawBosses(ctx); mpDrawBtr(ctx); mpDrawLoose(ctx);
  }
  mpDrawCurated(ctx);
  mpDrawPins(ctx);
  mpDrawRoutes(ctx);
  const qn = mpDrawQuests(ctx);
  S.items = items;
  T.emit('map-ready', cfg);
  mpBuildSidebar(ctx, {conts, qn, hide, ammo, goons});
  sideEl.scrollTop = sideScroll;
  hiPending(); /* if a cross-map jump requested a marker, select + ring it now */
  mpFocusBar();
  mpAfterDraw(ctx);
}

/* ============ DRAW: layer pills ============ */
function mpLayerSet(cat, on, save){
  const g = S.groups && S.groups[cat]; if (!g || !S.leaf) return;
  if (on) g.addTo(S.leaf); else S.leaf.removeLayer(g);
  const bt = document.querySelector('#layerrow .tg[data-cat="' + cat + '"]'); if (bt) bt.classList.toggle('on', !!on);
  if (save && !S.focus){ const st = layerState(); st[cat] = !!on; saveLayerState(st); }   /* focus mode has its own temporary layer set */
}
function mpDrawLayers(ctx){
  const {leaf} = ctx;
  const row = document.getElementById('layerrow'); row.innerHTML = '<span class="barlbl">Layers</span>';
  S.groups = {}; Object.keys(CATS).forEach(c => S.groups[c] = L.layerGroup());
  const lst = layerState();
  Object.entries(CATS).forEach(([cat, c2]) => {
    const on = S.focus ? !!FOCUS_ON[cat] : (lst[cat] !== undefined ? !!lst[cat] : !!DEF_ON[cat]);
    if (on) S.groups[cat].addTo(leaf);
    const bt = el('div', {class: 'tg' + (on ? ' on' : ''), data: {cat}, title: (c2.tip || '') + ' Click to show or hide.', 'aria-pressed': on ? 'true' : 'false'}, `<span class="dot" style="background:${c2.color}"></span>${c2.label}`);
    bt.onclick = () => mpLayerSet(cat, !leaf.hasLayer(S.groups[cat]), true);   /* just shows/hides the layer group — never a re-render */
    row.appendChild(bt);
  });
}

/* ============ DRAW: base imagery + floors (tile floors, or vector floors from the SVG map art) ============ */
function mpDrawBase(ctx){
  const {cfg, leaf, llb} = ctx;
  const SVGF = SVGFLOORS[cfg.id];
  const ATTR_SVG = 'map art © tarkov.dev community (CC BY-NC-SA) · game © Battlestate Games · fan-made personal reference';
  const ATTR_TILE = 'imagery © Battlestate Games · tiles via tarkov.dev (CC BY-NC-SA) · fan-made personal reference';
  const alive = () => S.leaf === leaf;
  let tileErrors = 0, tileLoaded = false, warned = false;
  let svgOv = null, svgEl = null, svgSeq = 0;
  let curFloor = cfg.baseName || 'Ground';
  function baseLayer(url){
    if (S.tile){ leaf.removeLayer(S.tile); S.tile = null; }
    if (cfg.svg && !url){
      S.tile = L.imageOverlay(cfg.svg, llb, {pane: 'basePane', attribution: ATTR_SVG});
    }else{
      S.tile = L.tileLayer(url || cfg.tile, {tileSize: cfg.ts || 256, bounds: llb.pad(0.35), minZoom: cfg.mnz - 0.5, maxNativeZoom: cfg.mxz, maxZoom: cfg.mxz + 1.5, noWrap: true, keepBuffer: 6, attribution: ATTR_TILE});
      /* a few missing tiles are normal (small maps like Icebreaker only have imagery around the ship) —
         warn only when NOTHING has loaded after several failures */
      S.tile.on('tileload', () => { tileLoaded = true; });
      S.tile.on('tileerror', () => {
        if (tileLoaded || warned || ++tileErrors !== 6) return;
        setTimeout(() => { if (tileLoaded || warned || !alive()) return; warned = true; note('warn', '<b>Map imagery is not loading.</b> Why you see this: tiles stream from assets.tarkov.dev — usually no internet, or that server is briefly down. Markers and all pages still work; imagery appears once it is reachable again.', 12000); }, 3000);
      });
    }
    S.tile.addTo(leaf);
  }
  /* the SVG text is fetched once per session; each draw parses its own element (Leaflet moves it into the map) */
  async function getSvgEl(){
    if (svgEl !== null) return svgEl;
    if (!MPG.svgP[SVGF.svg]) MPG.svgP[SVGF.svg] = (async () => { try{ const r = await fetch(SVGF.svg); if (!r.ok) throw 0; return await r.text(); }catch(e){ MPG.svgP[SVGF.svg] = null; return ''; } })();
    const txt = await MPG.svgP[SVGF.svg];
    if (svgEl !== null) return svgEl;
    if (!txt){ svgEl = false; return svgEl; }
    const dv = document.createElement('div'); dv.innerHTML = txt;
    const sv = dv.querySelector('svg');
    if (sv && !sv.getAttribute('viewBox') && sv.getAttribute('width')) sv.setAttribute('viewBox', '0 0 ' + parseFloat(sv.getAttribute('width')) + ' ' + parseFloat(sv.getAttribute('height')));
    svgEl = sv || false;
    return svgEl;
  }
  function renderLabels(){
    S.groups.lbl.clearLayers();
    const win = (FLOOR_WINDOWS[cfg.id] || {})[curFloor];
    (MAP_LABELS[cfg.id] || []).forEach(l => {
      const x = l[0], z = l[1], txt = l[2], size = l[3] || 80, top = l[4], bot = l[5];
      if (win && !(bot <= win[1] && top >= win[0])) return;
      const fs = Math.max(10, Math.min(17, size / 6));
      L.marker([z, x], {icon: L.divIcon({className: '', html: `<div class="plabel" style="font-size:${fs}px">${txt}</div>`, iconSize: [0, 0]}), interactive: false}).addTo(S.groups.lbl);
    });
  }
  async function setSvgFloor(idx){
    const seq = ++svgSeq;
    if (svgOv){ leaf.removeLayer(svgOv); svgOv = null; }
    if (!SVGF) return;
    if (idx < 0 && !cfg.svg) return;
    const sv = await getSvgEl();
    if (!alive() || seq !== svgSeq) return;   /* map was redrawn / another floor was picked while the art downloaded */
    if (svgOv){ leaf.removeLayer(svgOv); svgOv = null; }
    if (sv === false){
      if (cfg.svg){ if (!S.tile) baseLayer(null); }
      else if (idx >= 0){ svgOv = L.imageOverlay(SVGF.svg, llb, {pane: 'basePane', opacity: .95}); svgOv.addTo(leaf); }
      return;
    }
    const gs = {}; sv.querySelectorAll('g').forEach(g => { const n = g.getAttribute('inkscape:label') || g.id; if (n && gs[n] === undefined) gs[n] = g; });
    SVGF.floors.forEach((f, i) => { if (gs[f[1]]) gs[f[1]].style.display = (i <= idx) ? '' : 'none'; });
    if (gs[SVGF.ground]) gs[SVGF.ground].style.display = cfg.svg ? '' : 'none';
    if (cfg.svg && S.tile){ leaf.removeLayer(S.tile); S.tile = null; }
    svgOv = L.svgOverlay(sv, llb, {pane: 'basePane', attribution: cfg.svg ? ATTR_SVG : undefined}); svgOv.addTo(leaf);
  }
  /* floor buttons */
  const frow = document.getElementById('floorrow'); frow.innerHTML = '<span class="barlbl">Floor</span>';
  const floorDefs = [];
  cfg.layers.forEach(l => floorDefs.push({name: l[0], tile: l[1]}));
  if (!cfg.layers.length && SVGF) SVGF.floors.forEach((f, i) => floorDefs.push({name: f[0], svgIdx: i}));
  const fns = {};
  const setFloor = name => {
    if (!fns[name]) return false;
    curFloor = name; MPG.floor = name; fns[name](); renderLabels();
    frow.querySelectorAll('.fl').forEach(x => x.classList.toggle('on', x.dataset.f === name));
    return true;
  };
  frow.style.display = floorDefs.length ? '' : 'none';
  if (floorDefs.length){
    const baseName = cfg.baseName || 'Ground';
    const mkFloor = (name, fn) => { fns[name] = fn; const bt = el('div', {class: 'fl' + (name === baseName ? ' on' : ''), data: {f: name}}, esc(name)); bt.onclick = () => setFloor(name); frow.appendChild(bt); };
    mkFloor(baseName, () => { if (!cfg.svg) baseLayer(null); setSvgFloor(-1); });
    floorDefs.forEach(f => mkFloor(f.name, () => {
      if (f.tile !== undefined){ baseLayer(f.tile); setSvgFloor(-1); }
      else{ if (!cfg.svg && !S.tile) baseLayer(null); setSvgFloor(f.svgIdx); }
    }));
  }
  MPG.setFloor = setFloor;
  /* a redraw of the same map (level change, quest done, focus…) keeps the floor the player was looking at */
  if (MPG.floor && fns[MPG.floor] && MPG.floor !== (cfg.baseName || 'Ground')){ setFloor(MPG.floor); return; }
  MPG.floor = null;
  if (cfg.svg && SVGF){ getSvgEl().then(sv => { if (!alive()) return; sv === false ? baseLayer(null) : setSvgFloor(-1); }); }
  else baseLayer(null);
  renderLabels();
}

/* ============ DRAW: tool row ============ */
function mpDrawTools(cfg){
  const row = document.getElementById('toolrow'); if (!row) return;
  row.innerHTML = '<span class="barlbl">Tools</span>';
  const add = (id, text, title, fn, on) => { const b = el('div', {class: 'tool' + (on ? ' on' : ''), id, title}, text); b.onclick = () => fn(b); row.appendChild(b); return b; };
  const mBtn = add('measurebtn', '📏 Measure', 'Click two points for distance + sprint/walk time. Shortcut: right-click two points on the map.', () => {
    S.measure.on = !S.measure.on; S.pinMode = false; pBtn.classList.remove('on'); mBtn.classList.toggle('on', S.measure.on); if (!S.measure.on) clearMeasure();
  }, S.measure.on);
  const pBtn = add('pinbtn', '📍 Add pin', 'Click the map to drop a personal note. Pins are saved in this browser.', () => {
    S.pinMode = !S.pinMode; S.measure.on = false; mBtn.classList.remove('on'); clearMeasure(); pBtn.classList.toggle('on', S.pinMode);
  }, S.pinMode);
  const rtBtn = add('routebtn', '🛣 Route', 'Draw a multi-point route; click again to save. Routes sync to your squad.', () => {
    if (S.route.on){ mpFinishRoute(cfg); return; }
    S.route.on = true; S.route.pts = []; S.measure.on = false; S.pinMode = false; mBtn.classList.remove('on'); pBtn.classList.remove('on'); clearMeasure();
    rtBtn.classList.add('on');
    const mo = document.getElementById('measureout'); mo.textContent = 'Route mode: click waypoints, then click 🛣 Route again to save.'; mo.style.display = 'block';
  }, S.route.on);
  add('labsbtn', '🧪 Labs guide', 'How to get into The Lab — both routes, step by step', () => openDetail({cat: 'transit', name: '🧪 How to get into Labs', sub: 'Two doors in · access keycard consumed either way · verified against live map data', body: `
    <p><b>THE CARD RULES:</b> the white <b>TerraGroup Labs ACCESS keycard</b> is the ticket — one is consumed per entry, no way around it. Colored keycards (your <b>yellow</b>) are room keys <i>inside</i> Labs: they open loot rooms, they do NOT get you in. Up to 5 keycards of a type can be carried; you can't move keycards into your secure container mid-raid, so slot them before you deploy (pocket or keytool is fine).</p>
    <p><b>STORY GATE:</b> your first-ever Labs entry in 1.0 is unlocked through the story "Tour" chapter. Until that's done, the game can refuse the raid even with a card in hand — if it "won't let you take the card in", this is the usual reason.</p>
    <p><b>ROUTE A — FACTORY (easiest):</b> Factory is tiny — the <b>⇄ Transit to The Lab</b> door is 2–3 minutes from any spawn. Wait for the 1-minute raid timer, use the door, access card is consumed, and you load into Labs with your full kit. Cheapest way to practice: pistol kit through Factory at night.</p>
    <div class="tool" style="display:inline-block" onclick="gotoMarker('factory','transit to the lab')">🗺 Open Factory — jump to the ⇄ door</div>
    <p style="margin-top:8px"><b>ROUTE B — STREETS:</b> Klimova St, the building with the <b>cosmonaut mural</b> — take the stairwell beside it down to the basement metal door (⇄ marker). Same rules: 1-minute timer, card consumed. Longer, more dangerous walk — use it when you're already raiding Streets and want to continue into Labs with your loot.</p>
    <div class="tool" style="display:inline-block" onclick="gotoMarker('streets-of-tarkov','transit to the lab')">🗺 Open Streets — jump to the ⇄ door</div>
    <p style="margin-top:8px"><b>ONCE INSIDE:</b> click any lettered extract on the Labs map and hit <b>🎯 Focus</b> — it lights up every switch/power button that extract needs, in press order, with a path. The elevators need Power → Call → Extract buttons; Ventilation Shaft needs nothing but takes <b>no backpack</b>. Raiders hunt noise — walk, don't sprint, never chase gunfire.</p>
    <div class="tool" style="display:inline-block" onclick="renderMap('the-lab')">🗺 Open the Labs map</div>`}));
  /* tools registered by other files (tools.js: Squad / Track me / Auto-map / Share pins) */
  (T.mapTools || []).forEach(t => {
    let on = false, label = '';
    try{ on = !!(t.isOn && t.isOn()); label = typeof t.label === 'function' ? t.label() : t.label; }catch(e){ console.warn(e); }
    add(t.id, label || t.id, t.title || '', bt => { try{ t.onClick && t.onClick(bt); }catch(e){ console.error(e); } }, on);
  });
}
async function mpFinishRoute(cfg){
  const leaf = S.leaf;
  const pts = S.route.pts.slice();
  S.route.on = false; S.route.pts = [];
  const rb = document.getElementById('routebtn'); if (rb) rb.classList.remove('on');
  const mo = document.getElementById('measureout'); if (mo) mo.style.display = 'none';
  if (pts.length >= 2){
    const nm2 = await T.ui.prompt('Save route', {text: 'Route name:', value: 'Loot run', max: 28, ok: 'Save route'});
    if (nm2 !== null){
      S.routes.push({id: Math.random().toString(36).slice(2, 10), map: cfg.id, name: (nm2 || 'Route').slice(0, 28), by: mpMyName(), pts: pts.map(p => [+p.lat.toFixed(1), +p.lng.toFixed(1)])});
      mpPinsChanged();
    }
  }
  if (S.leaf === leaf && S.route.line){ try{ leaf.removeLayer(S.route.line); }catch(e){} S.route.line = null; }
  if (S.cfg && S.cfg.id === cfg.id) mpRedraw();
}

/* ============ DRAW: map interactions (coords, measure, pins, routes) ============ */
function mpWireMap(ctx){
  const {cfg, leaf} = ctx;
  leaf.on('mousemove', e => { const c = document.getElementById('coords'); if (c) c.textContent = `x ${e.latlng.lng.toFixed(1)} · z ${e.latlng.lat.toFixed(1)}`; });
  leaf.on('contextmenu', e => { if (S.route.on || S.pinMode) return; measureClick(e.latlng); });   /* right-click twice = quick measure */
  leaf.on('click', async e => {
    const sd = document.getElementById('side'); if (sd && sd.classList.contains('open')) sd.classList.remove('open');
    if (S.route.on){
      S.route.pts.push(e.latlng);
      if (S.route.line) leaf.removeLayer(S.route.line);
      S.route.line = L.polyline(S.route.pts, {color: '#f0abfc', weight: 3, dashArray: '8 6'}).addTo(leaf);
      let rd = 0; for (let i = 1; i < S.route.pts.length; i++) rd += Math.hypot(S.route.pts[i].lat - S.route.pts[i - 1].lat, S.route.pts[i].lng - S.route.pts[i - 1].lng);
      const mo = document.getElementById('measureout');
      mo.textContent = `Route: ${S.route.pts.length} pts · ${rd.toFixed(0)} m (~${Math.ceil(rd / 6.5)}s sprint) — click 🛣 again to save`; mo.style.display = 'block';
      return;
    }
    if (S.measure.on){ measureClick(e.latlng); return; }
    if (S.pinMode){
      const ll = e.latlng;
      const text = await T.ui.prompt('Add pin', {text: 'Pin note (e.g. "died here to camper", "stash spot"):', max: 300, ok: 'Add pin'});
      if (text !== null){
        S.pins.push({id: Math.random().toString(36).slice(2, 10), by: mpMyName(), map: cfg.id, x: ll.lng, z: ll.lat, name: text.slice(0, 28) || 'My pin', text});
        mpPinsChanged();
        if (S.cfg && S.cfg.id === cfg.id) mpRedraw();
      }
      return;
    }
    closeDetail();
  });
}
function mpFocusBar(){
  const fb = document.getElementById('focusbar'); if (!fb) return;
  if (S.focus){
    const none = !(S.focusPts && S.focusPts.length);
    fb.innerHTML = `🔒 Mission focus: <b>${S.focus.join(' + ')}</b> — ` + (none
      ? `nothing for this mission is marked on <b>${S.cfg ? S.cfg.label : 'this map'}</b>. Pick the mission's map above (focus stays locked), or`
      : `only its markers are shown. Click the white spawn dot where you spawned to draw your route. Add missions with ➕ in the Missions panel.`) +
      ` <u onclick="setFocus(null)">✕ exit focus</u>`;
    fb.style.display = 'block';
  }
  else fb.style.display = 'none';
}
function mpChips(ctx){
  const {data} = ctx, c = document.getElementById('metachips'); if (!c) return;
  if (!data){ c.innerHTML = ''; return; }
  const mode = S.mode === 'pvp' ? 'PvP' : 'PvE';
  c.innerHTML = `<span class="chip">Raid: <b>${data.raidDuration || '?'} min</b></span><span class="chip">Players: <b>${data.players || '?'}</b></span>` +
    (data.bosses || []).map(x => `<span class="chip" title="Spawn chance in ${mode} (the game mode picked in the header)">${esc(x.boss.name)}: <b>${Math.round(x.spawnChance * 100)}%</b></span>`).join('');
}
const mpPoly = (outline, style) => L.polygon(outline.map(p => [p[1], p[0]]), Object.assign({interactive: false, weight: 1.5}, style));

/* ============ DRAW: game-data markers ============ */
function mpDrawExtracts(ctx){
  const {cfg, data, items} = ctx, seen = new Set();
  (data.extracts || []).forEach(e => {
    if (!e.position) return;
    const k = e.name + '|' + e.faction; if (seen.has(k)) return; seen.add(k);
    const cat = e.faction === 'scav' ? 'scavx' : 'extract';
    const lowOnly = / \(lvl 1-20 raids only\)$/.test(e.name), baseNm = e.name.replace(/ \(lvl 1-20 raids only\)$/, '');
    const xnote = EXTRACT_NOTES[cfg.id + '|' + baseNm];
    const sub = (e.faction === 'pmc' ? 'PMC' : (e.faction === 'scav' ? 'Scav only' : 'All factions / shared')) + (lowOnly ? ' · level 1–20 raids only' : '');
    const sw = (e.switches || []);
    const swHtml = sw.length ? `<p><b>⚡ Requires:</b> ${sw.map(s => s.name || 'switch').join(' · ')}</p>` : '';
    const lowHtml = lowOnly ? '<p><b>⚠ Level 1–20 version only:</b> this exit exists in the low-level Ground Zero raid. Once your PMC is level 21+ you load the 21+ version of the map, where it is gone — use the other exits.</p>' : '';
    const focusBtn = `<div class="tool" style="display:inline-block;margin-top:4px" onclick="extractFocus(${jsq(e.name)})">🎯 Focus this extract${sw.length ? ' — show the switches' : ''}</div>`;
    const ll = [e.position.z, e.position.x];
    const m = addMarker(cat, ll, e.name, sub, `${lowHtml}<p><b>HOW TO USE:</b> ${xnote || extractReq(baseNm, e.faction)}</p>${swHtml}${focusBtn}<p style="font-size:10.5px;color:var(--dim);margin-top:6px">Basics: stand inside the zone until the timer completes — squadmates must be in it together. Only the exits on your in-game list (double-tap O at raid start) are active THIS raid; "access denied" means this one isn't, not that you're missing something — unless a requirement is named above.</p><p style="margin-top:4px"><a href="${wikiUrl(cfg.label)}" target="_blank" rel="noopener" style="font-size:11px;color:var(--dim)">map wiki (backup) ↗</a></p>`, {glyph: e.name[0], vex: /V-Ex/i.test(e.name), coop: /Co-?op|shared/i.test(e.name) || e.faction === 'shared'});
    m.glyph = e.name[0]; items[cat].push(m);
    if (e.outline && e.outline.length >= 3) mpPoly(e.outline, {color: colorOf(cat), opacity: .45, fillOpacity: .07, dashArray: '3 5'}).addTo(S.groups[cat]);   /* the actual extract zone */
    S.lastExtracts.push({name: e.name, ll, switches: sw});
    if (cat === 'extract') S.focusExits.push({ll, name: e.name});
  });
}
function mpDrawTransits(ctx){
  const {data, items} = ctx;
  (data.transits || []).forEach(t => {
    if (!t.position) return;
    const dest = t.to ? mapOfNorm(t.to) : null;
    const jump = dest ? `<div class="tool" style="display:inline-block;margin-top:4px" onclick="renderMap(${jsq(dest.id)})">🗺 Open the ${dest.label} map</div>` : '';
    const m = addMarker('transit', [t.position.z, t.position.x], t.description || 'Transit', 'Continues your raid on another map', `<p>${t.description || ''}. Take it to move straight into the next map with your current gear — your loot stays on you and keeps found-in-raid status. The transit itself is NOT an extract: "survive and extract" objectives tick only when you extract properly on the destination map, and then the whole chain counts as one survived raid.</p>${jump}`, {glyph: '→'});
    m.glyph = '→'; items.transit.push(m);
  });
}
function mpDrawLocks(ctx){
  const {cfg, data, items} = ctx;
  (data.locks || []).forEach(l => {
    if (!l.position) return;
    const kn = l.key && l.key.name ? l.key.name : 'Unknown lock';
    const knote = KEY_NOTES[cfg.id + '|' + kn];
    const price = l.key && l.key.avg24hPrice ? `<p>Key on flea: ≈<b>${fmt(l.key.avg24hPrice)}₽</b> (live 24h avg)</p>` : '';
    const kicon = l.key && l.key.iconLink ? `<img class="iico" src="${l.key.iconLink}" style="float:right;margin:0 0 6px 8px" loading="lazy">` : '';
    const power = l.needsPower ? '<p><b>⚡ Needs power:</b> this lock only works once the map\'s power is switched on.</p>' : '';
    const m = addMarker('key', [l.position.z, l.position.x], kn, (l.lockType || 'lock') + (l.key && l.key.avg24hPrice ? ' · ≈' + fmt(l.key.avg24hPrice) + '₽' : ''), `${kicon}<p>${knote || ('Locked ' + (l.lockType || 'door') + ' — opened by <b>' + kn + '</b>.')}</p>${power}${price}${knote ? '' : '<p style="font-size:11px;color:var(--dim)">Where keys come from, in general: jackets, drawers, scav pockets/bags, filing cabinets — or the flea at the price above. Keys with a researched exact spawn have a 💎 marker on the map (search the key name in 🔍). Want this one researched? Ask me and I\'ll pin its spawn.</p>'}<div class="tool" style="display:inline-block;margin-top:4px" onclick="keyGet(${jsq(kn)})">💎 Where do I GET this key?</div><p style="margin-top:6px"><a href="${wikiUrl(kn)}" target="_blank" rel="noopener" style="font-size:11px;color:var(--dim)">wiki (backup) ↗</a></p>`);
    items.key.push(m);
  });
}
function mpDrawSwitches(ctx){
  const {data, items} = ctx;
  (data.switches || []).forEach(sw => {
    if (!sw.position) return;
    items.sw.push(addMarker('sw', [sw.position.z, sw.position.x], sw.name || 'Switch', 'Lever / power switch', '<p>Interactive switch — powers doors, extracts or systems on this map (e.g. power for gates/elevators).</p>', {glyph: '⚡'}));
  });
}
function mpCanvas(){ return MPG.canvas || (MPG.canvas = L.canvas({padding: .4})); }
/* containers & stashes — tiny fast canvas dots, grouped by type. Returns what the sidebar section needs. */
function mpDrawContainers(ctx){
  const {data} = ctx;
  if (!data.lootContainers || !data.lootContainers.length) return null;
  const canvasR = mpCanvas();
  const seenC = {}, typeGroups = {}, typeCount = {}, typeColor = {};
  data.lootContainers.forEach(c => {
    if (!c.position) return;
    const [t, col] = contType(c.lootContainer && c.lootContainer.name);
    const k = t + '|' + c.position.x.toFixed(1) + '|' + c.position.z.toFixed(1);
    if (seenC[k]) return; seenC[k] = 1;
    if (!typeGroups[t]){ typeGroups[t] = L.layerGroup(); typeCount[t] = 0; typeColor[t] = col; }
    typeCount[t]++;
    const nm = c.lootContainer ? c.lootContainer.name : 'Container';
    const cll = [c.position.z, c.position.x];
    const dk = 'cont|' + nm + '|' + Math.round(cll[1]) + ',' + Math.round(cll[0]);
    const cm = L.circleMarker(cll, {renderer: canvasR, radius: 3.5, color: '#0b0e13', weight: 1, fillColor: col, fillOpacity: S.done.has(dk) ? 0.15 : 0.95});
    cm.on('click', () => openDetail({cat: 'cont', name: nm, sub: t, body: '<p>Static container spawn (' + nm + '). Positions from game data via tarkov.dev.</p>', _ll: cll, _mk: cm}));
    cm.addTo(typeGroups[t]);
  });
  const order = ['Hidden stashes', 'Safes & registers', 'Weapon boxes', 'Medical', 'PC blocks', 'Toolboxes & tech', 'Grenades & ammo', 'Jackets', 'Duffle bags', 'Drawers', 'Bodies', 'Crates & misc'];
  const types = Object.keys(typeGroups).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  types.forEach(t => S.groups.cont.addLayer(typeGroups[t]));
  return {types, typeGroups, typeCount, typeColor};
}
function mpDrawHazards(ctx){
  const {data, items} = ctx;
  (data.hazards || []).forEach(h => {
    if (!h.position) return;
    const nm = h.name || h.type || 'Hazard', ty = (h.type || '').toLowerCase();
    const skull = /mine/i.test(nm) || /mine/.test(ty);
    const arty = ty === 'artillery' || /artillery/i.test(nm);
    const sniper = !skull && !arty && (/sniper/i.test(nm) || /sniper/.test(ty) || !ty);
    const sub = skull ? 'Minefield' : (arty ? 'Artillery zone' : (sniper ? 'Sniper' : 'Hazard zone'));
    const body = skull ? 'Mined area — stay on paths/roads.'
      : arty ? 'Marked in the game data as an artillery strike zone. The orange dashed outline is the area covered.'
      : sniper ? 'Sniper position. Border snipers (map edges) are invincible; in-map Scav snipers are killable.'
      : 'Hazard zone from the game data' + (h.type ? ' (type: ' + esc(h.type) + ')' : '') + '.';
    const hasOl = h.outline && h.outline.length >= 3;
    const m = addMarker('hazard', [h.position.z, h.position.x], nm, sub, `<p>${body}</p>${hasOl && !arty ? '<p style="font-size:11px;color:var(--dim)">The red outline on the map is the zone\'s real extent from the game data.</p>' : ''}`, {skull, glyph: arty ? '💥' : undefined});
    items.hazard.push(m);
    if (hasOl) mpPoly(h.outline, arty ? {color: '#fb923c', opacity: .8, fillOpacity: .08, dashArray: '7 6'} : {color: '#f87171', opacity: .55, fillOpacity: .12}).addTo(S.groups.hazard);
  });
}
function mpDrawGuns(ctx){
  const {data, items} = ctx;
  (data.stationaryWeapons || []).forEach(w => {
    if (!w.position) return;
    items.gun.push(addMarker('gun', [w.position.z, w.position.x], (w.stationaryWeapon && w.stationaryWeapon.name) || 'Stationary weapon', 'Usable mounted weapon', '<p>Anyone can man this weapon — listen for it and note the firing arc.</p>'));
  });
}
function mpDrawSpawns(ctx){
  const {cfg, data, items} = ctx;
  const notes = SPAWN_NOTES[cfg.id];
  clusterSpawns(data.spawns || []).forEach((c, i) => {
    let snote = '';
    if (notes){ let best = 1e9, bi = -1; notes.forEach((n, j) => { const d = Math.hypot(n[0] - c.x, n[1] - c.z); if (d < best){ best = d; bi = j; } }); if (best < 40) snote = notes[bi][2]; }
    const m = addMarker('spawn', [c.z, c.x], 'PMC spawn ' + (i + 1), 'Possible starting point', `<p>${snote || 'One of the PMC starting clusters — expect nearby dots to be enemies at raid start.'}</p>`, {num: i + 1});
    m.glyph = String(i + 1); items.spawn.push(m);
  });
}
const mpPct = v => Math.round((v || 0) * 100) + '%';
const mpEscorts = b => (b.escorts || []).map(e => esc(e.name) + ' ×' + (e.min === e.max ? e.max : e.min + '–' + e.max)).join(' · ');
/* bossDetail → one marker per spawn zone that has a position */
function mpDrawBosses(ctx){
  const {cfg, data, items} = ctx, seen = {};
  const mode = S.mode === 'pvp' ? 'PvP' : 'PvE';
  (data.bossDetail || []).forEach(b => {
    (b.zones || []).forEach(z => {
      if (!z || !z.position) return;
      const k = b.name + '|' + z.name + '|' + z.position.x + '|' + z.position.z; if (seen[k]) return; seen[k] = 1;
      const es = mpEscorts(b), bnote = BOSS_NOTES[b.name];
      const m = addMarker('boss', [z.position.z, z.position.x], b.name, 'Boss spawn zone · ' + (z.name || 'unnamed zone') + ' · ' + mpPct(b.chance),
        `<p><b>${esc(b.name)}</b> can spawn in this zone${z.name ? ' (<b>' + esc(z.name) + '</b>)' : ''}.</p>` +
        `<p><b>Spawn chance this raid:</b> ${mpPct(b.chance)} <span style="color:var(--dim)">(${mode} data)</span><br>` +
        `<b>This zone's share:</b> ${z.chance != null ? mpPct(z.chance) + ' of the spawns' + ((b.zones || []).length > 1 ? ' (' + b.zones.length + ' possible zones)' : '') : 'not given in the data'}<br>` +
        `<b>Escorts:</b> ${es || 'none listed'}</p>` +
        (bnote ? `<p>${bnote}</p>` : '') +
        `<p style="font-size:11px;color:var(--dim)">Marker = centre of the zone from the game data, not an exact standing spot. Chances differ between PvE and PvP — switch mode in the header.</p>` +
        (T.pages.bosses ? '<p>' + mpTool('☠ Full boss page', 'T.go(T.href(\'bosses\',' + jsq(b.name) + '))') + '</p>' : ''));
      m.glyph = '☠'; items.boss.push(m);
    });
  });
}
function mpDrawBtr(ctx){
  const {data, items} = ctx;
  (data.btr || []).forEach(s => {
    if (!s.position) return;
    const m = addMarker('btr', [s.position.z, s.position.x], s.name || 'BTR stop', 'BTR stop', '<p>One of the stops on the BTR\'s route on this map (position from the game data).</p>');
    m.glyph = 'B'; items.btr.push(m);
  });
}
/* loose-loot spawn points ("tight" spots with ≤4 possible items): ~1000 per map → canvas dots, built once per draw */
function mpLooseDetail(cfg, data, sp){
  const names = (sp[2] || []).map(i => (data.looseNames || [])[i]).filter(Boolean);
  return {cat: 'looseloot', name: names.length === 1 ? names[0] : 'Loose loot spot', sub: 'Loose loot spawn · ' + names.length + ' possible item' + (names.length > 1 ? 's' : ''), _ll: [sp[1], sp[0]], _nodone: true,
    body: '<p>Possible items at this spot:</p><p>' + names.map(n => mpTool('💎 ' + esc(n), 'T.mapItem(' + jsq(cfg.id) + ',' + jsq(n) + ')')).join(' ') + '</p><p style="font-size:11px;color:var(--dim)">Click an item to highlight every spot on this map where it can spawn. Positions from game data via tarkov.dev.</p>'};
}
function mpDrawLoose(ctx){
  const {cfg, data} = ctx;
  if (!data.loose || !data.loose.length) return;
  const R = mpCanvas(), g = S.groups.looseloot;
  data.loose.forEach(sp => {
    L.circleMarker([sp[1], sp[0]], {renderer: R, radius: 2.6, color: '#0b0e13', weight: .8, fillColor: '#d8b4fe', fillOpacity: .9})
      .on('click', () => openDetail(mpLooseDetail(cfg, data, sp))).addTo(g);
  });
}

/* ============ DRAW: curated markers, pins, routes, quest objectives ============ */
function mpDrawCurated(ctx){
  const {cfg, data, items} = ctx;
  CURATED.filter(c => c.map === cfg.id).forEach(c => {
    if (c.fb && data && data.extracts && data.extracts.length) return; /* fallback marker: live data supersedes it */
    if (c.cat === 'extract' && data && (data.extracts || []).some(e => { const n = c.name.toLowerCase().split(' (')[0]; return e.name && e.name.toLowerCase().includes(n); })) return; /* live version exists — no duplicates */
    if (S.focus && c.cat === 'quest' && !inFocus(c.name)) return;
    if (!items[c.cat]) return;
    let bd = c.body;
    if (/key|keycard/i.test(c.name) && (c.cat === 'gem' || c.cat === 'key')){
      bd += `<div class="tool" style="display:inline-block;margin-top:6px" onclick="keyOpen(${jsq(c.name)})">🚪 Where does this key OPEN?</div> <div class="tool" style="display:inline-block;margin-top:6px" onclick="keyGet(${jsq(c.name)})">💎 Where do I GET it?</div>`;
    }
    const m = addMarker(c.cat, [c.z, c.x], c.name, c.sub, bd, {glyph: c.g, badge: c.badge});
    m.glyph = c.g; items[c.cat].push(m);
    if (c.cat === 'extract' && !(data && (data.extracts || []).length)) S.focusExits.push({ll: [c.z, c.x], name: c.name});
    if (S.focus && c.cat === 'quest') S.focusPts.push({ll: [c.z, c.x], name: c.name});
  });
}
function mpDrawPins(ctx){
  const {cfg, items} = ctx;
  S.pins.forEach((p, i) => {
    if (!p || p.map !== cfg.id) return;
    items.pin.push(addMarker('pin', [p.z, p.x], esc(p.name || 'My pin'), p.by ? ('Pin by ' + esc(p.by)) : 'Personal note', `<p>${(p.text || '').replace(/</g, '&lt;')}</p>`, {pinIdx: i, pinId: p.id}));
  });
}
function mpDrawRoutes(ctx){
  const {cfg} = ctx;
  S.routes.forEach(r => {
    if (!r || r.map !== cfg.id || !Array.isArray(r.pts) || r.pts.length < 2) return;
    let rd = 0; for (let i = 1; i < r.pts.length; i++) rd += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
    const pl = L.polyline(r.pts, {color: '#f0abfc', weight: 3, opacity: .85, dashArray: '2 8'});
    pl.on('click', ev => { L.DomEvent.stopPropagation(ev); openDetail({cat: 'pin', name: '🛣 ' + esc(r.name), sub: (r.by ? ('Route by ' + esc(r.by) + ' · ') : '') + rd.toFixed(0) + ' m · ~' + Math.ceil(rd / 6.5) + 's sprint', body: '<p>Saved route (' + r.pts.length + ' waypoints). Squad members with your code see it too.</p>', _route: r.id}); });
    pl.addTo(S.groups.pin);
    L.marker(r.pts[0], {icon: icon('mk sp', 16, '#f0abfc', 'GO')}).addTo(S.groups.pin);
  });
}
/* live quest objective rings; returns how many were drawn */
function mpDrawQuests(ctx){
  const {cfg, tasks, items} = ctx;
  const myLvl = myLevel();
  let qn = 0;
  tasks.forEach(t => {
    if (S.focus){ if (!inFocus(t.name)) return; }
    else{
      if ((t.minPlayerLevel || 0) > myLvl) return;
      if (S.qdone.has(t.name)) return;
    }
    (t.objectives || []).forEach(o => {
      const zs = [];
      (o.zones || []).forEach(z => { if (z.map && cfg.norms.includes(z.map.normalizedName) && z.position) zs.push(z.position); });
      (o.possibleLocations || []).forEach(pl => { if (pl.map && cfg.norms.includes(pl.map.normalizedName)) (pl.positions || []).forEach(p => zs.push(p)); });
      if (!zs.length) return;
      const allObj = (t.objectives || []).map(oo => {
        const here = oo === o ? ' style="color:#ffe9a8;font-weight:700"' : '';
        const cnt = oo.count ? ' ×' + oo.count : ''; const fir = oo.foundInRaid ? ' (found in raid)' : '';
        const itn = oo.item && oo.item.name ? ' — ' + oo.item.name : '';
        const omaps = (oo.maps && oo.maps.length) ? ' [' + oo.maps.map(mm => mm.normalizedName.replace(/-/g, ' ')).join(', ') + ']' : '';
        return `<p${here}>• ${(oo.description || oo.type || '').replace(/</g, '&lt;')}${itn}${cnt}${fir}${omaps}</p>`;
      }).join('');
      const body = `<p style="color:#fde047;font-weight:700;font-size:11px;letter-spacing:.5px">FULL TASK — the highlighted step is at THIS marker</p>${allObj}<p style="color:var(--dim);font-size:11px">Given by ${t.trader ? t.trader.name : '?'}${t.minPlayerLevel ? ' at level ' + t.minPlayerLevel : ''} · 🎯 use Mission Focus (search the task in 🔍) for routes from your spawn</p>` +
        `<p>${mpTool('🎯 Focus this mission', 'closeDetail();setFocus(' + jsq(missionOf(t.name)) + ')')} ${mpTool('ℹ Requirements & rewards', 'taskByName(' + jsq(t.name) + ')')}</p>` +
        `<p><a href="${t.wiki || wikiUrl(t.name)}" target="_blank" rel="noopener" style="font-size:11px;color:var(--dim)">wiki (backup) ↗</a></p>`;
      const sub = (t.trader ? t.trader.name : '') + (t.minPlayerLevel ? ' · lvl ' + t.minPlayerLevel : '');
      zs.forEach(p => {
        if (qn > 400) return; qn++;
        items.qapi.push(addMarker('qapi', [p.z, p.x], t.name, sub, body)); /* searchable + counted like every other marker */
        if (S.focus) S.focusPts.push({ll: [p.z, p.x], name: t.name});
      });
    });
  });
  return qn;
}

/* ============ SIDEBAR ============ */
function mpBuildSidebar(ctx, x){
  const {cfg, items} = ctx;
  const side = document.getElementById('side'); side.innerHTML = '';
  const fi = el('input', {id: 'sidefilter', type: 'search', placeholder: 'Filter this map\'s lists…', autocomplete: 'off', spellcheck: 'false'});
  fi.value = MPG.filter || '';
  fi.oninput = () => { MPG.filter = fi.value; mpApplyFilter(); };
  fi.onkeydown = e => { if (e.key === 'Escape'){ fi.value = ''; MPG.filter = ''; mpApplyFilter(); fi.blur(); } };
  side.appendChild(fi);
  const loc = mpSec('locate', '📍 Locate yourself', true, `<div class="note">Real imagery — zoom in and match buildings, roads and parked cars to what you see in-game.${cfg.northDown && cfg.compass !== false ? ' <b>In-game compass north points DOWN on this view</b> (tarkov.dev orientation).' : ''}<br><br>Turn on <b>PMC Spawns</b> to find your numbered start. Use <b>📏 Measure</b> for distances (shows sprint time), <b>📍 Add pin</b> to save your own notes — pins persist between sessions.</div>`);
  side.appendChild(loc);
  mpMissionsPanel(ctx, x.qn);
  if (items.extract.length) section('PMC / shared extracts', items.extract, true, 'Double-tap O in raid to see which are active for you.');
  if (items.transit.length) section('Transits', items.transit, false);
  if (items.scavx.length) section('Scav extracts', items.scavx, false);
  if (items.gem.length) section('💎 Notable item spawns', items.gem, true,
    `Pink ♦ markers = famous item-spawn areas at exact building positions (the marker points at the building; the text tells you which rooms/shelves). Exact loose-loot pixels shift every wipe — these are the proven hunting grounds. Pair with the <b>Containers & stashes</b> layer for every physical container.`);
  if (items.quest.length) section('Quest guide (curated)', items.quest, true, cfg.id === 'ground-zero' ? '<em>★ Debut:</em> 5 Scav kills + 2 MP-133 (any map). All six starter quests fit in 2–3 GZ raids.' : (cfg.id === 'customs' ? '<em>★ Shortage:</em> 3 FIR Salewas. <em>★ BP Depot:</em> mark 2 BMPs + fuel tank (southern half — check task screen).' : ''));
  if (items.key.length) section('Keys & locks (' + items.key.length + ')', items.key, items.key.length <= 15);
  if (items.loot.length) section('Loot hotspots', items.loot, false);
  if (items.boss.length) section('☠ Boss spawn zones (' + items.boss.length + ')', items.boss, false, 'Red ☠ squares = centre of each zone a boss can spawn in. Click one for the spawn chance, this zone\'s share and the escorts. Zones the data lists without a position are named in the Intel panel below.');
  if (items.hazard.length) section('Hazards', items.hazard, false);
  if (items.gun.length) section('Mounted guns', items.gun, false);
  if (items.sw.length) section('Switches & levers', items.sw, false, 'Power switches and levers that open doors, extracts or systems on this map.');
  if (items.btr.length) section('BTR stops (' + items.btr.length + ')', items.btr, false, 'Turn on the <b>BTR stops</b> layer above to see them on the map.');
  if (items.land.length) section('Landmarks', items.land, false);
  if (items.pin.length) section('My pins', items.pin, false);
  if (x.conts) mpContainersPanel(ctx, x.conts);
  mpLoosePanel(ctx);
  mpIntelPanel(ctx, x.goons);
  mpHideoutPanel(ctx, x.hide);
  mpMetaPanel(ctx);
  mpAmmoPanel(ctx, x.ammo);
  const cred = el('div', {class: 'note', style: 'padding:6px 4px'},
    'Game data & imagery: <b>tarkov.dev</b> (community, CC BY-NC-SA) · game © Battlestate Games · details cross-checked with the EFT Wiki. Fan-made, personal use. Hotkeys: <b>Esc</b> exit focus · <b>S</b> spawns · <b>C</b> containers · <b>Q</b> quest rings · <b>K</b> keys · <b>right-click</b> ×2 measures. Game data rebuilds every 6 h. <u id="wipereset" style="cursor:pointer">New wipe? Reset progress</u>');
  cred.querySelector('#wipereset').onclick = mpWipeReset;
  side.appendChild(cred);
  mpApplyFilter();
}
async function mpWipeReset(){
  if (!await T.ui.confirm('New wipe reset', '<p>Clear all “done” marks and completed-task hiding?</p><p>Pins and routes are kept — you\'ll be asked about those next.</p>', 'Clear progress', true)) return;
  S.done.clear(); S.qdone.clear(); saveDone(); saveQdone();
  if (await T.ui.confirm('Pins and routes', '<p>Also delete <b>ALL</b> personal pins and routes?</p>', 'Delete pins & routes', true)){ S.pins = []; S.routes = []; S.dead = []; S.rdead = []; savePins(); }
  mpRedraw();
}
/* ===== 🎯 MISSIONS panel: level filter + focus, current AND future ===== */
function mpMissionsPanel(ctx, qn){
  const {cfg, tasks} = ctx;
  const myL = myLevel();
  const ms = mpSec('missions', '🎯 Missions on this map', true, `<div class="note">Click a mission → map isolates to it, then <b>click your spawn dot</b> for the waypoint route. ➕ combines missions · ℹ shows required items (with FIR flags) and rewards · ✓ marks a task complete (hides its rings). For any-map mission search, use the 🔍 box up top (or press /).</div>`);
  const mb = ms.querySelector('.body');
  const row = el('div', {class: 'lvlrow'}, `My level: <input id="lvlin" type="number" min="1" max="79" value="${esc(S.lvl)}"> <span>(blank = all · same as the header field)</span>`);
  row.querySelector('input').onchange = e => setLevel(e.target.value);   /* emits 'level' → header field + this map redraw */
  mb.appendChild(row);
  mb.appendChild(el('div', {class: 'note'}, S.focus
    ? `Mission focus is on: only the focused mission's markers are drawn (<b>${qn}</b> objective ring${qn === 1 ? '' : 's'}).`
    : `<b>${qn}</b> quest objective${qn === 1 ? '' : 's'} on this map — yellow rings ◎ = live objective locations from the tarkov.dev data, filtered to level ≤ <b>${myL === 99 ? 'any' : myL}</b>. Toggle the <b>Quest Objectives (live)</b> layer above to show them. Click a ring for the task + wiki link.`));
  if (S.qdone.size){
    const rs = el('div', {class: 'note'}, `✓ ${S.qdone.size} task(s) marked complete (their markers are hidden). <u style="cursor:pointer">Reset all</u>`);
    rs.querySelector('u').onclick = () => { S.qdone.clear(); saveQdone(); };
    mb.appendChild(rs);
  }
  if (S.focus){
    const xr = el('div', {class: 'item', data: {n: 'exit focus'}}, `<span class="ic" style="background:#f87171">✕</span><span class="t"><b>Exit mission focus</b><small>currently: ${S.focus.join(' + ')}</small></span>`);
    xr.onclick = () => setFocus(null); mb.appendChild(xr);
  }
  const seenM = new Set();
  CURATED.filter(c => c.map === cfg.id && c.cat === 'quest').forEach(c => {
    const g = missionOf(c.name); if (seenM.has(g)) return; seenM.add(g);
    const d = el('div', {class: 'item' + (inFocus(g) ? ' infocus' : ''), data: {n: ('mission ' + g).toLowerCase()}}, `<span class="ic" style="background:#fbbf24">★</span><span class="t"><b>${g}</b><small>guided markers · click to focus · ➕ combines missions</small></span><span class="addf" style="margin-left:auto;color:var(--quest)" title="add to / remove from the focused set">➕</span>`);
    d.onclick = () => setFocus(g);
    d.querySelector('.addf').onclick = ev => { ev.stopPropagation(); toggleFocus(g); };
    mb.appendChild(d);
  });
  const live = [];
  tasks.forEach(t => {
    let zc = 0;
    (t.objectives || []).forEach(o => {
      (o.zones || []).forEach(z => { if (z.map && cfg.norms.includes(z.map.normalizedName) && z.position) zc++; });
      (o.possibleLocations || []).forEach(pl => { if (pl.map && cfg.norms.includes(pl.map.normalizedName)) zc += (pl.positions || []).length; });
    });
    if (zc && !seenM.has(missionOf(t.name))) live.push({t, zc});
  });
  live.sort((a, b) => (a.t.minPlayerLevel || 0) - (b.t.minPlayerLevel || 0));
  live.forEach(({t, zc}) => {
    const lv = t.minPlayerLevel || 1, dn = S.qdone.has(t.name), g = missionOf(t.name);
    const d = el('div', {class: 'item' + (dn ? ' qd' : '') + (inFocus(t.name) ? ' infocus' : ''), data: {n: ('mission ' + t.name + ' ' + (t.trader ? t.trader.name : '')).toLowerCase()}},
      `<span class="ic" style="background:${lv <= myL ? '#fde047' : '#5b6a80'}">${lv}</span><span class="t"><b>${t.name}</b><small>${t.trader ? t.trader.name : ''} · lvl ${lv}${lv > myL ? ' (future)' : ''} · ${zc} spot${zc > 1 ? 's' : ''} here${dn ? ' · ✓ completed' : ''}</small></span>` +
      `<span class="addf inf" style="margin-left:auto;color:#7dd3fc" title="requirements, items and rewards">ℹ</span><span class="addf dn" style="color:#8fdc9b" title="${dn ? 'completed — click to un-mark (its rings come back)' : 'mark this task complete (hides its rings)'}">${dn ? '↩' : '✓'}</span><span class="addf add" style="color:var(--quest)" title="add to / remove from the focused set">➕</span>`);
    d.onclick = () => setFocus(g);
    d.querySelector('.inf').onclick = ev => { ev.stopPropagation(); showTaskInfo(t); };
    d.querySelector('.dn').onclick = ev => { ev.stopPropagation(); S.qdone.has(t.name) ? S.qdone.delete(t.name) : S.qdone.add(t.name); saveQdone(); };
    d.querySelector('.add').onclick = ev => { ev.stopPropagation(); toggleFocus(g); };
    mb.appendChild(d);
  });
  document.getElementById('side').appendChild(ms);
}
function mpContainersPanel(ctx, c){
  const total = Object.values(c.typeCount).reduce((a, b) => a + b, 0);
  const s = mpSec('containers', `📦 Containers & stashes (${total})`, false, `<div class="note">Turn on the <b>Containers & stashes</b> layer above, then toggle types here. <b>Hidden stashes</b> (green) are the classic loot-run route markers.</div>`);
  const bb = s.querySelector('.body');
  c.types.forEach(t => {
    const d = el('div', {class: 'item', data: {n: t.toLowerCase()}}, `<span class="ic" style="background:${c.typeColor[t]}">${c.typeCount[t] > 99 ? '99+' : c.typeCount[t]}</span><span class="t"><b>${t}</b><small>click to show/hide this type</small></span>`);
    d.onclick = () => { const on = S.groups.cont.hasLayer(c.typeGroups[t]); on ? S.groups.cont.removeLayer(c.typeGroups[t]) : S.groups.cont.addLayer(c.typeGroups[t]); d.style.opacity = on ? .35 : 1; };
    bb.appendChild(d);
  });
  document.getElementById('side').appendChild(s);
}
/* loose loot: which items have known spawn spots on this map (built when the section is opened) */
function mpLoosePanel(ctx){
  const {cfg, data} = ctx;
  if (!data || !data.loose || !data.loose.length) return;
  const s = mpSec('looseloot', `💠 Loose loot spawns (${data.loose.length} spots)`, false, `<div class="note">Small violet dots = spots where a specific item (one of at most 4) can spawn as loose loot. Turn on the <b>Loose loot spawns</b> layer above to see them all, or click an item here to highlight just its spots.</div>`);
  mpLazy(s, body => {
    const cnt = {};
    data.loose.forEach(sp => (sp[2] || []).forEach(i => { cnt[i] = (cnt[i] || 0) + 1; }));
    Object.keys(cnt).map(i => ({n: (data.looseNames || [])[i], c: cnt[i]})).filter(r => r.n).sort((a, b) => a.n.localeCompare(b.n)).forEach(r => {
      const d = el('div', {class: 'item', data: {n: r.n.toLowerCase()}}, `<span class="ic" style="background:#d8b4fe">${r.c > 99 ? '99+' : r.c}</span><span class="t"><b>${esc(r.n)}</b><small>${r.c} spot${r.c > 1 ? 's' : ''} · click to highlight</small></span>`);
      d.onclick = () => T.mapItem(cfg.id, r.n);
      body.appendChild(d);
    });
  });
  document.getElementById('side').appendChild(s);
}
/* bossDetail merged per boss name (the data lists one entry per spawn group) */
function mpBossList(data){
  const out = [], by = {};
  const src = (data && data.bossDetail && data.bossDetail.length) ? data.bossDetail : ((data && data.bosses) || []).map(b => ({name: b.boss.name, chance: b.spawnChance, zones: [], escorts: []}));
  src.forEach(b => {
    let r = by[b.name]; if (!r){ r = by[b.name] = {name: b.name, chance: 0, n: 0, zones: [], escorts: []}; out.push(r); }
    r.n++; r.chance = Math.max(r.chance, b.chance || 0);
    (b.zones || []).forEach(z => { if (z && z.name && !r.zones.some(q => q.name === z.name)) r.zones.push({name: z.name, chance: z.chance, group: b.chance, pos: !!z.position}); });
    (b.escorts || []).forEach(e => { const q = r.escorts.find(q => q.name === e.name); if (q){ q.min = Math.min(q.min, e.min); q.max = Math.max(q.max, e.max); } else r.escorts.push({name: e.name, min: e.min, max: e.max}); });
  });
  return out;
}
function mpBossHTML(b){
  const bnote = BOSS_NOTES[b.name] || '';
  let h = `<b>${esc(b.name)}</b> — ${mpPct(b.chance)}${bnote ? ': ' + bnote : ''}`;
  if (b.zones.length){
    h += '<br><span style="color:#a9bad2">Spawn zones: ' + b.zones.map(z => esc(z.name) + (b.n === 1 && z.chance != null && b.zones.length > 1 ? ' (' + mpPct(z.chance) + ' of spawns)' : '') + (z.pos ? ' 📍' : ' <i>(no map position in the data)</i>')).join(' · ') + '</span>';
  }
  const es = mpEscorts(b);
  if (es) h += '<br><span style="color:#a9bad2">Escorts: ' + es + '</span>';
  return h;
}
/* intel: description, enemies, bosses, loot focus, goon reports */
function mpIntelPanel(ctx, goons){
  const {cfg, data} = ctx;
  const bl = mpBossList(data);
  const bossHtml = bl.length ? bl.map(b => `<span data-boss="${esc(b.name)}">${mpBossHTML(b)}</span>`).join('<br><br>') + '<br><br><span style="font-size:11px">Chances are for <b>' + (S.mode === 'pvp' ? 'PvP' : 'PvE') + '</b> (mode switch in the header). 📍 = zone has a ☠ marker on the map (layer <b>Boss spawn zones</b>).</span>' : 'No boss data available.';
  const lootNote = MAP_LOOT_NOTES[cfg.id] || '';
  const desc = data && data.description ? `<i>${data.description}</i><br><br>` : '';
  const enem = data && data.enemies && data.enemies.length ? `<b>Enemies:</b> ${data.enemies.join(', ')}<br><br>` : '';
  const guide = MAP_GUIDES[cfg.id] ? '<div style="background:rgba(154,136,102,.1);border-left:3px solid #9a8866;padding:8px 10px;border-radius:0 6px 6px 0;margin-bottom:10px">🚪 ' + MAP_GUIDES[cfg.id] + '</div>' : '';
  let goon = '';
  if (goons && goons.length){
    const here = goons.find(r => r.map && cfg.norms.includes(r.map.normalizedName));
    const newest = goons[0];
    const ago = ts => { const h = (Date.now() - (+ts)) / 3600000; return h < 1 ? Math.round(h * 60) + ' min ago' : h.toFixed(1) + ' h ago'; };
    goon = '<br><br><b>🎯 Goons tracker (community reports):</b> latest sighting on <b>' + (newest.map ? newest.map.normalizedName : '?') + '</b> ' + ago(newest.timestamp) + '.';
    if (here) goon += ' Reported on <b>THIS map</b> ' + ago(here.timestamp) + ' — stay sharp.';
  }
  const s = mpSec('intel', `Intel — bosses & loot focus${MAP_GUIDES[cfg.id] ? ' · 🚪 entry guide' : ''}`, false, `<div class="note" id="intelnote">${guide}${desc}${enem}${lootNote ? '<b>🎒 Loot focus:</b> ' + lootNote + '<br><br>' : ''}${bossHtml}${goon}</div>`);
  document.getElementById('side').appendChild(s);
}
/* hideout shopping list, aggregated once per data file */
function mpHideList(st){
  const ix = mpIndex();
  if (ix && ix.hide) return ix.hide;
  if (!st) return null;
  const agg = {};
  st.forEach(stn => (stn.levels || []).forEach(lv => (lv.itemRequirements || []).forEach(r => {
    const n = r.item && r.item.name; if (!n) return;
    if (/^(Roubles|Dollars|Euros)$/.test(n)) return;
    if (!agg[n]) agg[n] = {n, c: 0, st: [], p: r.item.avg24hPrice || 0, ic: r.item.iconLink || ''};
    agg[n].c += r.count; agg[n].st.push(`${stn.name} L${lv.level} ×${r.count}`);
  })));
  const list = Object.values(agg).sort((a, b) => (b.c * b.p) - (a.c * a.p));
  if (ix) ix.hide = list;
  S.hideList = list;
  return list;
}
function mpHideDetail(it){
  openDetail({cat: 'loot', name: it.n, sub: 'Needed: ' + it.c + (it.p ? ' · ≈' + fmt(it.p) + '₽ each (' + fmt(it.c * it.p) + '₽ total)' : ''), body: (it.ic ? `<img class="iico" src="${it.ic}" style="float:right;width:52px;height:52px">` : '') + '<p><b>Hideout items never need Found-in-Raid</b> — buying them off the flea works.</p><p>' + it.st.join('<br>') + `</p><p><a href="${wikiUrl(it.n)}" target="_blank" rel="noopener">Item wiki page ↗</a></p>`});
}
function mpHideoutPanel(ctx, st){
  const list = mpHideList(st);
  const s = mpSec('hideout', '🏠 Hideout item needs' + (list ? ` — ${list.length} items` : ''), false, `<div class="note">${ALWAYS_TAKE}</div><div class="body2" style="padding:2px 6px 8px"></div>`);
  mpLazy(s, body => {
    const box = body.querySelector('.body2');
    if (!list){ box.innerHTML = '<div class="note">Could not load live hideout data (internet needed).</div>'; return; }
    const totalCost = list.reduce((a, it) => a + it.c * it.p, 0);
    box.innerHTML = `<div class="note">Sorted by total flea value — the top entries are the ones worth grabbing on sight. Full remaining shopping list ≈ <b>${fmt(totalCost)}₽</b> at live flea prices.</div>`;
    list.forEach(it => {
      const d = el('div', {class: 'item', data: {n: it.n.toLowerCase()}}, `${it.ic ? `<img class="iico" src="${it.ic}" loading="lazy">` : `<span class="ic" style="background:#c8aa6e">${it.c}</span>`}<span class="t"><b>${it.n}</b><small>need ×${it.c} · ${it.st.length} upgrade${it.st.length > 1 ? 's' : ''}${it.p ? ' · ≈' + fmt(it.p) + '₽ each' : ''} · <b style="color:#8fdc9b">no FIR needed</b></small></span>`);
      d.onclick = () => mpHideDetail(it);
      box.appendChild(d);
    });
  });
  document.getElementById('side').appendChild(s);
}
function mpMetaPanel(){
  const s = mpSec('meta', '🏆 Meta tier list — guns & ammo (last reviewed 1.0.6)', false, `<div class="note">Community-ranked meta as of <b>mid-July 2026</b>, weighed across recoil control, ergonomics, ammo penetration/damage, velocity, mod cost and availability. This is the compact version — open the <b>🔫 Weapons</b> tab up top for the full-screen tier list with images, stats and live prices, <b>🔧 Builds</b> for part-by-part builds, and <b>🎒 My Kit</b> to check what you're carrying.</div>`);
  mpLazy(s, b => {
    T.META_TIERS.forEach(([tier, color, rows]) => {
      rows.forEach(([nm, why]) => {
        const d = el('div', {class: 'item', data: {n: ('tier ' + tier + ' ' + nm).toLowerCase()}}, `<span class="ic" style="background:${color}">${tier}</span><span class="t"><b>${nm}</b><small>click for build & reasoning</small></span>`);
        d.onclick = () => openDetail({cat: 'gun', name: '[' + tier + '-tier] ' + nm, sub: 'Meta assessment · community tiers last reviewed for 1.0.6 (July 2026) · stats are current data', body: '<p>' + why + '</p><p style="font-size:11px;color:var(--dim)">Weighting: pen/damage of best available ammo > recoil control > ergonomics > velocity/range > cost & mod availability. Metas shift each patch — cross-check the 🎯 AP list (live) when a new patch drops.</p>'});
        b.appendChild(d);
      });
    });
  });
  document.getElementById('side').appendChild(s);
}
function mpAmmoPanel(ctx, am){
  const s = mpSec('ammo', '🔫 Ammo cheat sheet', false, `<div class="lvlrow">Caliber: <select id="calsel" style="flex:1;padding:4px;border:1px solid var(--line);border-radius:5px;background:#10141b;color:var(--text)"></select></div><div class="body3" style="padding:2px 6px 8px"></div>`);
  mpLazy(s, body => {
    const box = body.querySelector('.body3');
    if (!am || !am.length){ box.innerHTML = '<div class="note">Could not load ammo data (internet needed).</div>'; return; }
    const sel = body.querySelector('#calsel');
    const cals = [...new Set(am.map(a => a.caliber).filter(Boolean))].sort();
    sel.appendChild(el('option', {value: '__AP'}, '🎯 BEST ARMOR-PIERCING (buyable)'));
    cals.forEach(c => sel.appendChild(el('option', {value: c}, esc(c.replace('Caliber', '')))));
    const pc = p => p >= 40 ? '#4ade80' : (p >= 25 ? '#facc15' : '#f87171');
    const row = a => `<div class="item">${a.item.iconLink ? `<img class="iico" src="${a.item.iconLink}" loading="lazy">` : `<span class="ic" style="background:${pc(a.penetrationPower)}">${a.penetrationPower}</span>`}<span class="t"><b>${a.item.name}</b><small>pen <b style="color:${pc(a.penetrationPower)}">${a.penetrationPower}</b> · dmg ${a.damage} · ${bestSeller(a.item)}</small></span></div>`;
    const show = () => {
      if (sel.value === '__AP'){
        const list = am.filter(a => a.penetrationPower >= 37 && (a.item.buyFor || []).some(o => o.vendor && o.vendor.name !== 'Flea Market')).sort((a, b) => b.penetrationPower - a.penetrationPower).slice(0, 14);
        box.innerHTML = '<div class="note">Every trader-buyable round with 37+ pen, best first — the armor-killer shopping list.</div>' + list.map(row).join('');
        return;
      }
      const list = am.filter(a => a.caliber === sel.value).sort((a, b) => b.penetrationPower - a.penetrationPower).slice(0, 8);
      box.innerHTML = list.map(row).join('') + '<div class="note">Sorted by penetration. Green ≥40 pen punches class-4+ armor · yellow ≥25 · red = flesh rounds. Seller shown = cheapest trader (loyalty level applies in-game).</div>';
    };
    sel.onchange = show;
    sel.value = '__AP'; show();
  });
  document.getElementById('side').appendChild(s);
}

/* ============ AFTER DRAW: things a cross-map jump asked for ============ */
function mpAfterDraw(ctx){
  if (S.focus && S.guideStart && S.guideStart.map === ctx.cfg.id && S.focusPts.length){ try{ drawGuide(S.guideStart.ll); }catch(e){} }
  const p = MPG.pend; MPG.pend = {};
  if (p.layer) mpLayerSet(p.layer, true, false);
  if (p.place && p.place.map === ctx.cfg.id) mpShowPlace(p.place);
  if (p.boss) mpShowBoss(p.boss);
  if (p.item && p.item.map === ctx.cfg.id) mpShowItem(p.item.name);
}
function mpShowPlace(pl){
  if (!S.leaf) return;
  mpLayerSet('lbl', true, false);
  /* floor-banded labels (Interchange, Labs): switch to a floor that actually shows this one */
  const wins = FLOOR_WINDOWS[S.cfg.id];
  if (wins && MPG.setFloor && pl.top != null){
    const cur = wins[MPG.floor || (S.cfg.baseName || 'Ground')];
    if (cur && !(pl.bot <= cur[1] && pl.top >= cur[0])){ const f = Object.keys(wins).find(k => pl.bot <= wins[k][1] && pl.top >= wins[k][0]); if (f) MPG.setFloor(f); }
  }
  try{ S.leaf.setView(pl.ll, Math.min(S.cfg.mxz - 0.5, 4.5)); }catch(e){}
  openDetail({cat: 'lbl', name: pl.name, sub: 'Place name · ' + esc(S.cfg.label), body: '<p>The ring marks <b>' + esc(pl.name) + '</b> on the ' + esc(S.cfg.label) + ' map. Place names come from the community map art — turn the <b>Place names</b> layer on/off above.</p>', _ll: pl.ll, _nodone: true});
}
function mpShowBoss(name){
  const data = DB.map(S.cfg.id);
  mpLayerSet('boss', true, false);
  const zone = (S.items.boss || []).find(m => m.name === name);
  if (zone){
    try{ const pts = S.items.boss.filter(m => m.name === name).map(m => m._ll); pts.length > 1 ? S.leaf.fitBounds(L.latLngBounds(pts).pad(0.5)) : S.leaf.setView(pts[0], Math.min(S.cfg.mxz - 0.5, 4)); }catch(e){}
  }
  const s = mpOpenSec('intel');
  if (s){ const e = [...s.querySelectorAll('[data-boss]')].find(x => x.dataset.boss === name); if (e){ e.classList.add('bosshi'); try{ e.scrollIntoView({block: 'center'}); }catch(err){} } }
  const b = mpBossList(data).find(x => x.name === name);
  if (zone) openDetail(zone);
  else if (b) openDetail({cat: 'boss', name: b.name, sub: esc(S.cfg.label) + ' · ' + mpPct(b.chance) + ' (' + (S.mode === 'pvp' ? 'PvP' : 'PvE') + ')', body: '<p>' + mpBossHTML(b) + '</p><p style="font-size:11px;color:var(--dim)">The game data gives no map position for this boss\'s spawn zones on this map, so there is no ☠ marker — the zone names above are all it lists.</p>'});
}
/* highlight every loose-loot spot of one item */
function mpClearItem(){
  if (MPG.itemHi && S.leaf){ try{ S.leaf.removeLayer(MPG.itemHi); }catch(e){} }
  MPG.itemHi = null;
  const fb = document.getElementById('focusbar'); if (fb){ if (S.focus) mpFocusBar(); else if (!EXR.on) fb.style.display = 'none'; }
}
function mpShowItem(name){
  if (!mpActive()) return;
  mpClearItem();
  const cfg = S.cfg, data = DB.map(cfg.id);
  const names = (data && data.looseNames) || [];
  let idx = names.findIndex(n => (n || '').toLowerCase() === String(name || '').toLowerCase());
  if (idx < 0) idx = names.findIndex(n => fz(n, name));
  const spots = idx < 0 ? [] : (data.loose || []).filter(sp => (sp[2] || []).includes(idx));
  if (!spots.length){
    note('info', '<b>' + esc(name) + '</b> has no known loose-loot spawn spot on ' + esc(cfg.label) + '. Why you see this: the game data lists no “tight” spawn point (a spot with 4 or fewer possible items) for it on this map — it may still drop from containers or wider loot pools.', 9000);
    return;
  }
  const g = L.layerGroup();
  spots.forEach(sp => {
    const ll = [sp[1], sp[0]];
    L.marker(ll, {icon: L.divIcon({className: '', html: '<div class="itemhi">💎</div>', iconSize: [30, 30], iconAnchor: [15, 15]}), zIndexOffset: 1700})
      .on('click', () => openDetail(mpLooseDetail(cfg, data, sp))).addTo(g);
  });
  g.addTo(S.leaf); MPG.itemHi = g;
  const fb = document.getElementById('focusbar');
  if (fb){ fb.innerHTML = `💎 <b>${esc(names[idx])}</b> — ${spots.length} known loose-loot spawn spot${spots.length > 1 ? 's' : ''} on ${esc(cfg.label)} (pink rings). Not every spot has it every raid. <u onclick="mpClearItem()">✕ clear</u>`; fb.style.display = 'block'; }
  try{ const bb = L.latLngBounds(spots.map(sp => [sp[1], sp[0]])); spots.length > 1 ? S.leaf.fitBounds(bb.pad(0.3)) : S.leaf.setView(bb.getCenter(), Math.min(cfg.mxz - 0.5, 4.5)); }catch(e){}
}
T.mapItem = function(mapId, itemName){
  const cfg = mpCfg(mapId);
  closeDetail();
  if (mpActive() && S.cfg && S.cfg.id === cfg.id){ mpShowItem(itemName); return; }
  MPG.pend.item = {map: cfg.id, name: itemName};
  renderMap(cfg.id);
};

/* ============ PUBLIC: renderMap ============ */
/* Map switches always go through the URL hash (Back/Forward work); a call for the map already on screen redraws it. */
function renderMap(id, keepView){
  const cfg = mpCfg(id);
  if (T.route.page !== 'map' || mpRouteId() !== cfg.id || !document.getElementById('mapbar')){ T.go(T.href('map', cfg.id)); return Promise.resolve(); }
  return mpDrawSafe(cfg.id, keepView);
}

/* ============ SEARCH INDEX + PROVIDERS (global header search) ============ */
function mpIndex(){
  const d = DB.data; if (!d) return null;
  if (MPG.idx && MPG.idx.d === d) return MPG.idx;
  const ix = MPG.idx = {d, ex: [], locks: [], boss: [], hide: null};
  MAPS.forEach(mp => {
    const m = (d.maps || {})[mp.id]; if (!m) return;
    const se = {}, sk = {};
    (m.extracts || []).forEach(e => { if (!e.name || !e.position) return; const k = e.name + '|' + e.faction; if (se[k]) return; se[k] = 1; ix.ex.push({n: e.name, f: e.faction, map: mp}); });
    (m.locks || []).forEach(l => { const n = l.key && l.key.name; if (!n || !l.position || sk[n]) return; sk[n] = 1; ix.locks.push({n, map: mp, t: l.lockType, p: l.key.avg24hPrice, ic: l.key.iconLink}); });
    mpBossList(m).forEach(b => ix.boss.push({n: b.name, c: b.chance, zones: b.zones.length, map: mp}));
  });
  return ix;
}
const mpTop = (arr, n) => arr.sort((a, b) => a.s - b.s).slice(0, n || 8);
/* On this map */
T.search.add(q => {
  if (!mpActive()) return [];
  const out = [], seen = new Set();
  Object.values(S.items || {}).flat().forEach(m => {
    if (!m || !m._ll) return;
    const key = m.cat + m.name; if (seen.has(key)) return;
    if (!fz(m.name + ' ' + (m.sub || ''), q)) return;
    seen.add(key);
    out.push({g: 'On this map', s: fzScore(m.name, q), ic: m.cat === 'quest' ? '★' : (m.cat === 'key' ? 'K' : (m.cat === 'boss' ? '☠' : '●')), color: colorOf(m.cat) || '#8b98ab', t: m.name, sub: (CATS[m.cat] || {}).label || m.cat,
      run: () => { mpLayerSet(m.cat, true, false); try{ S.leaf.setView(m._ll, Math.min(S.cfg.mxz - 0.5, 4.5)); }catch(e){} openDetail(m); }});
  });
  return mpTop(out);
});
/* Missions (all maps) */
T.search.add(q => {
  const out = [], myL = myLevel();
  (S.tasks || []).forEach(t => {
    const tr = t.trader ? t.trader.name : '';
    if (!fz(t.name + ' ' + tr, q)) return;
    const s = fzScore(t.name, q);
    out.push({t, tr, s: s === 9 ? 4 : s});
  });
  return mpTop(out).map(({t, tr, s}) => {
    const norms = mpTaskNorms(t), mi = norms.length ? mapOfNorm(norms[0]) : null, lv = t.minPlayerLevel || 1;
    return {g: 'Missions', s, ic: String(lv), color: mi ? (lv <= myL ? '#fde047' : '#9aa6b8') : '#5b6a80', t: esc(t.name),
      sub: esc(tr) + ' · lvl ' + lv + (S.qdone.has(t.name) ? ' · ✓ completed' : '') + (mi ? ' · 📍 ' + esc(mi.label) + ' — jump & focus' : ' · no map zones — opens requirements'),
      run: () => { mi ? focusOnMap(mi.id, missionOf(t.name)) : showTaskInfo(t); }};
  });
});
/* Extracts (all maps) */
T.search.add(q => {
  const ix = mpIndex(); if (!ix) return [];
  const out = [];
  ix.ex.forEach(e => { if (!fz(e.n, q)) return; out.push({g: 'Extracts', s: fzScore(e.n, q), ic: e.n[0], color: e.f === 'scav' ? '#7dd3fc' : (e.f === 'shared' ? '#38bdf8' : '#4ade80'), t: esc(e.n), sub: esc(e.map.label) + ' · ' + (e.f === 'pmc' ? 'PMC' : (e.f === 'scav' ? 'Scav only' : 'All factions / shared')), run: () => gotoMarker(e.map.id, e.n)}); });
  return mpTop(out);
});
/* Keys & locked doors (all maps) + curated key / key-spawn markers */
T.search.add(q => {
  const ix = mpIndex(); const out = [];
  if (ix) ix.locks.forEach(l => { if (!fz(l.n, q)) return; out.push({g: 'Keys & locked doors', s: fzScore(l.n, q), img: l.ic || null, ic: '🔑', color: '#22d3ee', t: esc(l.n), sub: 'opens a ' + esc(l.t || 'lock') + ' on ' + esc(l.map.label) + (l.p ? ' · flea ≈' + fmt(l.p) + '₽' : '') + ' — show the door', run: () => keyOpen(l.n)}); });
  CURATED.forEach(c => {
    if (!(c.cat === 'key' || (c.cat === 'gem' && /key|keycard/i.test(c.name)))) return;
    if (!fz(c.name, q)) return;
    const mp = MAPS.find(m => m.id === c.map);
    out.push({g: 'Keys & locked doors', s: fzScore(c.name, q) + .5, ic: c.cat === 'gem' ? '💎' : '🔑', color: colorOf(c.cat), t: c.name, sub: (mp ? esc(mp.label) : '') + ' · ' + (c.cat === 'gem' ? 'researched key spawn' : 'guide marker'), run: () => mpGotoCurated(c)});
  });
  return mpTop(out);
});
/* Bosses (all maps) */
function mpGotoBoss(mapId, name){
  if (T.pages.bosses){ T.go(T.href('bosses', name)); return; }
  if (mpActive() && S.cfg.id === mapId){ mpShowBoss(name); return; }
  MPG.pend.layer = 'boss'; MPG.pend.boss = name;
  renderMap(mapId);
}
T.search.add(q => {
  const ix = mpIndex(); if (!ix) return [];
  const out = [], mode = S.mode === 'pvp' ? 'PvP' : 'PvE';
  ix.boss.forEach(b => { if (!fz(b.n, q)) return; out.push({g: 'Bosses', s: fzScore(b.n, q) + (1 - b.c) * .4, ic: '☠', color: '#ef4444', t: esc(b.n) + ' — ' + esc(b.map.label), sub: mpPct(b.c) + ' spawn chance (' + mode + ')' + (b.zones ? ' · ' + b.zones + ' spawn zone' + (b.zones > 1 ? 's' : '') : ''), run: () => mpGotoBoss(b.map.id, b.n)}); });
  return mpTop(out);
});
/* Places (map labels, all maps) */
T.search.add(q => {
  const out = [];
  MAPS.forEach(mp => {
    const seen = {};
    (MAP_LABELS[mp.id] || []).forEach(l => {
      const txt = l[2]; if (!txt || seen[txt] || !fz(txt, q)) return; seen[txt] = 1;
      out.push({g: 'Places', s: fzScore(txt, q), ic: '⌖', color: '#a9bad2', t: esc(txt), sub: esc(mp.label) + ' · place name — pan the map there', run: () => {
        const pl = {map: mp.id, ll: [l[1], l[0]], name: txt, top: l[4], bot: l[5]};
        if (mpActive() && S.cfg.id === mp.id) mpShowPlace(pl); else{ MPG.pend.place = pl; renderMap(mp.id); }
      }});
    });
  });
  return mpTop(out);
});
/* Guides (curated markers, all maps) */
function mpGotoCurated(c){
  /* mission focus hides other missions' markers — leave it so the target can be drawn */
  if (S.focus && c.cat === 'quest' && !inFocus(c.name)){ S.focus.push(missionOf(c.name)); S.guide = null; mpSaveFocus(); S.pendingHi = (c.name || '').toLowerCase(); if (mpActive() && S.cfg.id === c.map) mpDrawSafe(c.map, true); else renderMap(c.map); return; }   /* add it to the locked focus instead of dropping the focus */
  gotoMarker(c.map, c.name);
}
T.search.add(q => {
  const out = [], seen = {};
  CURATED.forEach(c => {
    if (c.fb || !c.name || !fz(c.name, q)) return;
    const k = c.map + '|' + c.name; if (seen[k]) return; seen[k] = 1;
    const mp = MAPS.find(m => m.id === c.map);
    out.push({g: 'Guides', s: fzScore(c.name, q), ic: c.cat === 'quest' ? '★' : (c.cat === 'gem' ? '💎' : (c.cat === 'key' ? '🔑' : '●')), color: colorOf(c.cat) || '#8b98ab', t: c.name, sub: (mp ? esc(mp.label) : '') + ' · ' + ((CATS[c.cat] || {}).label || c.cat) + (c.sub ? ' · ' + c.sub : ''), run: () => mpGotoCurated(c)});
  });
  return mpTop(out);
});
/* Hideout item needs */
T.search.add(q => {
  const list = mpHideList(DB.data && DB.data.hideout); if (!list) return [];
  const out = [];
  list.forEach(it => { if (!fz(it.n, q)) return; out.push({g: 'Hideout', s: fzScore(it.n, q), img: it.ic || null, ic: '×' + it.c, color: '#c8aa6e', t: esc(it.n), sub: 'hideout: need ' + it.c + (it.p ? ' · ≈' + fmt(it.p) + '₽ each' : '') + ' · no FIR needed', run: () => mpHideDetail(it)}); });
  return mpTop(out);
});

/* ============ HOTKEYS (map page only; "/" , Ctrl+K and Esc-closes-detail live in core.js) ============ */
document.addEventListener('keydown', e => {
  if (T.route.page !== 'map' || e.ctrlKey || e.metaKey || e.altKey) return;
  const ae = document.activeElement;
  if (ae && (/INPUT|TEXTAREA|SELECT/.test(ae.tagName) || ae.isContentEditable)) return;
  if (document.querySelector('.modal-back')) return;
  const k = (e.key || '').toLowerCase();
  const catBtn = cat => { const b = document.querySelector('#layerrow .tg[data-cat="' + cat + '"]'); if (b) b.click(); };
  if (k === 'escape'){
    const d = document.getElementById('detail');
    if (d && d.classList.contains('open')) return;   /* core closes the drawer first; the next Esc lands here */
    if (EXR.on) clearExFocus();
    else if (MPG.itemHi) mpClearItem();   /* Esc never exits mission focus — only the ✕ does */
  }
  else if (k === 'c') catBtn('cont');
  else if (k === 's') catBtn('spawn');
  else if (k === 'q') catBtn('qapi');
  else if (k === 'k') catBtn('key');
});

/* ============ EVENTS: keep the map in step with the rest of the app ============ */
T.on('data', () => { MPG.idx = null; MPG.noData = null; mpRedrawSoon(); });      /* mode switch / data reload */
T.on('level', () => { const i = document.getElementById('lvlin'); if (i && i.value !== S.lvl) i.value = S.lvl; mpRedrawSoon(); });
T.on('qdone', () => mpRedrawSoon());

/* ============ PAGE ============ */
T.registerPage({
  id: 'map', label: 'Map', icon: '🗺', order: 1,
  desc: 'interactive maps — extracts, keys, quests, bosses, loot',
  render(root, args, samePage){
    const cfg = mpCfg((args && args[0]) || LS.raw('tkm_last') || 'customs');
    const fresh = !samePage || !document.getElementById('mapbar');
    if (fresh) mpBuildSkeleton(root);
    mpDrawSafe(cfg.id, !fresh && MPG.drawn === cfg.id && !!S.leaf);
  },
  leave(){
    clearTimeout(MPG.redrawT);
    MPG.tok++;                       /* cancels any draw still waiting on data */
    mpTeardown();
    MPG.drawn = null;
    S.measure.on = false; S.pinMode = false; S.route.on = false; S.route.pts = [];
    S.groups = {};
  }
});
