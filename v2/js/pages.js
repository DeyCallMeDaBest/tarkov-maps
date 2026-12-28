"use strict";
/* pages.js — the full-screen info pages: Weapons, Ammo, Gear, Builds, Bosses, Hideout, Money, My Kit.
   Ported from v1's showPage(v). Curated text is verbatim from v1 except the corrections listed in the v2 notes
   (flea fee, trader loyalty, "live/API" wording, patch labels). Everything numeric comes from the data file.
   Whole file is one IIFE: nothing global except T.registerPage(...) calls, T.metaTiers and the showPage(v) shim. */
(function(){

/* ================= shared helpers ================= */
const NODATA = "This table isn't in the game-data file right now — it is rebuilt every 6 hours";
const FRESH = 'current prices (data refreshed every 6 h)';
const META_LABEL = 'Community meta, last reviewed for 1.0.6 (July 2026) — stats and prices below are current data';
const MINE = ['weapons', 'ammo', 'gear', 'builds', 'bosses', 'hideout', 'money'];   /* 'kit' is rebuilt in kit.js */
const lc = s => String(s == null ? '' : s).toLowerCase();
const pic = (src, sz, eager) => src ? '<img src="' + esc(src) + '"' + (eager ? '' : ' loading="lazy"') + (sz ? ' style="width:' + sz + 'px;height:' + sz + 'px;object-fit:contain"' : '') + ' alt="">' : '';
/* an item name that opens the shared item card when clicked */
const iN = (name, label) => '<span class="iname" data-item="' + esc(name) + '" title="Show the item card">' + (label == null ? esc(name) : label) + '</span>';
const buyLine = (x, none) => (x.bf && x.bf[0] && x.bf[0].vendor)
  ? '<span class="buyat">' + esc(x.bf[0].vendor.name) + llInfo(x.bf[0].vendor).txt + ' ' + fmt(x.bf[0].priceRUB) + '₽</span>'
  : (x.p ? 'flea ≈' + fmt(x.p) + '₽' : none);
const price1 = x => (x.bf && x.bf[0]) ? x.bf[0].priceRUB : (x.p || 9e9);
const findAmmo = (am, q) => (am || []).find(x => x.item && lc(x.item.name).includes(lc(q))) || null;
const traderOffers = it => ((it && it.buyFor) || []).filter(o => o.vendor && o.vendor.name !== 'Flea Market').sort((a, b) => a.priceRUB - b.priceRUB);
const fleaInfo = () => (DB.data && DB.data.meta && DB.data.meta.flea) || null;
const modeName = () => (S.mode === 'pvp' ? 'PvP' : 'PvE');

function openD(m){ if (typeof openDetail === 'function') openDetail(m); else T.detail.open(m); }
function openMap(id, q){
  if (!T.pages.map){ note('info', 'The map page is not loaded, so this link cannot open it. Why you see this: the map module did not start — reloading the app normally fixes it.', 7000); return; }
  /* map.js owns gotoMarker / renderMap and does the routing itself; fall back to a plain route if it did not */
  try{
    if (q && typeof gotoMarker === 'function') gotoMarker(id, q);
    else if (typeof renderMap === 'function') renderMap(id);
  }catch(e){ console.error(e); }
  if (T.route.page !== 'map' && !/^#\/map\b/.test(location.hash)) T.go(T.href('map', id));
}
/* batchItems() only resolves EXACT item names, but the curated build parts are name fragments ("Micro T-1", "PMAG D-60") the way
   v1's name search took them. Unresolved names fall back to the typo-tolerant index: best match score first, weapon mods preferred,
   then the shortest name (the closest thing to the fragment itself, not a mount or bundle that merely mentions it). */
async function resolveItems(names){
  const out = (await batchItems(names)) || {};
  await Promise.all([...new Set(names)].filter(n => n && !out[n]).map(async n => {
    const r = (await itemSearch(n, 8)) || [];
    const sc = it => Math.min(fzScore(it.name, n), fzScore(it.shortName || '', n));
    const mod = it => ((it.types || []).includes('mods') ? 0 : 1);
    out[n] = r.slice().sort((a, b) => sc(a) - sc(b) || mod(a) - mod(b) || a.name.length - b.name.length)[0] || null;
  }));
  return out;
}
async function openItem(name){
  const it = (await resolveItems([name]))[name];
  if (it && T.showItem) T.showItem(it);
  else note('info', 'No item card for “' + esc(name) + '”. Why you see this: that name is not in the item index of the current data file.', 6000);
}

/* per-render toolkit bound to the page's .pwrap */
function kitOf(wrap){
  const alive = () => wrap.isConnected;
  const box = cls => { const d = el('div', cls ? {class: cls} : null); wrap.appendChild(d); return d; };
  const grid = min => { const d = box('pgrid'); d.style.gridTemplateColumns = 'repeat(auto-fill,minmax(' + min + 'px,1fr))'; return d; };
  const h2 = (t, sub) => { const d = box(''); d.innerHTML = '<h2 class="ph2">' + t + '</h2>' + (sub ? '<div class="psub">' + sub + '</div>' : ''); return d; };
  const off = (h, what) => h.insertAdjacentHTML('beforeend', '<div class="psub pnodata">' + what + ': ' + NODATA + '.</div>');
  const wait = (h, what) => { h.innerHTML = '<div class="psub">Reading ' + what + '…</div>'; };
  /* page filter box: typo-tolerant, hides tier rows that end up empty; `extra(card)` lets a page AND its own filter in */
  const filter = extra => {
    const i = el('input', {class: 'pfind', type: 'search', autocomplete: 'off', spellcheck: 'false', placeholder: '⌕ filter this page — name, caliber, trader, anything… (typo-tolerant)'});
    const none = el('div', {class: 'psub pnone', style: 'display:none'}, 'Nothing on this page matches that filter — try fewer letters.');
    wrap.appendChild(i); wrap.appendChild(none);
    const apply = () => {
      const q = i.value.trim().toLowerCase(); let shown = 0, total = 0;
      wrap.querySelectorAll('.icard,.pcard').forEach(c => {
        if (c.closest('.nofilter')) return;
        total++;
        let ok = !extra || extra(c);
        if (ok && q){ const tx = c.textContent.toLowerCase(); ok = tx.includes(q) || fz(tx, q); }
        c.style.display = ok ? '' : 'none'; if (ok) shown++;
      });
      wrap.querySelectorAll('.tierrow').forEach(r => { const cs = [...r.querySelectorAll('.icard')]; if (cs.length) r.style.display = cs.some(c => c.style.display !== 'none') ? '' : 'none'; });
      none.style.display = (q && total && !shown) ? '' : 'none';
    };
    i.addEventListener('input', debounce(apply, 110));
    return {input: i, apply};
  };
  wrap.addEventListener('click', e => {
    const m = e.target.closest('[data-map]'); if (m && wrap.contains(m)){ openMap(m.dataset.map, m.dataset.q || ''); return; }
    const g = e.target.closest('[data-go]'); if (g && wrap.contains(g)){ T.go(g.dataset.go); return; }
    const t = e.target.closest('[data-item]'); if (t && wrap.contains(t)) openItem(t.dataset.item);
  });
  return {alive, box, grid, h2, off, wait, filter};
}
/* chip rows used as radio buttons */
function chipRow(host, opts, cur, onPick){
  host.innerHTML = '';
  opts.forEach(([v, lb]) => host.appendChild(el('span', {class: 'chip pick' + (v === cur ? ' on' : ''), data: {v}}, lb)));
  host.onclick = e => { const c = e.target.closest('.chip.pick'); if (!c) return; host.querySelectorAll('.chip.pick').forEach(x => x.classList.toggle('on', x === c)); onPick(c.dataset.v); };
}
const statBar = (label, pct, col, val) => '<div class="statr"><b>' + label + '</b><div class="sbar"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%;background:' + col + '"></i></div><em>' + val + '</em></div>';

/* ================= 🏆 meta tier list (curated, verbatim from v1) =================
   map.js (loaded first) publishes the same list as T.META_TIERS for its sidebar; that copy wins when present so the two can never
   drift apart. The copy below keeps these pages working when the map module is absent or failed to load. */
const TIERS = (Array.isArray(T.META_TIERS) && T.META_TIERS.length) ? T.META_TIERS : [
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
T.metaTiers = TIERS;
T.metaLabel = META_LABEL;

/* ================= 🔫 WEAPONS ================= */
T.registerPage({id: 'weapons', label: 'Weapons', icon: '🔫', order: 20,
  desc: 'Weapon tier list — stats, prices and the ammo to load', keywords: 'guns rifles tier list meta smg dmr sniper shotgun recoil ergonomics',
  render(root){
    const wrap = T.pageShell(root, '🔫 Weapon tier list', META_LABEL + ' · community-ranked + stat-weighted (ammo pen/damage → recoil → ergo → velocity → cost). Images, stats and prices come from the item database — ' + FRESH + '.');
    const K = kitOf(wrap), flt = K.filter();
    const holder = K.box(''); K.wait(holder, 'weapon data');
    Promise.all([loadGuns(), loadAmmo()]).then(([guns, am]) => {
      if (!K.alive()) return;
      holder.innerHTML = '';
      if (!guns || !guns.length) K.off(holder, 'Weapon images & stats');
      TIERS.forEach(([tier, color, rows]) => {
        const row = el('div', {class: 'tierrow'});
        row.innerHTML = '<div class="tbadge" style="background:' + color + '">' + tier + '<small>' + (tier === 'S' ? 'BEST' : tier === 'A' ? 'GREAT' : tier === 'B' ? 'BUDGET' : 'AVOID') + '</small></div><div class="tcards"></div>';
        holder.appendChild(row);
        const tc = row.querySelector('.tcards');
        rows.forEach(([nm, why, gq, aq]) => {
          const g = pickGun(guns, gq);
          const stats = g && g.pr ? statBar('Ergonomics', g.pr.erg, '#4ade80', g.pr.erg) + statBar('V. recoil', g.pr.rec / 2, '#f87171', g.pr.rec) + statBar('Fire rate', g.pr.rof / 10, '#60a5fa', g.pr.rof) : '';
          const buy = g ? buyLine(g, 'find in raid') : '';
          const chips = (aq || []).map(an => {
            const a = findAmmo(am, an);
            if (!a) return '<span class="chip">' + esc(an) + '</span>';
            return '<span class="chip" data-item="' + esc(a.item.name) + '" title="Show the item card">' + pic(a.item.iconLink) + esc(a.item.name.replace(/^[\d.]+x?[\d.]*\s*mm\s*|^[\d.]+x[\d.]+\s*/i, '')) + ' <b style="color:' + penCol(a.penetrationPower) + '">' + a.penetrationPower + ' pen</b></span>';
          }).join('');
          tc.insertAdjacentHTML('beforeend', '<div class="icard">' +
            '<div class="ihead"><span class="tb" style="background:' + color + '">' + tier + '</span>' + nm + '</div>' +
            (g ? '<div class="iimg" data-item="' + esc(g.n) + '" title="' + esc(g.n) + ' — show the item card">' + pic(g.im) + '</div>' : '') +
            '<div class="ibody">' + (g && g.pr ? '<div class="calline">' + esc((g.pr.cal || '').replace('Caliber', '')) + ' · ' + buy + '</div>' : (buy ? '<div style="margin-bottom:4px">' + buy + '</div>' : '')) +
            stats + '<p style="margin-top:6px">' + why + '</p><div style="margin-top:4px">' + chips + '</div></div></div>');
        });
      });
      holder.insertAdjacentHTML('beforeend', '<div class="psub">Next: <span class="tool inl" data-go="' + T.href('builds') + '">🔧 part-by-part builds</span> <span class="tool inl" data-go="' + T.href('ammo') + '">🎯 every round, tiered</span> <span class="tool inl" data-go="' + T.href('kit') + '">🎒 grade what you carry</span></div>');
      flt.apply();
    });
  }});

/* ================= 🎯 AMMO ================= */
let ammoCal = '';
function caliberLabels(am){
  const votes = {};
  am.forEach(a => { if (!a.item || !a.caliber) return; const w = a.item.name.split(/\s+/); const v = votes[a.caliber] = votes[a.caliber] || {one: {}, two: {}, n: 0}; v.n++; v.one[w[0]] = (v.one[w[0]] || 0) + 1; const t2 = w.slice(0, 2).join(' '); v.two[t2] = (v.two[t2] || 0) + 1; });
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0][0];
  const out = {}; const seen = {};
  Object.keys(votes).forEach(c => { out[c] = top(votes[c].one); (seen[out[c]] = seen[out[c]] || []).push(c); });
  Object.values(seen).forEach(list => { if (list.length > 1) list.forEach(c => { out[c] = top(votes[c].two); }); });
  return Object.keys(out).map(c => [c, out[c], votes[c].n]).sort((a, b) => a[1].localeCompare(b[1], undefined, {numeric: true}));
}
T.registerPage({id: 'ammo', label: 'Ammo', icon: '🎯', order: 21,
  desc: 'Every round tiered by armor penetration, with sellers', keywords: 'ammunition rounds bullets penetration pen damage caliber 5.45 5.56 7.62 9x19 12 gauge flechette',
  render(root){
    const wrap = T.pageShell(root, '🎯 Ammunition tier list', 'Every round in the game, tiered by armor penetration. S deletes class 5/6 · A is the PMC workhorse · B handles class 3/4 · C is scav-tier · 🦵 flesh rounds are for legs only. Prices and sellers are ' + FRESH + '.');
    const K = kitOf(wrap);
    const flt = K.filter(c => !ammoCal || !c.dataset.cal || c.dataset.cal === ammoCal);
    const calRow = K.box('chiprow');
    const holder = K.box(''); K.wait(holder, 'the ammo table');
    loadAmmo().then(am => {
      if (!K.alive()) return;
      holder.innerHTML = '';
      if (!am || !am.length){ K.off(holder, 'Ammo table'); return; }
      const cals = caliberLabels(am);
      if (ammoCal && !cals.some(c => c[0] === ammoCal)) ammoCal = '';
      const adviceNow = ['7N40', '7.62x39mm PP', '7.62x51mm M80', 'M855A1'].map(q => { const a = findAmmo(am, q); return a ? '<span class="chip" data-item="' + esc(a.item.name) + '">' + pic(a.item.iconLink) + esc(a.item.name) + ' <b style="color:' + penCol(a.penetrationPower) + '">' + a.penetrationPower + ' pen</b> · ' + esc(bestSeller(a.item)) + '</span>' : ''; }).join('');
      holder.insertAdjacentHTML('beforeend', `<div class="kitline">LEVEL-19 SHOPPING ADVICE: <b>7N40</b> (5.45, Prapor) · <b>PP gzh</b> (7.62x39, Prapor) · <b>M80</b> (7.62x51, Peacekeeper) · <b>M855A1</b> (5.56) — trader-buyable, enough pen for 90% of PvE fights. Red rows below are scav/leg ammo: fine for Scav bosses' legs, useless against armor.</div>` + (adviceNow ? '<div class="psub" style="margin-top:6px">Where those four stand in the current ' + modeName() + ' data: ' + adviceNow + '</div>' : ''));
      const bandsBox = el('div'); holder.appendChild(bandsBox);
      const bands = [
        ['S', '#f87171', '50+ pen — goes through class 5/6 plates', a => a.penetrationPower >= 50],
        ['A', '#fb923c', '40–49 pen — kills armored PMCs reliably', a => a.penetrationPower >= 40 && a.penetrationPower < 50],
        ['B', '#facc15', '30–39 pen — class 3/4, solid budget raids', a => a.penetrationPower >= 30 && a.penetrationPower < 40],
        ['C', '#8b98ab', '20–29 pen — scavs and bad ideas', a => a.penetrationPower >= 20 && a.penetrationPower < 30],
        ['🦵', '#60a5fa', 'flesh rounds — max damage, zero pen: aim legs (top 15 by damage)', a => a.penetrationPower < 20]];
      const draw = () => {
        bandsBox.innerHTML = '';
        const pool = am.filter(a => a.item && (!ammoCal || a.caliber === ammoCal));
        bands.forEach(([t, color, desc, fn]) => {
          let list = pool.filter(fn).sort((a, b) => b.penetrationPower - a.penetrationPower || b.damage - a.damage);
          if (t === '🦵') list = list.sort((a, b) => b.damage - a.damage).slice(0, 15);
          if (!list.length) return;
          const row = el('div', {class: 'tierrow'});
          row.innerHTML = '<div class="tbadge" style="background:' + color + '">' + t + '<small></small></div><div class="tcards" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))"><div class="psub tnote"><b style="color:' + color + '">' + t + ' TIER</b> — ' + desc + '</div></div>';
          bandsBox.appendChild(row);
          const tc = row.querySelector('.tcards');
          list.forEach(a => {
            tc.insertAdjacentHTML('beforeend', '<div class="icard" data-cal="' + esc(a.caliber || '') + '"><div class="ihead" style="font-size:12px">' + pic(a.item.iconLink, 26) + iN(a.item.name) + '</div>' +
              '<div class="ibody">' + statBar('Pen', a.penetrationPower * 1.4, penCol(a.penetrationPower), a.penetrationPower) + statBar('Damage', a.damage / 1.9, '#f87171', a.damage) +
              '<div style="margin-top:5px;font-size:11.5px">' + (a.initialSpeed ? a.initialSpeed + ' m/s · ' : '') + esc(bestSeller(a.item)) + '</div></div></div>');
          });
        });
        if (!bandsBox.children.length) bandsBox.innerHTML = '<div class="psub">No rounds of that caliber in the data.</div>';
        flt.apply();
      };
      calRow.innerHTML = '<span class="slot">Caliber</span> <span class="crow"></span>';
      chipRow(calRow.querySelector('.crow'), [['', 'All calibers']].concat(cals.map(([c, lb, n]) => [c, esc(lb) + ' <small>' + n + '</small>'])), ammoCal, v => { ammoCal = v; draw(); });
      draw();
    });
  }});

/* ================= 🛡 GEAR ================= */
const ADVICE = {
        armor:'PICKS — class 4 budget: 6B23 series · class 5 workhorse: Korund / Redut · class 6: Zabralo if you\'re rich. Heavier class = slower ADS and movement; don\'t wear class 6 for a stash run.',
        rig:'PICKS — unarmored rig + separate armor gives the most flexibility (MK3, Triton). Armored rigs (6B5-16, AVS, THOR) REPLACE the armor slot — never wear both. Check the cell layout line: a rig without 1×3 cells can\'t hold long mags.',
        bp:'PICKS — sorted biggest-first. Bigger isn\'t always better: a huge pack makes you a loot piñata and slows you down. The cells line matters for guns-in-bag (needs big rectangles, e.g. 5×2+).',
        helm:'PICKS — budget: SSh-68 · mid: ULACH / Bastion · high: Airframe / Exfil. A faceshield is what stops boss headtaps (Killa, Zryachiy). Some helmets deafen you — check before you buy.'};
const FITQ=[['','Show all'],['1x3','1×3 mag (60-rnd, sniper mags)'],['2x2','2×2 (drums, nades box)'],['1x2','1×2 (pistol mags, meds)'],['2x3','2×3 (RPK drum)'],['2x1','2×1 (MP7/vector mags flat)']];
const SLOT_NAME = {Front_plate: 'FRONT plate', Back_plate: 'BACK plate', Left_side_plate: 'LEFT side plate', Right_side_plate: 'RIGHT side plate'};
T.registerPage({id: 'gear', label: 'Gear', icon: '🛡', order: 22,
  desc: 'Armor, rigs, backpacks, helmets by class + Plate Finder', keywords: 'armor rig backpack helmet plates plate finder vest chest rig slots cells class',
  render(root){
    const wrap = T.pageShell(root, '🛡 Armor · Rigs · Helmets', 'Grouped by armor class. Class 5+ is PMC-fight territory · class 4 stops scavs and budget rounds · class 3 and under is speed-run gear. Cheapest first within each class. ' + FRESH.charAt(0).toUpperCase() + FRESH.slice(1) + '.');
    const K = kitOf(wrap);
    let fitSel = '';
    const flt = K.filter(c => { if (!fitSel || !c._fit) return true; const d = fitSel.split('x').map(Number); return fitsCell(c._gr, d[0], d[1]); });
    const holder = K.box('');
    /* ---- ARMOR PLATES: explainer + finder + market ---- */
    holder.insertAdjacentHTML('beforeend', `<h2 class="ph2">Armor plates</h2>
      <div class="kitline">HOW PLATES WORK: modern armor is just a shell — the <b>plates inside are the actual protection</b>, they eat the bullets, degrade, and get swapped out cheap. Front/Back slots take the big plates; <b>LEFT/RIGHT side plates are separate smaller slots that only some carriers have</b> — if your rig has the slots and they're empty, your ribs are unarmored. The soft-armor inserts underneath only stop pistol-tier trash. HOUSE RULE: <b>class 3 or lower is obsolete — never buy, never mount.</b> Class 4 = budget scav-proofing · <b>class 5 = the PMC standard</b> · class 6 = juicer plates.</div>
      <div class="psub" style="margin-top:10px"><b style="color:#e8e2d0">PLATE FINDER</b> — type your armor or rig: you get every plate slot it has and the exact plates that fit, best first. Compatibility comes straight from the item database — no guessing.</div>
      <div class="nofilter"><input class="pfind" id="pfq" type="search" autocomplete="off" spellcheck="false" placeholder='e.g. "A18 Skanda", "Korund", "6B13", "THOR"…'>
      <div id="pfout"></div></div>
      <div id="pllist"><div class="psub">Reading the plate list…</div></div>`);
    const pfq = holder.querySelector('#pfq'), pfout = holder.querySelector('#pfout'), pll = holder.querySelector('#pllist');
    let plates = [];
    loadPlates().then(pl => {
      if (!K.alive()) return;
      pll.innerHTML = '';
      if (!pl || !pl.length){ K.off(pll, 'Plate market'); return; }
      plates = pl;
      [[6, '#f87171', 'holds even 60+ pen rounds for a hit or two'], [5, '#fb923c', 'the PMC standard — shrugs off the 40-pen class'], [4, '#facc15', 'budget — scavs and cheap ammo only']].forEach(([c, color, desc]) => {
        const list = pl.filter(x => x.cl === c).sort((a, b) => price1(a) - price1(b));
        if (!list.length) return;
        const row = el('div', {class: 'tierrow'});
        row.innerHTML = '<div class="tbadge" style="background:' + color + '">' + c + '<small>CLASS</small></div><div class="tcards" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))"><div class="psub tnote">' + desc + '</div></div>';
        pll.appendChild(row);
        const tc = row.querySelector('.tcards');
        list.forEach(x => {
          tc.insertAdjacentHTML('beforeend', '<div class="icard"><div class="ihead" style="font-size:12px">' + pic(x.ic, 30) + iN(x.n) + '<span class="clsb" style="margin-left:auto">' + (/side/i.test(x.n) ? 'SIDE' : 'F/B') + '</span></div>' +
            '<div class="ibody" style="font-size:11.5px">durability ' + x.du + (x.mat ? ' · ' + esc(x.mat) : '') + '<br>' + buyLine(x, 'loot only') + '</div></div>');
        });
      });
      pll.insertAdjacentHTML('beforeend', '<div class="psub">Class 3 and below exist but are hidden on purpose — obsolete, don\'t waste the roubles.</div>');
      flt.apply();
      if (pfq.value.trim().length >= 3) runFinder();
    });
    let finderSeq = 0;
    const runFinder = async () => {
      const q = pfq.value.trim(), my = ++finderSeq;
      if (q.length < 3){ pfout.innerHTML = ''; return; }
      const tbl = DB.data && DB.data.slots;
      if (!tbl || !Object.keys(tbl).length){ pfout.innerHTML = '<div class="psub pnodata">Plate compatibility: ' + NODATA + '.</div>'; return; }
      const it = await plateSlots(q);
      if (my !== finderSeq || !K.alive()) return;
      if (!it){ pfout.innerHTML = '<div class="psub">No armor/rig with plate slots matched — check spelling. (Unarmored rigs and old fixed-armor pieces have no plate slots.)</div>'; return; }
      const rows = (it.properties.armorSlots || []).filter(s => SLOT_NAME[s.nameId]).map(s => {
        const allowed = (s.allowedPlates || []).map(a => a.name);
        const opts = plates.filter(x => allowed.includes(x.n) && x.cl >= 4).sort((a, b) => b.cl - a.cl || price1(a) - price1(b));
        const chips = opts.slice(0, 4).map(x => '<span class="chip" data-item="' + esc(x.n) + '">' + pic(x.ic) + esc(x.sn || x.n) + ' <span class="clsb">C' + x.cl + '</span> ' + (x.bf && x.bf[0] ? '<span class="buyat">' + esc(x.bf[0].vendor.name) + ' ' + fmt(x.bf[0].priceRUB) + '₽</span>' : (x.p ? '≈' + fmt(x.p) + '₽' : '')) + '</span>').join('');
        return '<li><span class="slot" style="min-width:118px">' + SLOT_NAME[s.nameId] + '</span> ' + (allowed.length ? (chips || (plates.length ? '<span class="dim">only class ≤3 fits — skip this slot</span>' : '<span class="dim">the plate list is missing from the data file right now</span>')) + '<span class="dim" style="font-size:10.5px"> · ' + allowed.length + ' compatible total</span>' : '<span class="dim">no compatibility data</span>') + '</li>';
      }).join('');
      const soft = (it.properties.armorSlots || []).filter(s => /soft/i.test(s.nameId)).length;
      pfout.innerHTML = '<div class="icard" style="max-width:780px;margin-bottom:12px"><div class="ihead" style="font-size:12.5px">' + iN(it.name) + '</div><div class="ibody"><ul class="tree"><li><ul>' + (rows || '<li class="dim">No plate slots — this armor has fixed built-in protection.</li>') + '</ul></li></ul>' +
        (soft ? '<p class="fine">+ ' + soft + ' soft-armor inserts — leave the defaults in; they\'re cheap and only stop trash rounds anyway.</p>' : '') +
        '<p class="fine">Picks sorted best-class-first, then cheapest · class ≤3 filtered out (obsolete) · top 4 shown per slot.</p></div></div>';
    };
    pfq.addEventListener('input', debounce(runFinder, 300));

    const lists = K.box(''); K.wait(lists, 'the gear lists');
    loadGear().then(gr => {
      if (!K.alive()) return;
      lists.innerHTML = '';
      if (!gr || !['armor', 'rig', 'bp', 'helm'].some(k => (gr[k] || []).length)){ K.off(lists, 'Armor, rig, backpack and helmet lists'); return; }
      /* FITS-MY-ITEM filter for rigs & backpacks: pick an item size, containers without a big-enough cell disappear */
      lists.insertAdjacentHTML('beforeend', `<h2 class="ph2">Slot fit check — rigs & backpacks</h2>
      <div class="kitline">Total slots lie: a 20-slot rig made of 1×1 cells can't hold a single 1×3 magazine. What matters is the <b>cell layout</b>, shown on every rig/backpack card below (e.g. "2× 1×3 · 4× 1×2"). Pick your item size here and everything that can't physically hold it disappears — rotation is accounted for.</div>
      <div id="fitrow" class="chiprow"></div>`);
      chipRow(lists.querySelector('#fitrow'), FITQ, fitSel, v => { fitSel = v; flt.apply(); });
      [['Body armor', 'armor'], ['Chest rigs', 'rig'], ['Backpacks', 'bp'], ['Helmets', 'helm']].forEach(([title, k]) => {
        lists.insertAdjacentHTML('beforeend', '<h2 class="ph2">' + title + '</h2><div class="kitline">' + ADVICE[k] + '</div>');
        const mkCard = (tc, it) => {
          const cells = gridSum(it.gr);
          const slots = it.gr && it.gr.length ? it.gr.reduce((s, [w, h]) => s + w * h, 0) : it.cap;
          const d = el('div', {class: 'icard'});
          d.innerHTML = '<div class="ihead" style="font-size:12px">' + pic(it.ic, 30) + iN(it.n) + '</div>' +
            '<div class="ibody" style="font-size:11.5px">' + (it.cl ? '<span class="clsb">C' + it.cl + '</span> ' : '') + (it.du ? 'durability ' + it.du : '') + (slots ? ' · <b>' + slots + ' slots</b>' : '') + (it.mat ? ' · ' + esc(it.mat) : '') + (cells ? '<br><span class="cells">cells: ' + cells + '</span>' : '') + '<br>' + buyLine(it, 'loot / barter only') + '</div>';
          tc.appendChild(d);
          if (k === 'rig' || k === 'bp'){ d._fit = true; d._gr = it.gr || []; }
        };
        const list0 = gr[k] || [];
        if (!list0.length){ K.off(lists, title); return; }
        const mkRow = (badge) => { const row = el('div', {class: 'tierrow'}); row.innerHTML = badge + '<div class="tcards" style="grid-template-columns:repeat(auto-fill,minmax(270px,1fr))"></div>'; lists.appendChild(row); return row.querySelector('.tcards'); };
        if (k === 'bp'){
          const tc = mkRow('<div class="tbadge" style="background:#8b98ab">🎒<small>PACKS</small></div>');
          list0.slice().sort((x, y) => (y.cap || 0) - (x.cap || 0)).forEach(it => mkCard(tc, it));
          return;
        }
        const byClass = {};
        list0.forEach(it => { const c = it.cl || 0; (byClass[c] = byClass[c] || []).push(it); });
        Object.keys(byClass).map(Number).sort((a, b) => b - a).forEach(c => {
          if (k !== 'rig' && c === 0 && byClass[c].length > 25) byClass[c] = byClass[c].slice(0, 25);
          const list = byClass[c].sort((x, y) => price1(x) - price1(y));
          const tc = mkRow('<div class="tbadge" style="background:' + (c >= 6 ? '#f87171' : c === 5 ? '#fb923c' : c === 4 ? '#facc15' : '#8b98ab') + '">' + (c || '0') + '<small>' + (c ? (c <= 3 ? 'OBSOLETE' : 'CLASS') : 'NO ARMOR') + '</small></div>');
          list.forEach(it => mkCard(tc, it));
        });
      });
      flt.apply();
    });
  }});

/* ================= 🔧 BUILDS ================= */
const SCENS = [['all', '⭐ All'], ['cqb', '🏙 CQB'], ['long', '🌲 Long range'], ['boss', '☠ Boss hunt'], ['budget', '💰 Budget']];
let buildScen = 'all', buildsLive = null;
T.registerPage({id: 'builds', label: 'Builds', icon: '🔧', order: 23,
  desc: 'Weapon builds by scenario, gated by your level', keywords: 'build loadout attachments mods parts cqb long range boss hunt budget suppressor optic',
  render(root, args){
    if (args && args[0] && SCENS.some(s => s[0] === args[0])) buildScen = args[0];
    const wrap = T.pageShell(root, '🔧 Builds — by scenario, gated by YOUR level', 'Set your PMC level and pick a scenario. Every build shows whether you can actually buy it yet — part by part, with current prices, trader loyalty locks (🔒), and what each part does to the gun\'s stats. Parts are ordered most-important-first: can\'t afford one? Skip it and keep the ammo.');
    const K = kitOf(wrap);
    const bar = K.box('');
    bar.innerHTML = '<div class="bbar"><label class="blvl">Your PMC level <input id="blvl" type="number" min="1" max="79" placeholder="–" value="' + esc(S.lvl) + '"></label><span id="bscen" class="chiprow"></span></div><div id="bnolvl" class="psub"></div>';
    const boss = K.box('');
    boss.innerHTML = `<div class="kitline" style="margin:4px 0 14px"><b>☠ "M4 WITH M855A1, OR HIGH-PEN, WHEN I'M FIGHTING KILLA / TAGILLA?"</b><br>
    Short answer: <b>high-pen, or aim around the armor.</b> Tagilla wears a <b>class 6 plate</b> on the thorax and a class 5 welder mask; Killa runs class 5/6 plates plus the Maska face shield. 37–44 pen (BT, M855A1, PS) takes 15+ hits into their plates — it only works if you hit the <b>stomach, legs, or the face-gap</b>. 50+ pen (M995, AP SX, M61) actually goes through the plate. The honest budget alternative: 12ga <b>flechette to the legs</b> — Killa drops in 3–4 pumps and it costs nothing. Boss <i>guards</i> are class 4–5: your normal 40+ pen handles them fine.<div id="bosschips" style="margin-top:8px"></div></div>`;
    const list = K.grid(430);
    const table = K.box('');
    const tl = Object.keys(TRADER_LVL).map(n => esc(n) + ' ' + TRADER_LVL[n].slice(1).join(' / ')).join(' · ');
    table.innerHTML = '<div class="kitline" style="margin-top:6px">TRADER UNLOCKS — earliest player level for loyalty level 2 / 3 / 4 (reputation is also required; the money-spent requirement was removed in patch 1.1.0): ' + tl + '. At your level, anything marked 🔒 above isn\'t purchasable yet — flea, barters and found-in-raid still work. <b>PATCH 1.1.0 (Kord Breach):</b> loyalty requirements were rebalanced and several popular ammo types & mags moved DOWN a loyalty level. The 🔒 marks on parts and rounds are computed from the trader table in the current data file; the "≈L" hints written inside the build notes are older hand-written estimates — if the two disagree, trust the 🔒 marks and the trader screen in game.</div>';
    const lvlInp = bar.querySelector('#blvl'), scWrap = bar.querySelector('#bscen'), noLvl = bar.querySelector('#bnolvl');
    loadAmmo().then(am => { const h = boss.querySelector('#bosschips'); if (!am || !h || !K.alive()) return;
      h.innerHTML = 'BOSS-GRADE ROUNDS: ' + ['M995', 'AP SX', '7N40', '7.62x51mm M61', '12/70 flechette'].map(q => {
        const a = findAmmo(am, q);
        return a ? '<span class="chip" data-item="' + esc(a.item.name) + '">' + pic(a.item.iconLink) + esc(a.item.name) + ' <b style="color:' + penCol(a.penetrationPower) + '">' + a.penetrationPower + ' pen</b> · ' + esc(bestSeller(a.item)) + '</span>' : '';
      }).join(''); });
    let seq = 0;
    const draw = () => {
      if (!K.alive()) return;
      const my = ++seq;
      if (lvlInp.value !== S.lvl) lvlInp.value = S.lvl;
      const lvl = myLevel();
      noLvl.innerHTML = S.lvl ? '' : 'No level set, so nothing is marked as locked. Enter your PMC level (here or in the header) to see what you can buy today.';
      K.wait(list, 'part prices');
      const names = []; BUILDS.forEach(b => { b[8].forEach(p => { if (p[2]) names.push(p[2]); }); });
      Promise.all([loadGuns(), loadAmmo(), resolveItems(names)]).then(([guns, am, parts]) => {
        if (my !== seq || !K.alive()) return;
        list.innerHTML = '';
        parts = parts || {};
        const shown = BUILDS.filter(b => buildScen === 'all' || b[5].includes(buildScen));
        if (!shown.length){ list.innerHTML = '<div class="psub">No builds tagged for this scenario.</div>'; return; }
        shown.sort((a, b) => ((a[4] > lvl) - (b[4] > lvl)) || a[4] - b[4]);
        const lockTag = L => ' <span class="lock">🔒 ≈L' + L + '+</span>';
        shown.forEach(([title, tier, color, gq, minLvl, scens, obj, bnote, plist, aplan]) => {
          const g = pickGun(guns, gq);
          const ok = lvl >= minLvl;
          const leaves = plist.map(([slot, label, q]) => {
            const it = q ? parts[q] : null;
            const o = traderOffers(it)[0], li = o ? llInfo(o.vendor) : null;
            const lock = li && li.lvl > lvl ? lockTag(li.lvl) : '';
            const pp = it && it.properties ? it.properties : null;
            const st = pp && (pp.recoilModifier || pp.ergonomics) ? ' <span class="pstat">' + (pp.recoilModifier ? Math.round(pp.recoilModifier * 100) + '% recoil' : '') + (pp.recoilModifier && pp.ergonomics ? ' · ' : '') + (pp.ergonomics ? (pp.ergonomics > 0 ? '+' : '') + pp.ergonomics + ' ergo' : '') + '</span>' : '';
            return '<li><span class="slot">' + slot + '</span> <span class="chip"' + (it ? ' data-item="' + esc(it.name) + '" title="Show the item card"' : '') + '>' + (it ? pic(it.iconLink) : '') + label + '</span>' + st +
              (o ? ' <span class="buyat">→ ' + esc(o.vendor.name) + li.txt + ' ' + fmt(o.priceRUB) + '₽</span>' + lock : (it && it.avg24hPrice ? ' <span class="dim">→ flea ≈' + fmt(it.avg24hPrice) + '₽</span>' : (q ? ' <span class="dim">→ flea / barter / found in raid</span>' : ''))) + '</li>';
          }).join('');
          const arows = (aplan || []).map(([use, lab, q]) => {
            const a = q ? findAmmo(am, q) : null;
            const ao = a ? traderOffers(a.item)[0] : null;
            const ali = ao ? llInfo(ao.vendor) : null;
            const alock = ali && ali.lvl > lvl ? lockTag(ali.lvl) : '';
            return '<li><span class="slot" style="min-width:110px">' + use + '</span> <span class="chip"' + (a ? ' data-item="' + esc(a.item.name) + '" title="Show the item card"' : '') + '>' + (a ? pic(a.item.iconLink) : '') + lab + (a ? ' <b style="color:' + penCol(a.penetrationPower) + '">' + a.penetrationPower + ' pen</b>' + (a.initialSpeed ? ' · ' + a.initialSpeed + ' m/s' : '') : '') + '</span>' + (a ? ' <span class="dim" style="font-size:10.5px">' + esc(bestSeller(a.item)) + '</span>' + alock : '') + '</li>';
          }).join('');
          list.insertAdjacentHTML('beforeend', '<div class="icard"' + (ok ? '' : ' style="opacity:.6"') + '>' +
            '<div class="ihead"><span class="tb" style="background:' + color + '">' + tier + '</span>' + title + '<span class="bok" style="color:' + (ok ? '#9fd08a' : '#f87171') + '">' + (ok ? (S.lvl ? '✔ AT YOUR LEVEL' : '≈L' + minLvl + '+') : '🔒 ≈L' + minLvl + '+') + '</span></div>' +
            (g ? '<div class="iimg" data-item="' + esc(g.n) + '" title="' + esc(g.n) + ' — show the item card">' + pic(g.im) + '</div>' : '') +
            '<div class="ibody"><div class="bobj">' + obj + '</div>' +
            '<ul class="tree"><li><b style="color:#e8e2d0">' + (g ? esc(g.n) : title) + '</b><ul>' + leaves + '</ul></li></ul>' +
            '<div class="bobj" style="margin-top:8px">WHAT TO LOAD</div>' +
            '<ul class="tree"><li><ul>' + arows + '</ul></li></ul>' +
            '<p style="margin-top:8px">' + bnote + '</p></div></div>');
        });
      });
    };
    lvlInp.onchange = () => setLevel(lvlInp.value);   /* setLevel emits 'level' → buildsLive() redraws */
    chipRow(scWrap, SCENS, buildScen, v => { buildScen = v; try{ history.replaceState(null, '', T.href('builds', v)); }catch(e){} draw(); });
    buildsLive = draw;
    draw();
  },
  leave(){ buildsLive = null; }});

/* ================= ⚔ BOSSES ================= */
/* [OFFICIAL] patch facts that contradict a curated note — shown above the note instead of silently rewriting it */
const BOSS_PATCH = {
  'Rogues': 'PATCH 1.1.5 (Lighthouse rework): the Rogues moved from the water treatment plant to the mountain chalets, and all landmines and stationary weapons were removed from the plant. The position advice below was written before that — use the spawn lines on this card for where they are now.'
};
function mobFor(card, mobs){
  const n = lc(card), sing = n.replace(/s$/, ''), first = n.split(/[\s(—-]/)[0];
  return mobs.find(b => lc(b.name) === n) || mobs.find(b => lc(b.name) === sing) ||
    mobs.find(b => (b.name || '').length >= 4 && (n.includes(lc(b.name)) || lc(b.name).startsWith(first.slice(0, 6)))) || null;
}
/* {bossNameLower: {name, maps:[{id,label,chances[],zones[],escorts{}}]}} + who escorts whom */
function spawnIndex(){
  const idx = {}, escOf = {}; const maps = (DB.data && DB.data.maps) || {};
  const ids = MAPS.map(m => m.id).filter(id => maps[id]).concat(Object.keys(maps).filter(id => !MAPS.some(m => m.id === id)));
  ids.forEach(id => {
    const mm = MAPS.find(m => m.id === id), label = mm ? mm.label : id;
    (maps[id].bossDetail || []).forEach(b => {
      if (!b || !b.name) return;
      const e = idx[lc(b.name)] = idx[lc(b.name)] || {name: b.name, maps: []};
      let m = e.maps.find(x => x.id === id); if (!m){ m = {id, label, chances: [], zones: [], escorts: {}}; e.maps.push(m); }
      m.chances.push(b.chance || 0);
      (b.zones || []).forEach(z => { if (z && z.name && !m.zones.includes(z.name)) m.zones.push(z.name); });
      (b.escorts || []).forEach(x => {
        if (!x || !x.name) return;
        const c = m.escorts[x.name]; m.escorts[x.name] = c ? {min: Math.min(c.min, x.min), max: Math.max(c.max, x.max)} : {min: x.min, max: x.max};
        const eo = escOf[lc(x.name)] = escOf[lc(x.name)] || []; if (!eo.some(y => y.boss === b.name && y.id === id)) eo.push({boss: b.name, id, label, chance: b.chance || 0});
      });
    });
  });
  return {idx, escOf};
}
const pct = c => Math.round((c || 0) * 100) + '%';
function spawnHtml(names, SI, linkName){
  const rows = [];
  names.forEach(nm => { const e = SI.idx[lc(nm)]; if (!e) return; e.maps.forEach(m => {
    const lo = Math.min(...m.chances), hi = Math.max(...m.chances);
    const ch = m.chances.length === 1 ? pct(lo) : m.chances.length + ' separate spawn groups, ' + (lo === hi ? pct(lo) + ' each' : pct(lo).replace('%', '') + '–' + pct(hi));
    const esc2 = Object.entries(m.escorts).map(([n, c]) => (c.min === c.max ? c.max : c.min + '–' + c.max) + '× ' + esc(n)).join(', ');
    rows.push('<div class="bspawn"><b>' + esc(m.label) + '</b> — ' + ch + (m.zones.length ? ' <span class="dim">· zones: ' + m.zones.map(esc).join(', ') + '</span>' : '') + (esc2 ? ' <span class="dim">· escort: ' + esc2 + '</span>' : '') +
      ' <span class="tool inl" data-map="' + esc(m.id) + '" data-q="' + esc(linkName || e.name) + '">open map</span></div>');
  }); });
  if (!rows.length) names.forEach(nm => (SI.escOf[lc(nm)] || []).forEach(x => {
    rows.push('<div class="bspawn"><b>' + esc(x.label) + '</b> — arrives as an escort of ' + esc(x.boss) + ' (' + pct(x.chance) + ') <span class="tool inl" data-map="' + esc(x.id) + '" data-q="' + esc(x.boss) + '">open map</span></div>');
  }));
  return rows.length ? '<div class="bspawns"><span class="slot">Spawns on (' + modeName() + ' data)</span>' + rows.join('') + '</div>'
    : '<div class="bspawns dim">No spawn entry for this one in the current ' + modeName() + ' map data.</div>';
}
function hpHtml(mob){
  if (!mob || !mob.total) return '';
  const hp = mob.hp || {};
  return '<div class="bhp" title="Health pools from the game data">❤ <b>' + mob.total + '</b> HP total' + (hp.Head ? ' · head <b>' + hp.Head + '</b>' : '') + (hp.Chest ? ' · thorax <b>' + hp.Chest + '</b>' : '') + '</div>';
}
T.registerPage({id: 'bosses', label: 'Bosses', icon: '⚔', order: 30,
  desc: 'Boss battle plans, health, spawn chances and the kit to bring', keywords: 'boss reshala killa tagilla shturman sanitar glukhar kaban kollontay zryachiy goons knight big pipe birdeye partisan cultist rogues raiders wedge black division spawn chance health hp',
  render(root){
    const wrap = T.pageShell(root, '⚔ Boss battle plans + recommended kit', 'Portrait, battle plan, and the loadout to bring — plus a fallback if your kit isn\'t up to it. Health pools and spawn chances on every card are read from the current ' + modeName() + ' data file (refreshed every 6 h); switch PvE/PvP in the header to see the other mode.');
    const K = kitOf(wrap), flt = K.filter();
    const holder = K.grid(380); K.wait(holder, 'boss data');
    loadBossPics().then(pics => {
      if (!K.alive()) return;
      holder.innerHTML = '';
      const mobs = pics || [], SI = spawnIndex(), covered = new Set();
      const card = (title, mob, names, body, dataOnly) => {
        const d = el('div', {class: 'icard'});
        d.innerHTML = '<div class="ihead"><span class="tb" style="background:' + (dataOnly ? '#8b98ab' : '#f87171') + '">☠</span>' + esc(title) + (dataOnly ? '<span class="clsb" style="margin-left:auto;font-size:9.5px;padding:0 6px">GAME DATA ONLY</span>' : '') + '</div>' +
          (mob && mob.imagePortraitLink ? '<div class="iimg bport" style="min-height:110px" title="Show every health pool">' + '<img src="' + esc(mob.imagePortraitLink) + '" loading="lazy" style="max-height:150px" alt="">' + '</div>' : '') +
          '<div class="ibody">' + hpHtml(mob) + body + spawnHtml(names, SI, mob ? mob.name : title) + '</div>';
        const pt = d.querySelector('.bport');
        if (pt && mob) pt.onclick = () => openD({cat: 'boss', catLabel: 'Boss', name: mob.name, sub: mob.total ? mob.total + ' HP total' : '',
          body: '<p><b>Health by body part</b> (game data):</p><p>' + (Object.entries(mob.hp || {}).map(([k, v]) => esc(k.replace(/([a-z])([A-Z])/g, '$1 $2')) + ': <b>' + v + '</b>').join('<br>') || 'not in the data file') + '</p>'});
        holder.appendChild(d);
      };
      Object.entries(BOSS_NOTES).forEach(([n, txt]) => {
        const mob = mobFor(n, mobs);
        const names = [...new Set([n, n.replace(/s$/, ''), mob ? mob.name : n])];
        names.forEach(x => covered.add(lc(x)));
        const kitKey = Object.keys(BOSS_KIT).find(k => lc(n).includes(lc(k)));
        card(n, mob, names, (BOSS_PATCH[n] ? '<div class="kitline bpatch">' + BOSS_PATCH[n] + '</div>' : '') + '<p>' + txt + '</p>' + (kitKey ? '<div class="kitline">' + BOSS_KIT[kitKey] + '</div>' : ''), false);
      });
      /* bosses the data knows but nobody has written a plan for: data-only cards, no invented tactics */
      const extra = [];
      const want = n => { if (n && n.length >= 4 && !covered.has(lc(n)) && !extra.some(x => lc(x) === lc(n))) extra.push(n); };
      Object.values(SI.idx).forEach(e => want(e.name));
      ['The Wedge', 'Black Div.', 'Shadow of Tagilla', 'Vengeful Killa', 'Partisan'].forEach(n => { if (mobs.some(b => lc(b.name) === lc(n))) want(n); });
      extra.forEach(n => {
        const mob = mobs.find(b => lc(b.name) === lc(n)) || null;
        const kitKey = Object.keys(BOSS_KIT).find(k => lc(n) === lc(k));
        card(n, mob, [n], (kitKey ? '<div class="kitline">' + BOSS_KIT[kitKey] + '</div>' : '') + '<p class="fine">No hand-written battle plan for this one yet — this card only shows what the game data says.</p>', true);
      });
      if (!mobs.length) holder.insertAdjacentHTML('afterbegin', '<div class="psub pnodata" style="grid-column:1/-1">Boss portraits and health: ' + NODATA + '.</div>');
      flt.apply();
    });
  }});

/* ================= 🕯 Cultist Circle (shown on Hideout — where v1 had it — and on Money) ================= */
const CULT_RECIPES =
[['🗿','Cultist figurine → Spooky Skull mask','One-time fixed recipe: sacrifice a Cultist figurine alone, receive the Spooky Skull mask. After the first use the combo goes back to normal value-rules.'],
     ['🔫','Reshala figurine → Golden TT','One-time fixed recipe: the golden TT-33 — worth far more than the figurine. Do this before ever vendoring a Reshala figurine.'],
     ['🪖','Killa figurine → Maska-1SCh (Killa Edition)','One-time fixed recipe: Killa\'s own helmet. Same rule — first use only.'],
     ['📈','The repeatable workhorse: drives & GPUs','No fixed recipe needed — hard drives, SSDs, graphics cards and flash drives carry big base value per rouble, which is why they\'re the community\'s standard 400k filler. The table below ranks the cheapest fillers at current prices.'],
     ['⚠','Don\'t burn figurines blindly','The community keeps discovering new fixed recipes each patch. Before sacrificing any rare figurine/key, check the wiki\'s Cultist Circle recipe list — a one-time recipe wasted is gone forever.']]
;
function cultistSection(K){
  K.h2('🕯 Cultist Circle — sacrifices & recipes', 'Place up to 5 items in the circle. What matters is total <b>BASE value</b> (the hidden vendor value) — NOT flea price. That\'s the whole trick: some cheap-on-flea items carry huge base value.');
  K.box('').innerHTML = `<div class="kitline">HOW THE TIMER TELLS YOU WHAT YOU WON — under <b>350k</b> base: 12h ritual, ordinary loot back. <b>350,001+</b>: 14h ritual, rare/high-value pool. <b>400,000+</b>: 25% chance the circle returns an item you need for an ACTIVE quest or unfinished hideout station — and when that roll hits, the ritual finishes in <b>6 hours</b>. So: sacrifice 400k+, see a 6h timer, celebrate. Keep quests active and hideout modules unbuilt-but-discovered to widen what it can give you.</div>`;
  const rgrid = K.grid(330);
  CULT_RECIPES.forEach(([ic, t, txt]) => { rgrid.insertAdjacentHTML('beforeend', '<div class="icard"><div class="ihead">' + ic + ' ' + t + '</div><div class="ibody"><p>' + txt + '</p></div></div>'); });
  K.box('').innerHTML = '<div class="psub" style="margin-top:6px"><b style="color:#e8e2d0">CHEAPEST WAY TO HIT 400k BASE VALUE TODAY (current prices)</b> — flea cost to assemble a 400k+ sacrifice in ≤5 items, best deals first. Base values are exact; flea prices move.</div>';
  const cgrid = K.grid(300); K.wait(cgrid, 'sacrifice economics');
  return loadLoot().then(lo => {
    if (!K.alive()) return;
    cgrid.innerHTML = '';
    if (!lo || !lo.length){ K.off(cgrid, 'Sacrifice economics'); return; }
    const best = lo.filter(it => it.bp >= 80000 && it.p > 0).map(it => { const cnt = Math.ceil(400000 / it.bp); return {it, cnt, cost: cnt * it.p, tot: cnt * it.bp}; })
      .filter(x => x.cnt <= 5).sort((a, b) => a.cost - b.cost).slice(0, 12);
    if (!best.length){ cgrid.innerHTML = '<div class="psub">No item in the current data reaches 400k base value in 5 slots with a known flea price.</div>'; return; }
    best.forEach(x => {
      cgrid.insertAdjacentHTML('beforeend', '<div class="icard"><div class="ihead" style="font-size:12px">' + pic(x.it.ic, 30) + x.cnt + '× ' + iN(x.it.n) + '</div>' +
        '<div class="ibody" style="font-size:11.5px"><b class="good" style="font-size:13px">≈' + fmt(x.cost) + '₽ on flea</b> → ' + fmt(x.tot) + '₽ base value · ' + x.cnt + ' of 5 slots<br><span class="dim">base ' + fmt(x.it.bp) + '₽ each · flea ≈' + fmt(x.it.p) + '₽ each</span></div></div>');
    });
  });
}

/* ================= 🏠 HIDEOUT ================= */
const CASH = /^(Roubles|Dollars|Euros)$/;
T.registerPage({id: 'hideout', label: 'Hideout', icon: '🏠', order: 40,
  desc: 'Station upgrade tree, priority shopping list, Cultist Circle', keywords: 'hideout station upgrade workbench lavatory medstation intelligence center bitcoin farm generator cultist circle sacrifice shopping list',
  render(root){
    const wrap = T.pageShell(root, '🏠 Hideout — station upgrade tree', 'Every station laid out as a tree: level → the exact items it needs, with icons and ' + FRESH + '. The priority list on top is everything you\'ll ever need, ranked by total cost. Patch 1.1.0 simplified level 1–3 construction, removed the found-in-raid requirement from several materials and added money costs to many stations — the in-game hideout screen shows which items (if any) must still be found in raid.');
    const K = kitOf(wrap), flt = K.filter();
    const holder = K.box(''); K.wait(holder, 'hideout requirements');
    loadHideout().then(st => {
      if (!K.alive()) return;
      holder.innerHTML = '';
      if (!st || !st.length){ K.off(holder, 'Hideout requirements'); return; }
      const reqs = lv => (lv && lv.itemRequirements) || [];
      const agg = {};
      st.forEach(stn => (stn.levels || []).forEach(lv => reqs(lv).forEach(r => { const n = r.item.name; if (CASH.test(n)) return; if (!agg[n]) agg[n] = {n, c: 0, p: r.item.avg24hPrice || 0, ic: r.item.iconLink || ''}; agg[n].c += r.count; })));
      const top = Object.values(agg).sort((a, b) => (b.c * b.p) - (a.c * a.p)).slice(0, 16);
      holder.insertAdjacentHTML('beforeend', '<div class="kitline">' + ALWAYS_TAKE.replace('Exact current requirements are in the live list below.', 'Exact current requirements are in the lists below.') + '</div>' +
        '<div class="kitline">PRIORITY SHOPPING LIST — biggest total cost first: ' + top.map(it => '<span class="chip" data-item="' + esc(it.n) + '">' + pic(it.ic) + esc(it.n) + ' <b>×' + it.c + '</b>' + (it.p ? ' · ' + fmt(it.c * it.p) + '₽' : '') + '</span>').join('') + '</div>');
      const grid2 = el('div', {class: 'pgrid', style: 'grid-template-columns:repeat(auto-fill,minmax(370px,1fr));margin-top:12px'}); holder.appendChild(grid2);
      st.forEach(stn => {
        const lvls = (stn.levels || []).map(lv => {
          const items = reqs(lv).filter(r => !CASH.test(r.item.name)).map(r => '<li><span class="chip" data-item="' + esc(r.item.name) + '">' + pic(r.item.iconLink) + esc(r.item.name) + ' <b>×' + r.count + '</b>' + (r.item.avg24hPrice ? ' <span class="dim">' + fmt(r.count * r.item.avg24hPrice) + '₽</span>' : '') + '</span></li>').join('');
          const cash = reqs(lv).filter(r => CASH.test(r.item.name)).map(r => '<li><span class="slot">CASH</span> ' + fmt(r.count) + ' ' + esc(r.item.name) + '</li>').join('');
          return '<li><b style="color:#9a8866">LEVEL ' + lv.level + '</b><ul>' + ((items + cash) || '<li class="dim">no items — cash, skills or other stations</li>') + '</ul></li>';
        }).join('');
        grid2.insertAdjacentHTML('beforeend', '<div class="icard"><div class="ihead">🏗 ' + esc(stn.name) + '</div><div class="ibody"><ul class="tree"><li><ul>' + lvls + '</ul></li></ul></div></div>');
      });
      flt.apply();
    });
    const p = cultistSection(K); if (p) p.then(() => { if (K.alive()) flt.apply(); });
  }});

/* ================= 💰 MONEY ================= */
const STRATS =
[['🧟','Scav in, every single cooldown','Free loot with zero risk to your kit. Interchange or Streets scav runs average 100–300k a pop — hit tech stores/registers, take the closest extract, dump everything into the stash. Do this between PMC raids and you never go broke.'],
     ['📋','At your level, QUESTS are the money','Quest rewards + trader rep + unlocks are worth more than any loot run at L20. Stack every quest on the same map (🔍 search your mission) and clear 3–4 objectives per raid. Rep unlocks the traders that make every other strategy cheaper.'],
     ['🖥','The tech-loot circuit — Interchange','Techlight → Rasmussen → German → OLI shelves in one lap. Graphics cards, CPUs, SSDs, phones. KEEP every GPU — the Bitcoin farm (L35+ hideout) turns them into passive income forever. This lap is marked on the Interchange map (💰 loot layer).'],
     ['☠','PvE boss farming','Check the ⚔ Bosses page or each map\'s Intel panel for the current spawn %. One Killa kill = 150–250k in sellable gear (6B13 M, Maska, RPK). Use the MP-153 flechette build from 🔧 Builds — 3k of shells for 200k of loot. Reshala\'s guards carry moddable AKs that vendor well too.'],
     ['🔑','Jackets & safes route — Customs / Ground Zero','Keys weigh nothing, stack in your pocket, and rare ones sell for 6-7 figures on flea. Marked-room and resort keys are lottery tickets. Every jacket/safe spawn is on the map (🔑 layer); check any key\'s current price in the search box up top.'],
     ['🏠','Hideout before flea gambling','Stations pay you forever. Priority: Lavatory 2 + Workbench 1 + Intel 1 → the craft list below becomes passive income between raids. The 🏠 tab tells you exactly what to buy — never sell anything on that list.'],
     ['⚖','Sell it RIGHT — three rules','1) Never sell what the 🏠 Hideout list needs. 2) Small & valuable → flea in the evening (most buyers online); bulky & cheap → trader, instantly. 3) The junk table below gives the verdict per item — trust the per-slot number. <b>PATCH 1.1.0:</b> flea fee rose 3%→{FEE}% and traders now pay ~20% LESS — the flea got relatively better for anything valuable, and vendoring junk got worse: lean harder on the FLEA verdicts below.'],
     ['🛡','Insure everything, always','Prapor insurance costs pennies and in PvE your gear comes back reliably. Died deep? Stash your kit in a bush before the fight ends — insurance returns what nobody "took". An insured death costs 10% of an uninsured one.']]
;
T.registerPage({id: 'money', label: 'Money', icon: '💰', order: 50,
  desc: 'Money strategies, junk ₽-per-slot, craft and barter profits', keywords: 'roubles rubles profit flea market fee junk loot value crafts barters cultist circle sell trader scav run insurance bitcoin',
  render(root){
    const wrap = T.pageShell(root, '💰 Money — strategies, junk values, crafts & barters', 'How to actually build a bankroll: proven strategies for your level, what junk is worth keeping (flea values, ranked by rouble-per-slot), the most profitable hideout crafts per hour, and trader barters that print money. All figures use ' + FRESH + '.');
    const K = kitOf(wrap), flt = K.filter();
    const fl = fleaInfo(), feePct = fl && fl.fee ? Math.round(fl.fee * 1000) / 10 : 5;
    const rules = K.box('');
    rules.innerHTML = '<div class="kitline"><b>THE RULES RIGHT NOW</b> — ' +
      (fl ? 'Flea market (' + modeName() + ' data file): unlocks at PMC level <b>' + esc(fl.minLevel) + '</b> · listing fee <b>' + feePct + '%</b>' + (S.lvl && fl.minLevel && parseInt(S.lvl) < fl.minLevel ? ' · <span class="lock">🔒 you are level ' + esc(S.lvl) + ' — sell to traders until then</span>' : '') + '. '
          : 'Flea market level and fee are not in the data file right now (rebuilt every 6 hours) — check the flea screen in game. ') +
      'Since patch 1.1.0 traders charge about 25% more and pay about 20% less for what you sell them, and trader loyalty levels no longer need money spent — only PMC level and reputation. ' +
      'Since patch 1.3.5 (PvE) gear looted from PMC bots is <b>not</b> marked Found in Raid — sell or wear it, but don\'t count on it for anything that needs Found-in-Raid items.</div>';
    const strat = K.grid(360);
    STRATS.forEach(([ic, t, txt]) => { strat.insertAdjacentHTML('beforeend', '<div class="icard"><div class="ihead">' + ic + ' ' + t + '</div><div class="ibody"><p>' + txt.replace('{FEE}', feePct) + '</p></div></div>'); });
    K.box('').innerHTML = '<div class="psub">Jump to: <span class="tool inl" data-go="' + T.href('builds') + '">🔧 Builds</span> <span class="tool inl" data-go="' + T.href('hideout') + '">🏠 Hideout list</span> <span class="tool inl" data-go="' + T.href('bosses') + '">⚔ Boss spawn chances</span> <span class="tool inl" data-map="interchange">🗺 Interchange map</span> <span class="tool inl" data-map="customs">🗺 Customs map</span></div>';
    K.h2('💎 Junk worth keeping (current flea values, ₽ per inventory slot)', 'Ranked by rouble-per-slot — the honest measure of loot. Verdict says where to sell it. If it\'s not here and it\'s not on the 🏠 list, vendor it and move on.');
    const junk = K.grid(300); K.wait(junk, 'junk values');
    const lootP = loadLoot();
    lootP.then(lo => {
      if (!K.alive()) return;
      junk.innerHTML = '';
      if (!lo || !lo.length){ K.off(junk, 'Junk values'); return; }
      lo.filter(it => it.p > 0).map(it => ({...it, ps: Math.round(it.p / ((it.w || 1) * (it.h || 1)))})).sort((a, b) => b.ps - a.ps).slice(0, 24).forEach(it => {
        const verdict = it.p > 1.3 * it.tv ? '<b class="good">SELL: FLEA</b>' : (it.tv >= it.p ? '<b style="color:#facc15">SELL: ' + esc(it.tn) + ' (instant)</b>' : '<b style="color:#8b98ab">either</b>');
        junk.insertAdjacentHTML('beforeend', '<div class="icard"><div class="ihead" style="font-size:12px">' + pic(it.ic, 30) + iN(it.n) + '</div>' +
          '<div class="ibody" style="font-size:11.5px"><b style="color:#e8e2d0;font-size:13px">' + fmt(it.ps) + '₽/slot</b> · ' + (it.w || 1) + '×' + (it.h || 1) + ' · flea ≈' + fmt(it.p) + '₽' + (it.tv ? ' · ' + esc(it.tn) + ' pays ' + fmt(it.tv) + '₽' : '') + '<br>' + verdict + '</div></div>');
      });
      flt.apply();
    });
    K.h2('⚗ Most profitable hideout crafts (current prices, profit per hour)', 'Buy inputs on flea, craft, sell output — profit shown is after input costs' + (fl ? ' but before the ' + feePct + '% flea fee' : '') + '. Needs the station level on the badge; see 🏠 for upgrade costs.');
    const cr = K.grid(330); K.wait(cr, 'craft economics');
    const sum = list => (list || []).reduce((s, r) => s + ((r.item.avg24hPrice || 0) * r.count), 0);
    const outName = list => (list || []).map(r => r.count + '× ' + iN(r.item.name, esc(r.item.shortName || r.item.name))).join(' + ');
    const inNames = list => (list || []).map(r => r.count + '× ' + esc(r.item.name)).join(', ');
    loadCrafts().then(cs => {
      if (!K.alive()) return;
      cr.innerHTML = '';
      if (!cs || !cs.length){ K.off(cr, 'Craft economics'); return; }
      const best = cs.map(c => {
        const cost = sum(c.requiredItems), rev = sum(c.rewardItems);
        const missing = (c.requiredItems || []).some(r => !r.item.avg24hPrice) || (c.rewardItems || []).some(r => !r.item.avg24hPrice);
        return {c, cost, rev, missing, ph: c.duration ? Math.round((rev - cost) / (c.duration / 3600)) : 0};
      }).filter(x => !x.missing && x.rev > 0 && x.ph > 0).sort((a, b) => b.ph - a.ph).slice(0, 12);
      if (!best.length) cr.innerHTML = '<div class="psub">No craft is profitable at current flea prices (or its inputs have no recent flea price).</div>';
      best.forEach(({c, cost, rev, ph}) => {
        const out = (c.rewardItems || [])[0];
        cr.insertAdjacentHTML('beforeend', '<div class="icard"><div class="ihead" style="font-size:12px">' + (out ? pic(out.item.iconLink, 30) : '') + outName(c.rewardItems) + '<span class="clsb" style="margin-left:auto">' + esc(((c.station && c.station.name) || '').split(' ')[0]) + ' L' + c.level + '</span></div>' +
          '<div class="ibody" style="font-size:11.5px"><b class="good" style="font-size:13px">+' + fmt(ph) + '₽/hr</b> · ' + Math.round(c.duration / 360) / 10 + 'h craft · inputs ≈' + fmt(cost) + '₽ → output ≈' + fmt(rev) + '₽<br><span class="dim">needs: ' + inNames(c.requiredItems) + '</span></div></div>');
      });
      flt.apply();
    });
    K.h2('🔁 Barters that print money (current prices)', 'Hand the trader cheap flea items, receive something worth more — profit is reward value minus input cost. LL badge shows the trader loyalty needed.');
    const bt = K.grid(330); K.wait(bt, 'barter economics');
    loadBarters().then(bs => {
      if (!K.alive()) return;
      bt.innerHTML = '';
      if (!bs || !bs.length){ K.off(bt, 'Barter economics'); return; }
      const lvl = myLevel();
      const best = bs.map(b => {
        const cost = sum(b.requiredItems), rev = sum(b.rewardItems);
        const missing = (b.requiredItems || []).some(r => !r.item.avg24hPrice);
        return {b, cost, rev, missing, pf: rev - cost};
      }).filter(x => !x.missing && x.rev > 0 && x.pf > 0).sort((a, b) => b.pf - a.pf).slice(0, 12);
      if (!best.length) bt.innerHTML = '<div class="psub">No barter is profitable at current flea prices.</div>';
      best.forEach(({b, cost, rev, pf}) => {
        const out = (b.rewardItems || [])[0];
        const tn = (b.trader && b.trader.name) || '';
        const pl = (TRADER_LVL[tn] || [])[b.level - 1];
        bt.insertAdjacentHTML('beforeend', '<div class="icard"><div class="ihead" style="font-size:12px">' + (out ? pic(out.item.iconLink, 30) : '') + outName(b.rewardItems) + '<span class="clsb" style="margin-left:auto">' + esc(tn) + ' LL' + b.level + (pl ? ' ≈L' + pl : '') + (pl && pl > lvl ? ' 🔒' : '') + '</span></div>' +
          '<div class="ibody" style="font-size:11.5px"><b class="good" style="font-size:13px">+' + fmt(pf) + '₽ profit</b> · give ≈' + fmt(cost) + '₽ → get ≈' + fmt(rev) + '₽<br><span class="dim">give: ' + inNames(b.requiredItems) + '</span></div></div>');
      });
      flt.apply();
    });
    const p = cultistSection(K); if (p) p.then(() => { if (K.alive()) flt.apply(); });
  }});

/* ================= 🎒 MY KIT ================= */
/* inline version of the shared item card (same fields T.showItem shows) */
function itemCardHtml(it, others){
  const sk = Object.keys(SPECIAL_NOTES).find(k => lc(it.name).includes(lc(k)));
  const spawn = it.spawnsOn ? Object.entries(it.spawnsOn).sort((a, b) => b[1] - a[1]).map(([id, c]) => { const m = MAPS.find(x => x.id === id); return '<span class="tool inl" data-spawn="' + esc(id) + '">' + esc(m ? m.label : id) + ' · ' + c + ' spot' + (c > 1 ? 's' : '') + '</span>'; }).join(' ') : '';
  const isKey = (it.types || []).includes('keys');
  const d = it.description || '';
  return '<div class="icard" style="max-width:640px"><div class="ihead" style="font-size:12.5px">' + pic(it.iconLink, 28, true) + esc(it.name) + (it.category && it.category.name ? '<span class="clsb" style="margin-left:auto;font-size:9.5px;padding:0 6px;white-space:nowrap">' + esc(it.category.name) + '</span>' : '') + '</div><div class="ibody">' +
    (d ? '<p class="fine" style="font-size:11.5px">' + esc(d.slice(0, 360)) + (d.length > 360 ? '…' : '') + '</p>' : '') +
    '<p style="margin-top:5px"><b>Flea:</b> ' + (it.noFlea ? '<span class="bad">cannot be listed on the flea market</span>' : (it.avg24hPrice ? '≈' + fmt(it.avg24hPrice) + '₽ (24 h average)' : 'no recent offers')) +
    (it.sellTo ? '<br><b>Best trader to sell to:</b> ' + esc(it.sellTo[0]) + ' ' + fmt(it.sellTo[1]) + '₽' : '') +
    '<br><b>Where to buy:</b> ' + (traderOffers(it).length ? traderOffers(it).map(o => esc(o.vendor.name) + llInfo(o.vendor).txt + ' (' + fmt(o.priceRUB) + '₽)').join(' · ') : esc(bestSeller(it))) + '</p>' +
    (spawn ? '<p><b>Known loose-loot spawn spots</b> (click to see them on the map):<br>' + spawn + '</p>' : '') +
    (isKey ? '<p><span class="tool inl" data-key="open">🚪 What does this key open?</span> <span class="tool inl" data-key="get">💎 Where do I get it?</span></p>' : '') +
    (sk ? '<div class="kitline" style="margin-top:8px">' + SPECIAL_NOTES[sk] + '</div>' : '') +
    '<p style="margin-top:6px"><span class="tool inl" data-full="1">Open the full item card</span> ' + (it.wikiLink ? '<a href="' + esc(it.wikiLink) + '" target="_blank" rel="noopener" style="font-size:11.5px">Wiki page (backup) ↗</a>' : '') + '</p>' +
    (others && others.length ? '<p class="fine">Not what you meant? ' + others.map(o => '<span class="chip pick" data-alt="' + esc(o.name) + '">' + esc(o.name) + '</span>').join('') + '</p>' : '') +
    '</div></div>';
}
T.registerPage({id: 'kit', label: 'My Kit', icon: '🎒', order: 60,
  desc: 'Grade the gun, ammo and armor you carry; look up any item', keywords: 'my kit check loadout grade verdict item lookup what does it penetrate upgrade',
  render(root){
    const wrap = T.pageShell(root, '🎒 My Kit check', 'Type what you\'re actually carrying — get a verdict against the current meta, exactly what it penetrates, and the cheapest upgrade that would actually matter. Anything that isn\'t a gun, round or armor piece is looked up in the full item index (about 5,000 items).');
    const K = kitOf(wrap);
    const holder = K.box(''); K.wait(holder, 'the weapon, ammo and gear tables');
    Promise.all([loadGuns(), loadAmmo(), loadGear()]).then(([guns, am, gr]) => {
      if (!K.alive()) return;
      holder.innerHTML = '';
      /* NEVER hide the inputs — each lookup falls back to the full item index if its table is missing */
      const gearAll = gr ? [...(gr.armor || []), ...(gr.rig || []), ...(gr.helm || [])] : [];
      const missing = [(!guns || !guns.length) && 'weapons', (!am || !am.length) && 'ammo', !gearAll.length && 'armor / rigs / helmets'].filter(Boolean);
      if (missing.length) holder.insertAdjacentHTML('beforeend', '<div class="psub pnodata">The ' + missing.join(', ') + ' table' + (missing.length > 1 ? 's are' : ' is') + ' not in the game-data file right now (it is rebuilt every 6 hours) — those lookups use the full item index meanwhile, so you still get prices and sellers, just no verdict.</div>');
      const mk = (label, ph) => { const d = el('div'); d.innerHTML = '<h2 class="ph2 kh">' + label + '</h2><input class="pfind" type="search" autocomplete="off" spellcheck="false" placeholder="' + esc(ph) + '"><div class="kout"></div>'; holder.appendChild(d); return [d.querySelector('input'), d.querySelector('.kout')]; };
      /* universal fallback: anything not in the guns/ammo/gear tables (melee, special items, containers…) gets a full item-index lookup */
      const fallback = (inp, out, what) => {
        const q = inp.value.trim();
        if (q.length < 3){ out.innerHTML = q ? '<div class="psub">Keep typing…</div>' : ''; return; }
        const my = out._seq = (out._seq || 0) + 1;
        out.innerHTML = '<div class="psub">Not a ' + what + ' — checking the full item index…</div>';
        itemSearch(q, 5).then(its => {
          if (out._seq !== my || !K.alive() || inp.value.trim() !== q) return;
          const it = (its || [])[0];
          if (!it){ out.innerHTML = '<div class="psub">Nothing in the item index matches that — check the spelling (the lookup is typo-tolerant, so try fewer letters), or use the search box in the header.</div>'; return; }
          out.innerHTML = itemCardHtml(it, its.slice(1, 5));
          out.onclick = e => {
            const t = e.target;
            if (t.closest('[data-full]')){ T.showItem(it); return; }
            const sp = t.closest('[data-spawn]'); if (sp){ if (typeof T.mapItem === 'function') T.mapItem(sp.dataset.spawn, it.name); else openMap(sp.dataset.spawn, ''); return; }
            const ky = t.closest('[data-key]'); if (ky){ const f = ky.dataset.key === 'open' ? (typeof keyOpen === 'function' ? keyOpen : null) : (typeof keyGet === 'function' ? keyGet : null); if (f) f(it.name); else T.showItem(it); return; }
            const alt = t.closest('[data-alt]'); if (alt){ inp.value = alt.dataset.alt; inp.dispatchEvent(new Event('input')); }
          };
        });
      };
      const wire = (inp, fn) => inp.addEventListener('input', debounce(fn, 160));

      const [gi, go] = mk('Your weapon — or ANY item', 'e.g. "ADAR", "MP5", "Red Rebel", "LEDX", "GPU"…');
      wire(gi, () => {
        const q = gi.value.trim(); go.onclick = null; go._seq = (go._seq || 0) + 1;
        const g = pickGun(guns, q) || (q.length >= 4 ? (guns || []).find(x => fz((x.n || '') + ' ' + (x.sn || ''), q)) : null);
        if (!g){ fallback(gi, go, 'firearm'); return; }
        let tier = null, why = '';
        TIERS.forEach(([t, c, rows]) => rows.forEach(([nm2, wy, gq2]) => { if (!tier && gq2 && lc(g.n + ' ' + g.sn).includes(lc(gq2))){ tier = [t, c]; why = wy; } }));
        const alt = tier ? (tier[0] === 'S' ? 'Top of the meta — feed it the right ammo and it\'s a monster.' : (tier[0] === '⚠' ? 'Currently rated AVOID — it works, but you\'re fighting the gun. See 🔧 Builds for what to replace it with.' : 'Solid pick. Next step up: see the S-tier band in 🔫 Weapons or the 🔧 Builds page.')) : 'Not on the tier list — usually means mid, not bad. With the right ammo it still kills: check its caliber in 🎯 Ammo' + (g.pr && g.pr.cal ? ' (' + esc(g.pr.cal.replace('Caliber', '')) + ')' : '') + '.';
        go.innerHTML = '<div class="icard" style="max-width:640px"><div class="ihead">' + (tier ? '<span class="tb" style="background:' + tier[1] + '">' + tier[0] + '</span>' : '') + iN(g.n) + '</div><div class="iimg">' + pic(g.im, 0, true) + '</div><div class="ibody">' +
          (g.pr ? statBar('Ergonomics', g.pr.erg, '#4ade80', g.pr.erg) + statBar('V. recoil', g.pr.rec / 2, '#f87171', g.pr.rec) : '') +
          '<p style="margin-top:6px">' + (tier ? '<b style="color:' + tier[1] + '">' + tier[0] + '-tier.</b> ' + why + ' ' : '') + alt + '</p>' +
          (tier ? '<p class="fine">' + META_LABEL + '.</p>' : '') +
          '<div style="font-size:11.5px;margin-top:4px">' + (buyLine(g, '') || '') + '</div>' +
          '<p style="margin-top:6px"><span class="tool inl" data-go="' + T.href('weapons') + '">🔫 Weapons</span> <span class="tool inl" data-go="' + T.href('builds') + '">🔧 Builds</span> <span class="tool inl" data-go="' + T.href('ammo') + '">🎯 Ammo</span></p></div></div>';
      });

      const [ai, ao] = mk('Your ammo', 'e.g. "PS gzh", "M855", "Warmageddon", "7N40"…');
      wire(ai, () => {
        const raw = ai.value.trim(), q = raw.toLowerCase(); ao.onclick = null; ao._seq = (ao._seq || 0) + 1;
        if (q.length < 2){ ao.innerHTML = ''; return; }
        let hits = (am || []).filter(a => a.item && lc(a.item.name).includes(q));
        if (!hits.length && q.length >= 4) hits = (am || []).filter(a => a.item && fz(a.item.name, q));
        hits = hits.sort((a, b) => b.penetrationPower - a.penetrationPower).slice(0, 3);
        if (!hits.length){ fallback(ai, ao, 'round'); return; }
        ao.innerHTML = hits.map(a => {
          const better = (am || []).filter(x => x.item && x.caliber === a.caliber && x.penetrationPower > a.penetrationPower && traderOffers(x.item).length).sort((x, y) => y.penetrationPower - x.penetrationPower).slice(0, 2);
          return '<div class="icard" style="max-width:640px;margin-bottom:10px"><div class="ihead" style="font-size:12.5px">' + pic(a.item.iconLink, 26, true) + iN(a.item.name) + '</div><div class="ibody">' +
            statBar('Pen', a.penetrationPower * 1.4, penCol(a.penetrationPower), a.penetrationPower) + statBar('Damage', a.damage / 1.9, '#f87171', a.damage) +
            '<div style="margin:6px 0 2px">' + ammoVsArmor(a.penetrationPower) + '</div>' +
            '<div style="font-size:11.5px;color:#d8d2c0;margin-bottom:2px">☠ ' + (a.penetrationPower >= 50 ? 'Boss-viable — punches Killa/Tagilla plates.' : a.penetrationPower >= 40 ? 'Kills boss guards; vs Killa/Tagilla aim stomach, legs or face-gap.' : a.penetrationPower >= 30 ? 'Bosses: legs only.' : 'Bosses: legs only — and bring a lot of it.') + '</div>' +
            '<div style="font-size:11.5px">' + (a.initialSpeed ? a.initialSpeed + ' m/s · ' : '') + esc(bestSeller(a.item)) + '</div>' +
            (better.length ? '<div class="kitline" style="margin-top:8px">Better in this caliber, trader-buyable: ' + better.map(b => '<span class="chip" data-item="' + esc(b.item.name) + '">' + pic(b.item.iconLink, 0, true) + esc(b.item.name) + ' <b style="color:' + penCol(b.penetrationPower) + '">' + b.penetrationPower + ' pen</b> · ' + esc(bestSeller(b.item)) + '</span>').join('') + '</div>' : '') +
            '</div></div>'; }).join('');
      });

      const [ri, ro] = mk('Your armor / rig / helmet', 'e.g. "PACA", "Korund", "ULACH", "6B5"…');
      wire(ri, () => {
        const raw = ri.value.trim(), q = raw.toLowerCase(); ro.onclick = null; ro._seq = (ro._seq || 0) + 1;
        if (q.length < 2){ ro.innerHTML = ''; return; }
        const it = gearAll.find(x => lc((x.n || '') + ' ' + (x.sn || '')).includes(q)) || (q.length >= 4 ? gearAll.find(x => fz((x.n || '') + ' ' + (x.sn || ''), q)) : null);
        if (!it){ fallback(ri, ro, 'piece of armor'); return; }
        const verdict = it.cl >= 5 ? 'PMC-fight ready — stops most mid-tier rounds; only 50+ pen goes through reliably.' : it.cl === 4 ? 'Stops scavs and budget ammo. Any 40+ pen round goes straight through — don\'t trade with juiced PMCs.' : it.cl >= 1 ? 'Speed kit — practically anything a PMC fires penetrates this. Win with angles and first shots, not trades.' : 'No ballistic protection — storage only.';
        ro.innerHTML = '<div class="icard" style="max-width:640px"><div class="ihead" style="font-size:12.5px">' + pic(it.ic, 28, true) + iN(it.n) + '</div><div class="ibody">' +
          (it.cl ? '<span class="clsb">C' + it.cl + '</span> ' : '') + (it.du ? 'durability ' + it.du + ' · ' : '') + esc(it.mat || '') + (it.cap ? ' · ' + it.cap + ' slots' : '') +
          '<p style="margin-top:6px">' + verdict + '</p>' +
          (it.cl >= 1 && it.cl <= 3 ? '<p class="fine">House rule: class 3 and below is obsolete — the cheapest real upgrade is any class 4 piece on the <span class="tool inl" data-go="' + T.href('gear') + '">🛡 Gear</span> page.</p>' : '') +
          '<p class="fine">Rule of thumb: a round penetrates reliably when its pen ≥ class×10 (class 4 ≈ 40 pen, class 5 ≈ 50).</p>' +
          '<div style="font-size:11.5px;margin-top:4px">' + buyLine(it, 'loot / barter only') + '</div>' +
          '<p style="margin-top:6px"><span class="tool inl" data-go="' + T.href('gear') + '">🛡 Plate Finder — which plates fit it</span></p></div></div>';
      });
    });
  }});

/* ================= keep pages in step with the rest of the app ================= */
function redrawActive(){
  const id = T.route.page, def = T.pages[id];
  if (!def || !MINE.includes(id)) return;
  const view = document.getElementById('view'); if (!view) return;
  try{ def.render(view, T.route.args || [], true); }catch(e){ console.error(e); }
}
T.on('data', redrawActive);                                   /* PvE/PvP switch reloads the data file */
T.on('level', () => { if (T.route.page === 'builds' && buildsLive) buildsLive(); else if (T.route.page === 'money') redrawActive(); });

/* v1 entry point kept as a shim: ported code in other files may still call showPage('ammo') / showPage('map') */
window.showPage = function(v){
  if (v === 'map') T.go(T.href('map', LS.raw('tkm_last') || 'customs'));
  else T.go(T.href(v));
};

})();
