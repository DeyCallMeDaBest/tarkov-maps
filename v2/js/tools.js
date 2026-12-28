"use strict";
/* tools.js — the four map tools that talk to something outside the page:
     👥 Squad       friends share pins / routes / delete-marks through one anonymous jsonblob.com document (no accounts)
     📡 Track me    reads screenshot FILENAMES in the player-picked Screenshots folder → "YOU" marker with heading
     📜 Auto-map    reads the game's own application log in the player-picked Logs folder → switches map when a raid loads
     ⇄ Share pins   export / import pins as a text code
   SAFETY (hard rule): browser-only. The only file access is the File System Access API, opened read-only, on a folder
   the player explicitly picks, and only for files the game itself writes (screenshot names, application log).
   Nothing here touches the game process, memory, network traffic or any other part of the disk.
   Loaded after core.js and map.js; must also load cleanly when map.js is absent. */

/* ---------- file-private helpers (tl_ prefix: all scripts share one global scope) ---------- */
T.mapTools = T.mapTools || [];
function tl_addTool(def){ if (typeof T.addMapTool === 'function') T.addMapTool(def); else T.mapTools.push(def); }
const tl_el = id => document.getElementById(id);
const tl_path = p => '<code style="display:block;margin:4px 0 8px;padding:6px 8px;background:#0b0e12;border:1px solid #2a3342;border-radius:6px;word-break:break-all;color:#e6edf7">' + esc(p) + '</code>';
const tl_mapLabel = id => { const m = MAPS.find(x => x.id === id); return m ? m.label : id; };
const tl_onMapPage = () => !T.route || T.route.page === 'map' || T.route.page == null;
const tl_sleep = ms => new Promise(r => setTimeout(r, ms));
/* redraw the current map (keeping the view) — but never while the player is mid-click on a pin / measure / route */
function tl_rerender(){
  if (typeof renderMap !== 'function' || !S.cfg || !tl_onMapPage()) return;
  if (S.pinMode || (S.measure && S.measure.on) || (S.route && S.route.on)) return;
  try{ renderMap(S.cfg.id, true); }catch(e){ console.warn('tools: map redraw', e); }
}
function tl_gotoMap(id){
  if (typeof renderMap === 'function') renderMap(id);
  else if (T.pages && T.pages.map) T.go(T.href('map', id));
}
const tl_noFs = feature => T.ui.alert(feature + ' needs Chrome or Edge on a computer',
  '<p><b>This browser cannot watch a folder.</b> ' + esc(feature) + ' works by reading file names in a folder you pick, and only desktop <b>Chrome</b> and <b>Edge</b> offer that (the “File System Access” feature). Firefox, Safari and phone/tablet browsers do not.</p>' +
  '<p>Open this same page in Chrome or Edge on the PC you play on and click the button again. Everything else in the app works here as normal.</p>');
function tl_paint(id, text, on){ const b = tl_el(id); if (b){ b.textContent = text; b.classList.toggle('on', !!on); } }

/* ================= NAME (shown on pins / routes you share) =================
   v1 asked with a blocking prompt(). Modals are async, so: myName() stays SYNCHRONOUS (map code calls it inline while
   building a pin) and returns the stored name; the question itself is asked by tl_askName() when a squad is joined or
   created, so a name always exists before myName() matters. Same key (tkm_name), same 16-char limit, same 'PMC' default. */
function myName(){
  if (!S.name){ S.name = 'PMC'; LS.set('tkm_name', S.name); }
  return S.name;
}
async function tl_askName(force){
  if (S.name && !force) return S.name;
  const v = await T.ui.prompt('Your name', {text: 'Shown on the pins and routes you drop, so your squad knows whose they are. Up to 16 characters.', value: S.name || '', placeholder: 'PMC', max: 16, ok: 'Save'});
  if (v == null && S.name) return S.name;
  S.name = (String(v || '').trim() || 'PMC').slice(0, 16);
  LS.set('tkm_name', S.name);
  return S.name;
}

/* ================= SQUAD SYNC (free anonymous JSON storage: jsonblob.com) =================
   Wire format is unchanged from v1 so existing squads keep working:
     create: POST {pins:[],dead:[],v:1}  → id from the Location header
     sync:   GET, merge, PUT {pins,dead,routes,rdead,v:2}
     pin   = {id,map,x,z,name≤28,text≤300,by≤16}     route = {id,map,name≤28,by≤16,pts:[[lat,lng]…≤60]} */
