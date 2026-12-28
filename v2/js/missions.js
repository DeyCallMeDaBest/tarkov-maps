"use strict";
/* missions.js — Missions browser: every task in the game in one place, filterable, with unlock status for YOUR progress.
   Completion marks are the same ones the map uses (S.qdone, saved as tkm_qdone). */
(function(){
  const ST = {q: '', trader: '', map: '', avail: false, hideDone: true, kappa: false, lk: false};
  const taskMaps = t => {
    const s = new Set();
    (t.objectives || []).forEach(o => {
      (o.zones || []).forEach(z => { if (z.map && z.map.normalizedName) s.add(z.map.normalizedName); });
      (o.possibleLocations || []).forEach(p => { if (p.map && p.map.normalizedName) s.add(p.map.normalizedName); });
      (o.maps || []).forEach(m => { if (m.normalizedName) s.add(m.normalizedName); });
    });
    if (t.map) s.add(t.map);
    const ids = new Set(); s.forEach(n => { const m = mapOfNorm(n); if (m) ids.add(m.id); });
    return [...ids];
  };
  const hasPins = t => (t.objectives || []).some(o => (o.zones || []).length || (o.possibleLocations || []).some(p => (p.positions || []).length));
  /* why a task is (not) available to this player right now */
  function status(t){
    if (S.qdone.has(t.name)) return {k: 'done', txt: 'completed'};
    const why = [];
    const lv = parseInt(S.lvl) || 0;
    if (lv && (t.minPlayerLevel || 0) > lv) why.push('level ' + t.minPlayerLevel);
    if (lv && t.ll && TRADER_LVL[t.trader.name] && TRADER_LVL[t.trader.name][t.ll - 1] > lv) why.push(t.trader.name + ' LL' + t.ll + ' (≈L' + TRADER_LVL[t.trader.name][t.ll - 1] + ')');
    const need = (t.req || []).filter(n => !S.qdone.has(n));
    if (need.length) why.push('finish ' + need.slice(0, 2).join(', ') + (need.length > 2 ? ' +' + (need.length - 2) : ''));
    return why.length ? {k: 'lock', txt: 'needs ' + why.join(' · ')} : {k: 'open', txt: lv ? 'available to you' : ''};
  }
  function open(t){
    const ids = taskMaps(t);
    if (hasPins(t) && ids.length && typeof focusOnMap === 'function') focusOnMap(ids[0], missionOf(t.name));
    else if (typeof showTaskInfo === 'function') showTaskInfo(t);
  }
  function render(root){
    const wrap = T.pageShell(root, '★ Missions', 'Every task in the game (current ' + (S.mode === 'pve' ? 'PvE' : 'PvP') + ' data). Tick what you have finished — the list then shows what is actually open to you, and the map hides finished objectives. Click a mission to jump to its objectives on the map; ℹ shows requirements, rewards and keys.');
    const tasks = S.tasks || [];
    if (!tasks.length){ wrap.appendChild(el('div', {class: 'psub'}, 'The task list is not in the game-data file right now — it is rebuilt every 6 hours.')); return; }
    const traders = [...new Set(tasks.map(t => t.trader && t.trader.name).filter(Boolean))];
    const bar = el('div', {class: 'msbar'});
    bar.innerHTML = '<input class="pfind" id="msq" placeholder="Filter missions — name, trader, objective text… (typo-tolerant)" value="' + esc(ST.q) + '">' +
      '<div class="subtabs" id="mstr"><span class="tool' + (ST.trader ? '' : ' on') + '" data-t="">All traders</span>' + traders.map(n => '<span class="tool' + (ST.trader === n ? ' on' : '') + '" data-t="' + esc(n) + '">' + esc(n) + '</span>').join('') + '</div>' +
      '<div class="subtabs" id="msmap"><span class="tool' + (ST.map ? '' : ' on') + '" data-m="">Any map</span>' + MAPS.map(m => '<span class="tool' + (ST.map === m.id ? ' on' : '') + '" data-m="' + m.id + '">' + esc(m.label) + '</span>').join('') + '</div>' +
      '<div class="subtabs" id="msflag">' +
        '<span class="tool' + (ST.avail ? ' on' : '') + '" data-f="avail" title="Only tasks whose level, trader loyalty and prerequisite tasks you already meet (set your level in the header and tick finished tasks)">Open to me now</span>' +
        '<span class="tool' + (ST.hideDone ? ' on' : '') + '" data-f="hideDone">Hide completed</span>' +
        '<span class="tool' + (ST.kappa ? ' on' : '') + '" data-f="kappa">★ Kappa tasks</span>' +
        '<span class="tool' + (ST.lk ? ' on' : '') + '" data-f="lk">⚡ Lightkeeper tasks</span>' +
        '<span class="mscount" id="mscount"></span></div>';
    wrap.appendChild(bar);
    const list = el('div', {id: 'mslist'}); wrap.appendChild(list);
    const draw = () => {
      const q = ST.q.trim();
      let rows = tasks.filter(t => {
        if (ST.trader && (!t.trader || t.trader.name !== ST.trader)) return false;
        if (ST.kappa && !t.kappa) return false;
        if (ST.lk && !t.lk) return false;
        if (ST.hideDone && S.qdone.has(t.name)) return false;
        if (ST.map && !taskMaps(t).includes(ST.map)) return false;
        if (ST.avail && status(t).k !== 'open') return false;
        if (q.length >= 2 && !fz(t.name + ' ' + (t.trader ? t.trader.name : '') + ' ' + (t.objectives || []).map(o => o.description).join(' '), q)) return false;
        return true;
      });
      rows.sort((a, b) => (a.minPlayerLevel || 0) - (b.minPlayerLevel || 0) || a.name.localeCompare(b.name));
      document.getElementById('mscount').textContent = rows.length + ' of ' + tasks.length + ' · ' + S.qdone.size + ' completed';
      list.innerHTML = '';
      if (!rows.length){ list.appendChild(el('div', {class: 'psub', style: 'margin-top:14px'}, 'No missions match these filters.' + (ST.avail && !S.lvl ? ' Tip: set your level in the header first.' : ''))); return; }
      const frag = document.createDocumentFragment();
      rows.slice(0, 400).forEach(t => {
        const st = status(t), ids = taskMaps(t);
        const r = el('div', {class: 'msrow ' + st.k});
        r.innerHTML = '<span class="mslv" title="minimum player level">' + (t.minPlayerLevel || 1) + '</span>' +
          '<span class="msmain"><b>' + esc(t.name) + '</b>' + (t.kappa ? ' <i class="mk-k" title="needed for Kappa">★</i>' : '') + (t.lk ? ' <i class="mk-l" title="needed for Lightkeeper">⚡</i>' : '') +
          '<small>' + esc(t.trader ? t.trader.name : '') + (ids.length ? ' · ' + ids.map(id => esc((MAPS.find(m => m.id === id) || {}).label || id)).join(', ') : ' · any map / hand-in') + (st.txt ? ' · <em class="st-' + st.k + '">' + esc(st.txt) + '</em>' : '') + '</small></span>' +
          '<span class="msbtn" data-a="info" title="Requirements, objectives, rewards">ℹ</span>' +
          (hasPins(t) && ids.length ? '<span class="msbtn" data-a="map" title="Show objectives on the map">📍</span>' : '') +
          '<span class="msbtn chk" data-a="done" title="' + (st.k === 'done' ? 'Mark as not completed' : 'Mark completed') + '">' + (st.k === 'done' ? '↩' : '✓') + '</span>';
        r.onclick = e => {
          const a = e.target.closest('[data-a]'); const act = a ? a.dataset.a : 'open';
          if (act === 'done'){ S.qdone.has(t.name) ? S.qdone.delete(t.name) : S.qdone.add(t.name); saveQdone(); draw(); }
          else if (act === 'info'){ if (typeof showTaskInfo === 'function') showTaskInfo(t); }
          else open(t);
        };
        frag.appendChild(r);
      });
      list.appendChild(frag);
      if (rows.length > 400) list.appendChild(el('div', {class: 'psub'}, 'Showing the first 400 — narrow the filters to see the rest.'));
    };
    const inp = bar.querySelector('#msq'); inp.oninput = debounce(() => { ST.q = inp.value; draw(); }, 120);
    bar.querySelector('#mstr').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; ST.trader = b.dataset.t; bar.querySelectorAll('#mstr .tool').forEach(x => x.classList.toggle('on', x === b)); draw(); };
    bar.querySelector('#msmap').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; ST.map = b.dataset.m; bar.querySelectorAll('#msmap .tool').forEach(x => x.classList.toggle('on', x === b)); draw(); };
    bar.querySelector('#msflag').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; ST[b.dataset.f] = !ST[b.dataset.f]; b.classList.toggle('on', ST[b.dataset.f]); draw(); };
    draw();
  }
  T.registerPage({id: 'missions', label: 'Missions', icon: '★', order: 10, desc: 'all tasks, what is open to you, progress', keywords: 'tasks quests missions kappa lightkeeper progress tracker',
    render(root){ render(root); }});
  const again = () => { if (T.route.page === 'missions') render(document.getElementById('view')); };
  T.on('data', again); T.on('level', again);
})();
