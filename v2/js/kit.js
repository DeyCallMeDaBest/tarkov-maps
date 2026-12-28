"use strict";
/* kit.js — My Kit: a visual loadout board. Pick what you carry (pictures, not typing), get a report:
   what your ammo goes through, what your armor stops, whether the parts fit together, cost, and upgrades you can buy now.
   The kit is saved on this device (tkm_kit). All numbers come from the game-data file for the selected mode. */
(function(){
  const SLOTS = [
    {k: 'gun', label: 'Primary weapon', ic: '🔫', hint: 'Your main gun', wide: true},
    {k: 'ammo', label: 'Ammo', ic: '🎯', hint: 'The rounds loaded in it'},
    {k: 'helm', label: 'Helmet', ic: '⛑', hint: 'Head protection'},
    {k: 'armor', label: 'Body armor', ic: '🛡', hint: 'Armor vest or armored rig'},
    {k: 'rig', label: 'Chest rig', ic: '🎽', hint: 'Where your magazines go'},
    {k: 'bp', label: 'Backpack', ic: '🎒', hint: 'Loot space'}
  ];
  let KIT = LS.get('tkm_kit', {}) || {};
  const save = () => LS.set('tkm_kit', KIT);
  const big = u => u ? u.replace(/-(icon|grid-image|base-image)\.webp$/, '-512.webp') : '';
  const img = (u, cls) => u ? '<img class="' + (cls || '') + '" src="' + big(u) + '" loading="lazy" onerror="if(this.dataset.f)return;this.dataset.f=1;this.src=\'' + u + '\'">' : '';
  const calName = c => String(c || '').replace(/^Caliber/, '').replace('NATO', ' NATO').replace(/^(\d)(\d\d)x/, '$1.$2x').replace(/^(\d\d)(\d)x/, '$1.$2x');
  const cheapest = x => (x.bf && x.bf[0]) ? {p: x.bf[0].priceRUB, who: x.bf[0].vendor.name + llInfo(x.bf[0].vendor).txt, lvl: llInfo(x.bf[0].vendor).lvl} : (x.p ? {p: x.p, who: 'flea', lvl: 15} : null);
  const ammoBuy = a => { const o = (a.item.buyFor || []).filter(b => b.vendor && b.vendor.name !== 'Flea Market').sort((x, y) => x.priceRUB - y.priceRUB)[0];
    return o ? {p: o.priceRUB, who: o.vendor.name + llInfo(o.vendor).txt, lvl: llInfo(o.vendor).lvl} : (a.item.avg24hPrice ? {p: a.item.avg24hPrice, who: 'flea', lvl: 15} : null); };

  /* ---------- data ---------- */
  let D = null;
  async function load(){
    const [guns, ammo, gear] = await Promise.all([loadGuns(), loadAmmo(), loadGear()]);
    const g = gear || {armor: [], rig: [], bp: [], helm: []};
    D = {
      gun: (guns || []).filter(x => x.pr),
      ammo: (ammo || []).filter(a => a.item && a.item.name && a.penetrationPower != null).map(a => Object.assign({n: a.item.name, ic: a.item.iconLink}, a)),
      helm: g.helm || [],
      armor: (g.armor || []).concat((g.rig || []).filter(r => r.cl > 0).map(r => Object.assign({armoredRig: true}, r))),
      rig: g.rig || [], bp: g.bp || []
    };
    return D;
  }
  const find = (k, name) => name && D ? (D[k] || []).find(x => x.n === name) || null : null;

  /* ---------- scoring (simple, stated rules of thumb — shown to the player in words) ---------- */
  const vsClass = (pen, c) => pen >= c * 10 ? 2 : (pen >= c * 10 - 7 ? 1 : 0);                 /* 2 goes through, 1 slowly, 0 bounces */
  const fireGrade = pen => pen >= 50 ? 'S' : pen >= 40 ? 'A' : pen >= 30 ? 'B' : pen >= 20 ? 'C' : 'D';
  const armGrade = cl => cl >= 6 ? 'S' : cl === 5 ? 'A' : cl === 4 ? 'B' : cl > 0 ? 'D' : '–';
  const GCOL = {S: '#f87171', A: '#fb923c', B: '#facc15', C: '#a3e635', D: '#8b98ab', '–': '#4a5568'};
  function tierOf(gun){
    const tiers = T.META_TIERS || T.metaTiers || [];
    for (const [tier, color, rows] of tiers) for (const r of rows){ const q = String(r[2] || '').toLowerCase(); if (q && ((gun.n + ' ' + gun.sn).toLowerCase().includes(q))) return {tier, color, why: r[1], title: r[0]}; }
    return null;
  }

  /* ---------- picker ---------- */
  function rowsFor(k){
    const list = (D[k] || []).slice();
    if (k === 'ammo'){
      const g = find('gun', KIT.gun);
      const fit = g ? list.filter(a => a.caliber === g.pr.cal) : list;
      return (fit.length ? fit : list).sort((a, b) => b.penetrationPower - a.penetrationPower);
    }
    if (k === 'gun') return list.sort((a, b) => (tierOf(b) ? 1 : 0) - (tierOf(a) ? 1 : 0) || a.n.localeCompare(b.n));
    if (k === 'armor' || k === 'helm') return list.sort((a, b) => b.cl - a.cl || (a.p || 9e9) - (b.p || 9e9));
    return list.sort((a, b) => (b.cap || 0) - (a.cap || 0));
  }
  function tileSub(k, x){
    if (k === 'ammo'){ const b = ammoBuy(x); return 'pen <b style="color:' + penCol(x.penetrationPower) + '">' + x.penetrationPower + '</b> · dmg ' + x.damage + (b ? ' · ' + esc(b.who) : ''); }
    if (k === 'gun') return esc(calName(x.pr.cal)) + ' · recoil ' + x.pr.rec;
    if (k === 'armor' || k === 'helm') return 'class <b>' + (x.cl || '?') + '</b>' + (x.armoredRig ? ' · armored rig' : '') + (x.cl > 0 && x.cl <= 3 ? ' · <span class="bad">obsolete</span>' : '');
    return (x.cap || 0) + ' slots' + (x.gr && x.gr.length ? ' · ' + gridSum(x.gr) : '');
  }
  function pick(slot){
    const all = rowsFor(slot.k);
    const g = find('gun', KIT.gun);
    T.ui.modal({title: slot.ic + ' Choose your ' + slot.label.toLowerCase(), wide: true,
      html: (slot.k === 'ammo' && g ? '<p class="modal-p">Showing rounds that fit your <b>' + esc(g.sn || g.n) + '</b> (' + esc(calName(g.pr.cal)) + '), strongest first.</p>' : '') +
        '<input class="modal-in" id="kpq" placeholder="Type to filter — spelling mistakes are fine"><div class="kpgrid" id="kpgrid"></div>',
      buttons: [{label: 'Clear this slot', value: '__clear'}, {label: 'Cancel', value: null}],
      onOpen: (box, close) => {
        const grid = box.querySelector('#kpgrid'), inp = box.querySelector('#kpq');
        const draw = () => {
          const q = inp.value.trim();
          const rows = (q.length >= 2 ? all.filter(x => fz(x.n + ' ' + (x.sn || ''), q)) : all).slice(0, 60);
          grid.innerHTML = rows.length ? '' : '<div class="psub">Nothing matches. Try fewer letters.</div>';
          rows.forEach(x => {
            const t = el('div', {class: 'kptile' + (KIT[slot.k] === x.n ? ' on' : ''), tabindex: '0', role: 'button'}, img(x.im || x.ic) + '<b>' + esc(x.sn && slot.k !== 'ammo' ? x.sn : x.n) + '</b><small>' + tileSub(slot.k, x) + '</small>');
            t.title = x.n; t.onclick = () => close(x.n);
            t.onkeydown = e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); close(x.n); } };
            grid.appendChild(t);
          });
        };
        inp.oninput = debounce(draw, 100); draw();
      }
    }).then(v => {
      if (v == null) return;
      if (v === '__clear') delete KIT[slot.k]; else KIT[slot.k] = v;
      if (slot.k === 'gun'){ const a = find('ammo', KIT.ammo), g2 = find('gun', KIT.gun); if (a && g2 && a.caliber !== g2.pr.cal) delete KIT.ammo; }   /* old rounds no longer fit */
      save(); paint();
    });
  }

  /* ---------- report ---------- */
  const mark = v => v === 2 ? ['✔', 'goes through', '#4ade80'] : v === 1 ? ['~', 'slow, many hits', '#facc15'] : ['✖', 'bounces', '#f87171'];
  function report(){
    const g = find('gun', KIT.gun), a = find('ammo', KIT.ammo), ar = find('armor', KIT.armor), h = find('helm', KIT.helm), rg = find('rig', KIT.rig), bp = find('bp', KIT.bp);
    const any = g || a || ar || h || rg || bp;
    if (!any) return '<div class="kempty"><div class="kbig">🎒</div><b>Build your kit on the left.</b><p>Click a slot, pick the item from the pictures, and this side turns into a report: what your ammo goes through, what your armor stops, what it costs, and what to upgrade first.</p></div>';
    let h1 = '';
    const lv = myLevel();
    /* grades */
    const fg = a ? fireGrade(a.penetrationPower) : '–', pg = ar ? armGrade(ar.cl) : '–';
    h1 += '<div class="kgrades">' +
      '<div class="kgrade"><span style="background:' + GCOL[fg] + '">' + fg + '</span><div><b>Firepower</b><small>' + (a ? 'penetration ' + a.penetrationPower + ' · damage ' + a.damage : 'pick your ammo') + '</small></div></div>' +
      '<div class="kgrade"><span style="background:' + GCOL[pg] + '">' + pg + '</span><div><b>Protection</b><small>' + (ar ? 'body armor class ' + (ar.cl || '?') + (h ? ' · helmet class ' + (h.cl || '?') : ' · no helmet picked') : 'pick your armor') + '</small></div></div>' +
      '<div class="kgrade"><span style="background:#7dd3fc">' + ((rg ? rg.cap || 0 : 0) + (bp ? bp.cap || 0 : 0)) + '</span><div><b>Carry space</b><small>rig + backpack slots</small></div></div></div>' +
      '<div class="kfine">Grades are rules of thumb: Firepower follows ammo penetration (S ≥ 50, A ≥ 40, B ≥ 30, C ≥ 20). Protection follows armor class (6 = S, 5 = A, 4 = B, 3 or lower = D).</div>';
    /* fit check */
    if (g && a){
      const ok = a.caliber === g.pr.cal;
      h1 += '<div class="kline ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✔ <b>' + esc(a.n) + '</b> fits the <b>' + esc(g.sn || g.n) + '</b>.' : '✖ <b>These rounds do not fit this gun.</b> The ' + esc(g.sn || g.n) + ' fires ' + esc(calName(g.pr.cal)) + '; ' + esc(a.n) + ' is ' + esc(calName(a.caliber)) + '. Click the Ammo slot to pick rounds that fit.') + '</div>';
    }
    /* what the ammo does */
    if (a){
      h1 += '<h3>🎯 What your ammo goes through</h3><div class="kpen">' + [2, 3, 4, 5, 6].map(c => { const m = mark(vsClass(a.penetrationPower, c)); return '<div style="border-color:' + m[2] + '"><b>Class ' + c + '</b><span style="color:' + m[2] + '">' + m[0] + '</span><small>' + m[1] + '</small></div>'; }).join('') + '</div>';
      const who = [['Scavs', 3], ['AI PMCs and boss guards', 5], ['Heaviest bosses (Killa, Tagilla: class 6)', 6]];
      h1 += '<div class="kwho">' + who.map(([n, c]) => { const m = mark(vsClass(a.penetrationPower, c)); return '<div><span style="color:' + m[2] + '">' + m[0] + '</span> <b>' + n + '</b> — ' + (m[0] === '✔' ? 'chest shots work' : m[0] === '~' ? 'works but slowly — aim for the head or legs' : 'aim for the face or legs, the armor stops these rounds') + '</div>'; }).join('') + '</div>';
      const better = D.ammo.filter(x => x.caliber === a.caliber && x.penetrationPower > a.penetrationPower).map(x => ({x, b: ammoBuy(x)})).filter(o => o.b && o.b.who !== 'flea' && o.b.lvl <= lv).sort((p, q) => q.x.penetrationPower - p.x.penetrationPower).slice(0, 3);
      const top = D.ammo.filter(x => x.caliber === a.caliber).sort((p, q) => q.penetrationPower - p.penetrationPower)[0];
      if (better.length) h1 += '<div class="kup"><b>⬆ Better rounds a trader sells you' + (lv < 99 ? ' at level ' + lv : '') + ':</b>' + better.map(o => '<span class="chip" data-set="ammo" data-n="' + esc(o.x.n) + '">' + img(o.x.ic) + esc(o.x.n) + ' · pen ' + o.x.penetrationPower + ' · <span class="buyat">' + esc(o.b.who) + ' ' + fmt(o.b.p) + '₽</span></span>').join('') + '<small>click one to swap it in</small></div>';
      else if (top && top.n === a.n) h1 += '<div class="kline ok">✔ This is the strongest round for this calibre.</div>';
      else if (top) h1 += '<div class="kline">No stronger round for this calibre is sold by traders' + (lv < 99 ? ' at your level' : '') + '. Best in calibre: <b>' + esc(top.n) + '</b> (pen ' + top.penetrationPower + ') — loot, craft or flea.</div>';
    }
    /* gun */
    if (g){
      const t = tierOf(g), bar = (lbl, v, max, inv) => '<div class="statr"><b>' + lbl + '</b><div class="sbar"><i style="width:' + Math.max(4, Math.min(100, (inv ? (max - v) / max : v / max) * 100)) + '%;background:#9a8866"></i></div><em>' + v + '</em></div>';
      h1 += '<h3>🔫 Your weapon</h3>' + (t ? '<div class="kline"><span class="tb" style="background:' + t.color + '">' + t.tier + '</span> <b>Meta tier ' + t.tier + '</b> — ' + t.why + '</div>' : '<div class="kline">Not on the hand-ranked meta list — that is not a verdict on the gun; the ammo you load matters more.</div>') +
        bar('Ergonomics', g.pr.erg || 0, 100) + bar('Recoil (low = good)', g.pr.rec || 0, 400, true) + bar('Fire rate', g.pr.rof || 0, 1000) +
        '<div class="kfine">Stock stats before attachments. <a href="' + T.href('builds') + '">Open Builds</a> for full part lists.</div>';
    }
    /* armor */
    if (ar || h){
      h1 += '<h3>🛡 What your armor stops</h3>';
      if (ar){
        if (ar.cl > 0 && ar.cl <= 3) h1 += '<div class="kline no">✖ <b>Class ' + ar.cl + ' is obsolete.</b> Almost every round AI PMCs carry goes straight through it. Move to class 4 at minimum; class 5 is the standard.</div>';
        const stop = D.ammo.filter(x => vsClass(x.penetrationPower, ar.cl) === 0).sort((p, q) => q.penetrationPower - p.penetrationPower).slice(0, 4);
        const thru = D.ammo.filter(x => vsClass(x.penetrationPower, ar.cl) === 2).sort((p, q) => p.penetrationPower - q.penetrationPower).slice(0, 4);
        h1 += '<div class="kstop"><div><b style="color:#4ade80">✔ Stops (strongest examples)</b>' + (stop.map(x => '<span>' + esc(x.n) + ' <small>pen ' + x.penetrationPower + '</small></span>').join('') || '<span>nothing reliably</span>') + '</div><div><b style="color:#f87171">✖ Goes through (weakest examples)</b>' + (thru.map(x => '<span>' + esc(x.n) + ' <small>pen ' + x.penetrationPower + '</small></span>').join('') || '<span>almost nothing</span>') + '</div></div>';
        const up = D.armor.filter(x => x.cl === Math.min(6, Math.max(4, (ar.cl || 0) + 1)) && cheapest(x)).sort((p, q) => cheapest(p).p - cheapest(q).p)[0];
        if (up && ar.cl < 6) h1 += '<div class="kup"><b>⬆ Cheapest step up (class ' + up.cl + '):</b><span class="chip" data-set="armor" data-n="' + esc(up.n) + '">' + img(up.ic) + esc(up.sn || up.n) + ' · <span class="buyat">' + esc(cheapest(up).who) + ' ' + fmt(cheapest(up).p) + '₽</span></span><small>the class shown is for the vest as sold; in plate carriers the plates you insert decide the real protection — see the Plate Finder on <a href="' + T.href('gear') + '">Gear</a></small></div>';
      }
      if (h) h1 += '<div class="kline' + (h.cl > 0 && h.cl <= 3 ? ' no' : '') + '">Helmet: <b>' + esc(h.n) + '</b> — class ' + (h.cl || '?') + (h.cl > 0 && h.cl <= 3 ? '. Obsolete against rifle rounds; it only saves you from pistol rounds and ricochets.' : '.') + '</div>';
      else h1 += '<div class="kline">No helmet picked.</div>';
    }
    /* carry */
    if (rg || bp){
      h1 += '<h3>🎒 Carry space</h3>';
      if (rg) h1 += '<div class="kline">Rig <b>' + esc(rg.sn || rg.n) + '</b>: ' + (rg.cap || 0) + ' slots' + (rg.gr && rg.gr.length ? ' (' + gridSum(rg.gr) + ')' : '') + '. ' + (fitsCell(rg.gr, 1, 3) ? '✔ holds 60-round and long magazines (1×3).' : fitsCell(rg.gr, 1, 2) ? 'Holds standard 30-round magazines (1×2); no cell fits a 1×3 magazine.' : '✖ no cell fits a standard 1×2 magazine.') + '</div>';
      if (bp) h1 += '<div class="kline">Backpack <b>' + esc(bp.sn || bp.n) + '</b>: ' + (bp.cap || 0) + ' slots.</div>';
    }
    /* cost */
    const parts = [[g, 'gun'], [ar, 'armor'], [h, 'helm'], [rg, 'rig'], [bp, 'bp']].filter(p => p[0]).map(p => ({n: p[0].sn || p[0].n, c: cheapest(p[0])}));
    if (a){ const b = ammoBuy(a); parts.push({n: '120 × ' + a.n, c: b ? {p: b.p * 120, who: b.who} : null}); }
    const total = parts.reduce((s, p) => s + (p.c ? p.c.p : 0), 0);
    h1 += '<h3>💰 What this kit costs</h3><div class="kcost">' + parts.map(p => '<div><span>' + esc(p.n) + '</span><b>' + (p.c ? fmt(p.c.p) + '₽ <small>' + esc(p.c.who) + '</small>' : '<small>not sold — loot or craft</small>') + '</b></div>').join('') + '<div class="tot"><span>Total (cheapest known source)</span><b>≈ ' + fmt(total) + '₽</b></div></div>';
    return h1;
  }

  /* ---------- page ---------- */
  function paint(){
    const root = document.getElementById('kitroot'); if (!root || !D) return;
    const board = root.querySelector('#kboard'), rep = root.querySelector('#kreport');
    board.innerHTML = '';
    SLOTS.forEach(s => {
      const x = find(s.k, KIT[s.k]);
      const c = el('div', {class: 'kslot' + (s.wide ? ' wide' : '') + (x ? ' full' : ''), tabindex: '0', role: 'button', title: x ? x.n + ' — click to change' : 'Click to choose your ' + s.label.toLowerCase()});
      c.innerHTML = '<div class="kslbl">' + s.ic + ' ' + s.label + '</div>' + (x
        ? '<div class="kimg">' + img(x.im || x.ic) + '</div><b>' + esc(x.n) + '</b><small>' + tileSub(s.k, x) + '</small>'
        : '<div class="kimg empty"><span>' + s.ic + '</span></div><b class="kadd">＋ Choose</b><small>' + s.hint + '</small>');
      c.onclick = () => pick(s);
      c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); pick(s); } };
      board.appendChild(c);
    });
    rep.innerHTML = report();
    rep.querySelectorAll('[data-set]').forEach(ch => { ch.style.cursor = 'pointer'; ch.onclick = () => { KIT[ch.dataset.set] = ch.dataset.n; save(); paint(); }; });
  }
  async function render(root){
    const wrap = T.pageShell(root, '🎒 My Kit', 'Build the loadout you are about to take into raid — click a slot and pick from pictures. The report shows what your ammo goes through, what your armor stops, whether the pieces fit together, the cost, and the first upgrade worth buying. Saved on this device. Uses ' + (S.mode === 'pve' ? 'PvE' : 'PvP') + ' prices' + (S.lvl ? ' and your level (' + esc(S.lvl) + ')' : '; set your level in the header to filter upgrades') + '.');
    const box = el('div', {id: 'kitroot'});
    box.innerHTML = '<div class="kwrap"><div><div id="kboard" class="kboard"></div><div class="kacts"><span class="tool" id="kclear">Clear kit</span></div></div><div id="kreport" class="kreport"><div class="psub">Loading items…</div></div></div>' +
      '<h2>🔎 Look up any item</h2><div class="psub">Not part of a loadout? Type any item — keys, barter loot, meds, attachments — for its price, who sells it, where it spawns.</div><input class="pfind" id="klook" placeholder="e.g. LEDX, Red Rebel, GPU, Dorm room 114 key…"><div class="pgrid" id="klookout"></div>';
    wrap.appendChild(box);
    await load();
    if (T.route.page !== 'kit' || !document.getElementById('kitroot')) return;
    if (!D.gun.length && !D.ammo.length) box.querySelector('#kreport').innerHTML = '<div class="psub">The weapon and gear tables are not in the game-data file right now — they are rebuilt every 6 hours.</div>';
    Object.keys(KIT).forEach(k => { if (!find(k, KIT[k])) delete KIT[k]; });
    paint();
    box.querySelector('#kclear').onclick = async () => { if (await T.ui.confirm('Clear your kit?', 'Empties all six slots.', 'Clear', true)){ KIT = {}; save(); paint(); } };
    const look = box.querySelector('#klook'), out = box.querySelector('#klookout');
    look.oninput = debounce(async () => {
      const q = look.value.trim(); if (q.length < 2){ out.innerHTML = ''; return; }
      const its = await itemSearch(q, 8); if (look.value.trim() !== q) return;
      out.innerHTML = its.length ? '' : '<div class="psub">Nothing in the item list matches that. Check the spelling or try fewer letters.</div>';
      its.forEach(it => {
        const c = el('div', {class: 'icard', tabindex: '0', role: 'button', style: 'cursor:pointer'});
        c.innerHTML = '<div class="ihead">' + (it.iconLink ? '<img src="' + it.iconLink + '" style="width:30px;height:30px;object-fit:contain">' : '') + esc(it.name) + '</div><div class="ibody">' + esc(it.category.name || '') + '<br>' + (it.noFlea ? '<span class="bad">not sellable on flea</span>' : (it.avg24hPrice ? 'flea ≈ ' + fmt(it.avg24hPrice) + '₽' : 'no flea offers')) + ' · ' + esc(bestSeller(it)) + (it.spawnsOn ? '<br>spawns on ' + Object.keys(it.spawnsOn).length + ' map(s)' : '') + '<br><span class="buyat">Click for the full card</span></div>';
        c.onclick = () => T.showItem(it);
        out.appendChild(c);
      });
    }, 220);
  }
  T.registerPage({id: 'kit', label: 'My Kit', icon: '🎒', order: 60, desc: 'visual loadout builder: what your ammo goes through, what your armor stops, cost and upgrades; look up any item',
    keywords: 'my kit loadout builder grade verdict item lookup penetration armor upgrade cost', render(root){ return render(root); }});
  const again = () => { if (T.route.page === 'kit') render(document.getElementById('view')); };
  T.on('data', again); T.on('level', again);
})();