const SQ_URL = id => 'https://jsonblob.com/api/jsonBlob/' + id;
let tl_sqFails = 0, tl_sqBad = false, tl_sqErrShown = false;
const tl_sqLabel = () => !S.squad ? '👥 Squad' : (tl_sqBad ? '👥 Squad ⚠' : '👥 Squad ✓');
const tl_sqPaint = () => { const b = tl_el('sqbtn'); if (b) b.textContent = tl_sqLabel(); };
/* one quiet retry for dropped connections / 5xx, so a single blip is not reported as a failure */
async function tl_sqFetch(url, opts){
  let lastErr = null;
  for (let i = 0; i < 2; i++){
    try{
      const r = await fetch(url, opts);
      if (r.ok || (r.status >= 400 && r.status < 500)) return r;
      lastErr = new Error('HTTP ' + r.status);
    }catch(e){ lastErr = e; }
    if (i === 0) await tl_sleep(700);
  }
  throw lastErr || new Error('network');
}
async function squadCreate(){
  const r = await tl_sqFetch('https://jsonblob.com/api/jsonBlob', {method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'}, body: JSON.stringify({pins: [], dead: [], v: 1})});
  if (!r.ok) throw new Error('create failed');
  const loc = r.headers.get('Location') || r.headers.get('location') || r.headers.get('X-jsonblob') || r.headers.get('x-jsonblob');
  if (!loc) throw new Error('no id returned');
  return loc.split('/').pop();
}
/* → true when the round-trip worked, false when it failed, undefined when skipped (no squad / already running) */
async function squadSync(force){
  if (!S.squad || S.syncBusy) return;
  S.syncBusy = true;
  let ok = false;
  try{
    const r = await tl_sqFetch(SQ_URL(S.squad), {headers: {'Accept': 'application/json'}});
    if (!r.ok){ const e = new Error('fetch ' + r.status); e.status = r.status; throw e; }
    let doc = await r.json();
    if (!doc || typeof doc !== 'object') doc = {pins: [], dead: []};
    const dead = new Set([...(doc.dead || []), ...S.dead]);
    const all = {};
    [...(doc.pins || []), ...S.pins].forEach(p => {
      if (!p || !p.id || dead.has(p.id)) return;
      if (typeof p.x !== 'number' || typeof p.z !== 'number' || typeof p.map !== 'string') return;
      all[p.id] = {id: p.id, map: p.map, x: p.x, z: p.z, name: String(p.name || 'Pin').slice(0, 28), text: String(p.text || '').slice(0, 300), by: String(p.by || '').slice(0, 16)};
    });
    const merged = Object.values(all);
    const rdead = new Set([...(doc.rdead || []), ...S.rdead]);
    const rall = {};
    [...(doc.routes || []), ...S.routes].forEach(rt => {
      if (!rt || !rt.id || rdead.has(rt.id) || !Array.isArray(rt.pts) || typeof rt.map !== 'string') return;
      rall[rt.id] = {id: rt.id, map: rt.map, name: String(rt.name || 'Route').slice(0, 28), by: String(rt.by || '').slice(0, 16), pts: rt.pts.slice(0, 60).map(p => [+p[0] || 0, +p[1] || 0])};
    });
    const rmerged = Object.values(rall);
    const localChanged = (JSON.stringify(merged.map(p => p.id).sort()) !== JSON.stringify(S.pins.map(p => p.id).sort())) || (JSON.stringify(rmerged.map(x => x.id).sort()) !== JSON.stringify(S.routes.map(x => x.id).sort()));
    const remoteStale = force || ((doc.pins || []).length !== merged.length) || ((doc.dead || []).length !== dead.size) || ((doc.routes || []).length !== rmerged.length) || ((doc.rdead || []).length !== rdead.size);
    S.pins = merged; S.dead = [...dead]; S.routes = rmerged; S.rdead = [...rdead]; savePins();
    if (remoteStale){
      const pr = await tl_sqFetch(SQ_URL(S.squad), {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({pins: merged, dead: [...dead], routes: rmerged, rdead: [...rdead], v: 2})});
      if (!pr.ok){ const e = new Error('save ' + pr.status); e.status = pr.status; throw e; }
    }
    if (localChanged) tl_rerender();
    ok = true;
    if (tl_sqErrShown){
      clearNotes('err');
      note('ok', '<b>Squad sync is back.</b> Why you see this: the sync service was unreachable a moment ago and has now answered — pins and routes are shared again.', 6000);
    }
    tl_sqFails = 0; tl_sqBad = false; tl_sqErrShown = false;
  }catch(e){
    console.warn('squad sync', e);
    tl_sqFails++; tl_sqBad = true;
    const gone = e && e.status === 404;
    /* background sync: stay quiet for the first failures (the ⚠ on the button is enough), speak up once after 3 in a row */
    if (!force && !tl_sqErrShown && (gone || tl_sqFails >= 3)){
      tl_sqErrShown = true;
      note('err', gone
        ? '<b>Squad code not found.</b> Why you see this: the sync service has no squad with your code (jsonblob.com deletes squads nobody has used for a while, or the code was mistyped). Your own pins and routes are safe on this device. Fix: click <b>👥 Squad</b> → Leave, then create a new squad and send the new code to your friends.'
        : '<b>Squad sync is not getting through.</b> Why you see this: jsonblob.com (the free service that carries squad pins) did not answer ' + tl_sqFails + ' times in a row. Your pins and routes are safe on this device and the app keeps retrying every 30 s. Meanwhile <b>⇄ Share pins</b> still works for trading pins by code.', 20000);
    }
  }
  S.syncBusy = false;
  tl_sqPaint();
  return ok;
}
function squadLoop(){
  if (S.syncTimer){ clearInterval(S.syncTimer); S.syncTimer = null; }
  if (S.squad) S.syncTimer = setInterval(() => squadSync(false), 30000);
}
function tl_codeBox(code){
  return '<div style="display:flex;gap:8px;align-items:center;margin:6px 0 10px"><input class="modal-in tl-code" readonly value="' + esc(code) + '" style="font-family:monospace"><button class="btn tl-copy" type="button">Copy</button></div>';
}
function tl_wireCopy(box){
  const i = box.querySelector('.tl-code'), b = box.querySelector('.tl-copy'); if (!i || !b) return;
  i.onfocus = () => i.select();
  b.onclick = async () => {
    let done = false;
    try{ if (navigator.clipboard && navigator.clipboard.writeText){ await navigator.clipboard.writeText(i.value); done = true; } }catch(e){}
    if (!done){ i.focus(); i.select(); try{ done = document.execCommand && document.execCommand('copy'); }catch(e){} }
    b.textContent = done ? 'Copied ✓' : 'Press Ctrl+C';
  };
}
function tl_squadLeave(){
  S.squad = ''; LS.set('tkm_squad', '');
  squadLoop();
  tl_sqFails = 0; tl_sqBad = false; tl_sqErrShown = false;
  tl_sqPaint();
}
async function squadButton(){
  if (S.squad){
    const v = await T.ui.modal({
      title: '👥 Squad active',
      html: '<p><b>Your squad code</b> — send it to friends. They click <b>👥 Squad</b>, paste it and press Join:</p>' + tl_codeBox(S.squad) +
        '<p>Pins, saved routes and deletions sync automatically about every 30 seconds for everyone using this code. No accounts — anyone who has the code can see and add pins, so only share it with your squad.</p>' +
        '<p>Your name on pins: <b>' + esc(S.name || 'PMC') + '</b>' + (tl_sqBad ? '<br><span class="bad">⚠ The last sync did not get through — retrying automatically.</span>' : '') + '</p>',
      buttons: [{label: 'Leave squad', kind: 'danger', value: 'leave'}, {label: 'Change name', value: 'name'}, {label: 'Sync now', value: 'sync'}, {label: 'Close', kind: 'primary', value: null}],
      onOpen: tl_wireCopy
    });
    if (v === 'leave'){
      const yes = await T.ui.confirm('Leave the squad?', '<p>This device stops syncing with the squad. <b>Your local pins and routes are kept</b>, and the squad keeps its copy. You can rejoin later with the same code.</p>', 'Leave squad', true);
      if (yes){ tl_squadLeave(); note('info', '<b>Left the squad.</b> Why you see this: you chose Leave. Your local pins are kept; nothing syncs any more.', 7000); }
    }else if (v === 'name'){
      await tl_askName(true);
      note('ok', 'Name set to <b>' + esc(S.name) + '</b> — it will appear on pins and routes you add from now on.', 5000);
    }else if (v === 'sync'){
      const ok = await squadSync(true);
      if (ok) note('ok', '<b>Squad synced.</b> Why you see this: you pressed Sync now — your pins and routes were merged with the squad\'s.', 5000);
      else if (ok === false) note('err', '<b>Squad sync failed.</b> Why you see this: jsonblob.com (the free sync service) did not answer just now. Your pins are safe on this device, the app retries every 30 s, and <b>⇄ Share pins</b> still works.', 12000);
    }
    return;
  }
  const v = await T.ui.modal({
    title: '👥 Squad pins',
    html: '<p><b>See each other\'s pins and routes automatically.</b> No accounts: a squad is just a shared code.</p>' +
      '<p><b>Joining a friend?</b> Paste their squad code here and press <b>Join</b>:</p>' +
      '<input class="modal-in tl-join" maxlength="80" spellcheck="false" autocomplete="off" placeholder="squad code from a friend">' +
      '<p style="margin-top:10px"><b>Starting one?</b> Leave the box empty and press <b>Create new squad</b> — you get a code to send to your friends.</p>' +
      '<p class="modal-p">Your existing pins are shared with the squad when you join. Sync runs about every 30 seconds through the free service jsonblob.com.</p>',
    buttons: [{label: 'Cancel', value: null}, {label: 'Create new squad', value: () => ({create: true})}, {label: 'Join', kind: 'primary', value: b => ({code: b.querySelector('.tl-join').value})}],
    onOpen: (b, close) => { const i = b.querySelector('.tl-join'); i.onkeydown = e => { if (e.key === 'Enter' && i.value.trim()) close({code: i.value}); }; }
  });
  if (!v) return;
  const code = String(v.code || '').trim().split('/').pop();   /* tolerate a pasted full blob URL */
  if (!v.create && !code){
    await T.ui.alert('No code entered', '<p>To <b>join</b>, paste the code your friend sent you. To start a squad yourself, use <b>Create new squad</b>.</p>');
    return;
  }
  await tl_askName(false);
  if (!v.create){
    S.squad = code; LS.set('tkm_squad', S.squad);
    squadLoop();
    const ok = await squadSync(true);
    if (ok){
      await T.ui.alert('Joined the squad ✓', '<p><b>Pins and routes now sync automatically</b> (about every 30 seconds).</p><p>Your existing pins were shared to the squad.</p>');
    }else{
      tl_squadLeave();
      await T.ui.alert('Could not join that squad', '<p><b>The sync service did not accept that code.</b> Either the code is mistyped or expired, or jsonblob.com is unreachable right now.</p><p>Nothing was changed — your pins are untouched. Check the code with your friend and try again; meanwhile <b>⇄ Share pins</b> still works for trading pins by code.</p>');
    }
  }else{
    try{
      const id = await squadCreate();
      S.squad = id; LS.set('tkm_squad', id);
      squadLoop(); await squadSync(true);
      await T.ui.modal({title: 'Squad created ✓', html: '<p><b>Send this code to your friends.</b> They click <b>👥 Squad</b>, paste it and press Join:</p>' + tl_codeBox(id) + '<p>You can see the code again any time by clicking <b>👥 Squad ✓</b>.</p>', buttons: [{label: 'Done', kind: 'primary', value: true}], onOpen: tl_wireCopy});
    }catch(e){
      console.warn('squad create', e);
      tl_sqPaint();
      await T.ui.alert('Could not create a squad', '<p><b>The free sync service (jsonblob.com) may be unreachable right now.</b> Nothing was changed.</p><p>You can still trade pins with the <b>⇄ Share pins</b> button, and try creating a squad again later.</p>');
    }
  }
  tl_sqPaint();
}

/* ================= LIVE POSITION TRACKER (screenshot-filename watch, Chrome/Edge) =================
   The game writes the player's coordinates into every screenshot's FILE NAME. We only list names in the folder the
   player picked (read-only) — no image is opened, nothing is written. */
let trackTimer = null, trackDir = null, trackSeen = null, trackLast = null, trackMk = null;
let tl_trackBusy = false, tl_trackFails = 0, tl_trackPos = null;   /* tl_trackPos: {map, ll, rot} — survives map redraws */
function tl_trackDraw(ll, rot){
  if (!S.leaf || typeof L === 'undefined') return;
  if (trackMk){ try{ S.leaf.removeLayer(trackMk); }catch(e){} }
  trackMk = L.marker(ll, {icon: L.divIcon({className: '', html: '<div class="youdot"><div class="youarrow" style="transform:rotate(' + rot + 'deg)">▲</div>YOU</div>', iconSize: [46, 46], iconAnchor: [23, 23]}), zIndexOffset: 2000, interactive: false});
  trackMk.addTo(S.leaf);
}
function tl_trackStop(){
  if (trackTimer){ clearInterval(trackTimer); trackTimer = null; }
  trackDir = null; tl_trackPos = null; tl_trackFails = 0;
  if (trackMk && S.leaf){ try{ S.leaf.removeLayer(trackMk); }catch(e){} }
  trackMk = null;
  tl_paint('trkbtn', '📡 Track me', false);
}
async function trackToggle(){
  if (trackTimer){ tl_trackStop(); note('info', '<b>Tracking stopped.</b> Why you see this: you clicked 📡 again. The YOU marker was removed and the folder is no longer read.', 5000); return; }
  if (!window.showDirectoryPicker){ await tl_noFs('Live tracking'); return; }
  const go = await T.ui.confirm('📡 Track me — live position from screenshots',
    '<p>Tarkov writes your coordinates into the <b>file name</b> of every screenshot. This tool only reads those file names — it never touches the game.</p>' +
    '<p><b>Next step: pick your Screenshots folder</b> (the folder itself, not a file inside it):</p>' + tl_path('C:\\Users\\<your name>\\Documents\\Escape from Tarkov\\Screenshots') +
    '<p>Chrome/Edge will ask to “view files” — click <b>Allow</b>. Permission lasts until you close the browser.</p>' +
    '<p><b>In raid:</b> tap your <b>Screenshot</b> key — your position appears on the map in about 3 seconds, and if a Mission Focus is active the route <b>redraws from where you are</b>.</p>' +
    '<p><b>Pro tip:</b> in Tarkov Settings → Controls, rebind Screenshot to a mouse side-button. One thumb-tap = map updates.</p>',
    'Choose folder…');
  if (!go || trackTimer) return;
  let dir;
  try{ dir = await window.showDirectoryPicker({id: 'tkm-shots', mode: 'read'}); }catch(e){ return; }   /* cancelled */
  trackDir = dir; trackSeen = new Set(); trackLast = null; tl_trackPos = null; tl_trackFails = 0;
  let shots = 0;
  try{ for await (const entry of trackDir.keys()){ trackSeen.add(entry); if (/\.(png|jpe?g)$/i.test(entry)) shots++; } }catch(e){}
  tl_paint('trkbtn', '📡 Tracking…', true);
  trackTimer = setInterval(trackScan, 2500);
  const odd = trackDir.name && !/screenshot/i.test(trackDir.name);
  note(odd ? 'warn' : 'ok', '<b>Tracking armed ✔</b> — watching “' + esc(trackDir.name || 'folder') + '” (' + shots + ' existing screenshot' + (shots === 1 ? '' : 's') + ' ignored). Why you see this: you turned on 📡 Track me. In raid, tap your Screenshot key and the YOU marker appears in ~3 s.' +
    (odd ? '<br><b>Check:</b> that folder is not called “Screenshots” — if no marker appears, click 📡 twice and pick <i>Documents\\Escape from Tarkov\\Screenshots</i>.' : ''), odd ? 14000 : 8000);
}
async function trackScan(){
  if (!trackDir || !S.leaf || !S.cfg || tl_trackBusy) return;
  tl_trackBusy = true;
  try{
    let newest = null;
    for await (const name of trackDir.keys()){
      if (trackSeen.has(name)) continue;
      trackSeen.add(name);
      const m = String(name).match(/_(-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)_/);
      if (m) newest = {x: +m[1], z: +m[3]};
    }
    tl_trackFails = 0;
    if (newest){
      const ll = [newest.z, newest.x];
      const b = S.cfg.bounds;
      const inX = newest.x >= Math.min(b[0][0], b[1][0]) - 60 && newest.x <= Math.max(b[0][0], b[1][0]) + 60;
      const inZ = newest.z >= Math.min(b[0][1], b[1][1]) - 60 && newest.z <= Math.max(b[0][1], b[1][1]) + 60;
      if (!inX || !inZ){
        note('warn', '📡 <b>Screenshot position is outside ' + esc(tl_mapLabel(S.cfg.id)) + '.</b> Why you see this: your newest screenshot\'s coordinates do not fit the map that is open. Switch to the map you are raiding on (or turn on 📜 Auto-map so it switches by itself).', 9000);
      }else{
        let rot = 0;
        if (trackLast){
          const a = S.leaf.latLngToContainerPoint(L.latLng(trackLast[0], trackLast[1]));
          const c = S.leaf.latLngToContainerPoint(L.latLng(ll[0], ll[1]));
          rot = Math.atan2(c.y - a.y, c.x - a.x) * 180 / Math.PI + 90;
        }
        trackLast = ll;
        tl_trackPos = {map: S.cfg.id, ll, rot};
        tl_trackDraw(ll, rot);
        if (!S.leaf.getBounds().contains(L.latLng(ll[0], ll[1]))) S.leaf.setView(ll);
        if (S.focus && S.focusPts && S.focusPts.length && typeof drawGuide === 'function') drawGuide(ll);   /* auto-reroute from live position */
      }
    }
  }catch(e){
    console.warn('track', e);
    if (++tl_trackFails >= 4){
      tl_trackStop();
      note('warn', '<b>Tracking stopped — the Screenshots folder can no longer be read.</b> Why you see this: the browser withdrew the folder permission (or the folder was moved). Click <b>📡 Track me</b> and pick the folder again.', 15000);
    }
  }
  tl_trackBusy = false;
}

/* ================= AUTO MAP DETECTION (game log watch) =================
   Reads the tail of the game's own application log (a plain text file the game writes) in the picked Logs folder
   and looks for the internal location name. Keys below are the game's internal names exactly as v1 had them.
   Icebreaker is NOT listed: its internal location name is not in v1 or in the data feed, and guessing could
   switch to the wrong map — so Icebreaker raids are simply not auto-detected until the name is confirmed. */
let logTimer = null, logDir = null, logOffsets = {};
const LOGMAP = {bigmap: 'customs', Sandbox_high: 'ground-zero', Sandbox: 'ground-zero', Interchange: 'interchange', Woods: 'woods', Shoreline: 'shoreline', RezervBase: 'reserve', Laboratory: 'the-lab', Lighthouse: 'lighthouse', TarkovStreets: 'streets-of-tarkov', factory4_day: 'factory', factory4_night: 'factory', Labyrinth: 'the-labyrinth', Terminal: 'terminal'};
const LOGRE = new RegExp('\\b(' + Object.keys(LOGMAP).join('|') + ')\\b', 'g');
let tl_logBusy = false, tl_logFails = 0, tl_logHit = {id: null, t: 0};
function tl_logStop(){
  if (logTimer){ clearInterval(logTimer); logTimer = null; }
  logDir = null; tl_logFails = 0;
  tl_paint('logbtn', '📜 Auto-map', false);
}
async function logToggle(){
  if (logTimer){ tl_logStop(); note('info', '<b>Auto-map stopped.</b> Why you see this: you clicked 📜 again. The Logs folder is no longer read.', 5000); return; }
  if (!window.showDirectoryPicker){ await tl_noFs('Auto-map'); return; }
  const go = await T.ui.confirm('📜 Auto-map — switch map when your raid loads',
    '<p>The game writes a plain-text log while it runs. This tool reads that log (read-only) to see which location is loading — it never touches the game.</p>' +
    '<p><b>Next step: pick the game\'s top-level “Logs” folder.</b> Pick the <b>folder</b>, not a file — you can\'t and don\'t need to choose a specific log file: the newest <i>log_…</i> subfolder and its <i>…application.log</i> are found automatically.</p>' +
    '<p><b>Steam version:</b></p>' + tl_path('C:\\Program Files (x86)\\Steam\\steamapps\\common\\Escape from Tarkov\\Logs') +
    '<p class="modal-p">(or the same path on whichever drive your Steam library is on)</p>' +
    '<p><b>BSG launcher version:</b></p>' + tl_path('C:\\Battlestate Games\\EFT\\Logs') +
    '<p>Click <b>Allow</b> when Chrome/Edge asks. From then on, when a raid loads this app switches to the correct map by itself within about 5 seconds. Re-grant after restarting the browser.</p>',
    'Choose folder…');
  if (!go || logTimer) return;
  let dir;
  try{ dir = await window.showDirectoryPicker({id: 'tkm-logs', mode: 'read'}); }catch(e){ return; }   /* cancelled */
  logDir = dir; logOffsets = {}; tl_logFails = 0; tl_logHit = {id: null, t: 0};
  let looksRight = false;
  try{ for await (const [name, h] of logDir.entries()){ if ((h.kind === 'directory' && /^log_/i.test(name)) || (h.kind === 'file' && /application/i.test(name))){ looksRight = true; break; } } }catch(e){}
  tl_paint('logbtn', '📜 Auto-map ✓', true);
  logTimer = setInterval(logScan, 5000);
  note(looksRight ? 'ok' : 'warn', '<b>Auto-map armed ✔</b> — watching “' + esc(logDir.name || 'folder') + '”. Why you see this: you turned on 📜 Auto-map. When a raid loads, the app switches to that map within ~5 s.' +
    (looksRight ? '' : '<br><b>Check:</b> no <i>log_…</i> subfolder or application log was found in there — if the map never switches, click 📜 twice and pick the game\'s top-level <i>Logs</i> folder.'), looksRight ? 8000 : 15000);
}
async function logScan(){
  if (!logDir || tl_logBusy) return;
  tl_logBusy = true;
  try{
    let newest = null, newestName = '';
    for await (const [name, h] of logDir.entries()){
      if (h.kind === 'directory' && name > newestName){ newestName = name; newest = h; }
    }
    const dir = newest || logDir;
    for await (const [fname, fh] of dir.entries()){
      if (fh.kind !== 'file' || !/application/i.test(fname)) continue;
      const f = await fh.getFile();
      const key = newestName + '/' + fname;
      const from = logOffsets[key] ?? Math.max(0, f.size - 65536);
      if (f.size <= from){ logOffsets[key] = f.size; continue; }
      const txt = await f.slice(from, f.size).text();
      logOffsets[key] = f.size;
      let mm, last = null;
      LOGRE.lastIndex = 0;
      while ((mm = LOGRE.exec(txt)) !== null) last = mm[1];
      const id = last && LOGMAP[last];
      if (!id) continue;
      /* a "fresh" detection = a different map than last time, or the same map after 2 quiet minutes (= a new raid).
         Only a fresh one may pull the player off another page; repeated log lines for the same raid never do. */
      const now = Date.now(), fresh = tl_logHit.id !== id || now - tl_logHit.t > 120000;
      tl_logHit = {id, t: now};
      const onMap = tl_onMapPage() && !!S.cfg;
      if ((onMap && S.cfg.id !== id) || (!onMap && fresh)){
        const wasPage = onMap ? null : (T.route && T.pages[T.route.page] && T.pages[T.route.page].label);
        tl_gotoMap(id);
        note('info', '📜 <b>Raid detected — switched to ' + esc(tl_mapLabel(id)) + '.</b> Why you see this: Auto-map read the game log and saw this location loading' + (wasPage ? ', so it brought you here from the ' + esc(wasPage) + ' page' : '') + '. Click 📜 Auto-map ✓ on the map bar to turn this off.', 9000);
      }
    }
    tl_logFails = 0;
  }catch(e){
    console.warn('logscan', e);
    if (++tl_logFails >= 4){
      tl_logStop();
      note('warn', '<b>Auto-map stopped — the Logs folder can no longer be read.</b> Why you see this: the browser withdrew the folder permission (or the folder was moved). Click <b>📜 Auto-map</b> and pick the folder again.', 15000);
    }
  }
  tl_logBusy = false;
}

/* ================= SHARE PINS (export / import as a code) =================
   The code is simply JSON.stringify(S.pins) — the same format v1 produced, so old codes still import. */
function tl_importPins(code){
  let inc;
  try{ inc = JSON.parse(String(code || '').trim()); }catch(e){ return {ok: false, n: 0}; }
  if (!Array.isArray(inc)) return {ok: false, n: 0};
  let n = 0, skipped = 0;
  inc.forEach(p => {
    if (!p || typeof p.x !== 'number' || typeof p.z !== 'number' || typeof p.map !== 'string'){ skipped++; return; }
    if (S.pins.some(q => q.map === p.map && Math.abs(q.x - p.x) < 0.5 && Math.abs(q.z - p.z) < 0.5)){ skipped++; return; }
    S.pins.push({id: p.id || Math.random().toString(36).slice(2, 10), by: String(p.by || '').slice(0, 16), map: p.map, x: p.x, z: p.z, name: String(p.name || 'Shared pin').slice(0, 28), text: String(p.text || '').slice(0, 300)});
    n++;
  });
  savePins();
  if (S.squad) squadSync(true);
  return {ok: true, n, skipped};
}
async function tl_sharePins(){
  const cur = JSON.stringify(S.pins);
  const v = await T.ui.prompt('⇄ Share pins', {
    multiline: true, value: cur, ok: 'Import',
    text: '<b>To share:</b> copy the code below (it is selected — press Ctrl+C) and send it to a friend. It holds your ' + S.pins.length + ' pin' + (S.pins.length === 1 ? '' : 's') + '.<br>' +
      '<b>To import:</b> replace the code with the one your friend sent you and press <b>Import</b> — their pins are merged into yours (nothing of yours is removed, duplicates are skipped).'
  });
  if (v == null || v === cur || !String(v).trim()) return;
  const r = tl_importPins(v);
  if (!r.ok){
    await T.ui.alert('That is not a pin code', '<p><b>Nothing was imported and your pins are unchanged.</b></p><p>A pin code starts with <b>[</b> and ends with <b>]</b>. Ask your friend to click <b>⇄ Share pins</b> and copy the <i>whole</i> code — a missing first or last character is the usual cause.</p>');
    return;
  }
  if (r.n){
    note('ok', '<b>Imported ' + r.n + ' pin' + (r.n === 1 ? '' : 's') + '.</b> Why you see this: you pasted a friend\'s pin code' + (r.skipped ? ' (' + r.skipped + ' skipped — already on your map or unreadable)' : '') + '. They show on their maps as your own pins' + (S.squad ? ' and were shared with your squad' : '') + '.', 8000);
    tl_rerender();
  }else{
    note('info', '<b>No new pins in that code.</b> Why you see this: every pin in it is already on your map (or it was empty). Nothing changed.', 7000);
  }
}

/* ================= MAP INTEGRATION ================= */
tl_addTool({id: 'sqbtn', label: tl_sqLabel, title: 'Squad pins — share pins, routes and deletions with friends automatically using one code. No accounts.', onClick: () => squadButton(), isOn: () => false});
tl_addTool({id: 'trkbtn', label: () => trackTimer ? '📡 Tracking…' : '📡 Track me', title: 'Live position from your Tarkov screenshots (Chrome/Edge). Pick your Screenshots folder once; in raid press your Screenshot key — your dot appears here.', onClick: () => trackToggle(), isOn: () => !!trackTimer});
tl_addTool({id: 'logbtn', label: () => logTimer ? '📜 Auto-map ✓' : '📜 Auto-map', title: 'Watch the game Logs folder — the app switches to the correct map automatically when your raid loads (Chrome/Edge).', onClick: () => logToggle(), isOn: () => !!logTimer});
tl_addTool({id: 'sharebtn', label: '⇄ Share pins', title: 'Copy your pins as a code to send to a friend, or paste a friend\'s code to merge their pins into yours.', onClick: () => tl_sharePins(), isOn: () => false});

/* the Leaflet map is recreated on every map draw, so any layer we held is gone (v1 reset these inside renderMap) */
T.on('map-render', () => { trackMk = null; trackLast = null; });
/* …and once the new map is up, put the YOU marker back if we are still tracking on the same map
   (v1 lost it on every redraw, e.g. each time a squad pin arrived) */
T.on('map-ready', cfg => {
  const id = (cfg && cfg.id) || (S.cfg && S.cfg.id);
  if (!trackTimer || !tl_trackPos || tl_trackPos.map !== id || !S.leaf) return;
  try{ trackLast = tl_trackPos.ll; tl_trackDraw(tl_trackPos.ll, tl_trackPos.rot); }catch(e){ console.warn('track redraw', e); }
});

T.tools = {
  stopAll(){
    tl_trackStop(); tl_logStop();
    if (S.syncTimer){ clearInterval(S.syncTimer); S.syncTimer = null; }
  },
  sharePins: tl_sharePins, importPins: tl_importPins, askName: tl_askName,
  state: () => ({squad: S.squad, squadOk: !!S.squad && !tl_sqBad, tracking: !!trackTimer, autoMap: !!logTimer, trackPos: tl_trackPos})
};

/* ================= BOOT (same as v1: squad sync is independent of game data) ================= */
squadLoop();
if (S.squad) setTimeout(() => squadSync(false), 3000);
