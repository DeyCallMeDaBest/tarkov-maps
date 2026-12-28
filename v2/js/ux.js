"use strict";
/* ux.js — usability & accessibility layer: help page, first-visit welcome, display settings (text size, high contrast,
   reduced motion), keyboard access for every button-like element, screen-reader labels, compact map bar. */
(function(){
  const UI = Object.assign({zoom: 1, hc: false, calm: false, mini: false}, LS.get('tkm_ui', {}) || {});
  const saveUI = () => LS.set('tkm_ui', UI);
  function applyUI(){
    const r = document.documentElement;
    r.style.setProperty('--uiz', String(UI.zoom || 1));
    document.body.classList.toggle('hc', !!UI.hc);
    document.body.classList.toggle('calm', !!UI.calm);
    const mb = document.getElementById('mapbar'); if (mb) mb.classList.toggle('mini', !!UI.mini);
    const b = document.getElementById('barmini'); if (b){ b.textContent = UI.mini ? '▼ Show layers & tools' : '▲ Hide'; b.setAttribute('aria-expanded', UI.mini ? 'false' : 'true'); }
    if (S.leaf) setTimeout(() => { try{ S.leaf.invalidateSize(); }catch(e){} }, 60);
  }

  /* ---------- keyboard + screen-reader access: everything clickable is reachable with Tab and works with Enter/Space ---------- */
  const BTN_SEL = '.tg,.tool,.fl,.mp,.item,.msrow,.msbtn,.sec>h2,.nwx,.modal-x,#modesw span,.subtabs .tool,.chip[data-c],.dosbtn,#detail u,#focusbar u,.nw u';
  let pend = false;
  function tagButtons(){
    pend = false;
    document.querySelectorAll(BTN_SEL).forEach(e => {
      if (e.hasAttribute('tabindex')) return;
      e.setAttribute('tabindex', '0');
      if (!e.hasAttribute('role')) e.setAttribute('role', 'button');
    });
  }
  const mo = new MutationObserver(() => { if (!pend){ pend = true; (window.requestAnimationFrame || setTimeout)(tagButtons); } });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target;
    if (!t || !t.matches || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName)) return;
    if (t.getAttribute('role') === 'button' && t.matches(BTN_SEL)){ e.preventDefault(); t.click(); }
  });
  function ariaShell(){
    const set = (id, a) => { const e = document.getElementById(id); if (e) Object.keys(a).forEach(k => e.setAttribute(k, a[k])); };
    set('gsearch', {'aria-label': 'Search everything: missions, items, keys, extracts, places', role: 'combobox', 'aria-controls': 'sres'});
    set('sres', {role: 'listbox', 'aria-label': 'Search results'});
    set('hdr-lvl', {'aria-label': 'My PMC level'});
    set('modesw', {role: 'group', 'aria-label': 'Game mode: PvE or PvP'});
    set('notes', {role: 'status', 'aria-live': 'polite'});
    set('detail', {role: 'dialog', 'aria-label': 'Details'});
    set('nav', {'aria-label': 'Main sections'});
    set('view', {'aria-label': 'Page content'});
    set('dclose', {'aria-label': 'Close details'});
  }

  /* ---------- map bar: a Hide/Show switch so the map can use the whole screen; tapping the map closes the phone side panel ---------- */
  T.on('map-ready', () => {
    const first = document.querySelector('#mapbar .barrow');
    if (first && !document.getElementById('barmini')){
      const b = el('div', {class: 'tool', id: 'barmini', title: 'Hide or show the Layers and Tools rows to give the map more room. Your choice is remembered.'});
      b.onclick = () => { UI.mini = !UI.mini; saveUI(); applyUI(); };
      first.appendChild(b);
    }
    const side = document.getElementById('side'), mapEl = document.getElementById('map');
    if (side && mapEl && !mapEl._uxClose){ mapEl._uxClose = true; mapEl.addEventListener('pointerdown', () => side.classList.remove('open')); }
    const sb = document.getElementById('sidebtn'); if (sb) sb.title = 'Open the lists for this map: extracts, missions, keys, bosses, intel';
    applyUI();
  });

  /* ---------- display settings ---------- */
  function settingsHTML(){
    const z = UI.zoom || 1;
    return '<div class="uxset">' +
      '<div><b>Text size</b><div class="subtabs" data-s="zoom">' + [[1, 'Normal'], [1.15, 'Large'], [1.3, 'Extra large']].map(([v, l]) => '<span class="tool' + (Math.abs(z - v) < .01 ? ' on' : '') + '" data-v="' + v + '">' + l + '</span>').join('') + '</div></div>' +
      '<div><b>Contrast</b><div class="subtabs" data-s="hc"><span class="tool' + (!UI.hc ? ' on' : '') + '" data-v="0">Standard</span><span class="tool' + (UI.hc ? ' on' : '') + '" data-v="1">High contrast</span></div></div>' +
      '<div><b>Motion</b><div class="subtabs" data-s="calm"><span class="tool' + (!UI.calm ? ' on' : '') + '" data-v="0">Animations on</span><span class="tool' + (UI.calm ? ' on' : '') + '" data-v="1">Reduce motion</span></div></div>' +
      '</div>';
  }
  function wireSettings(root, redraw){
    root.querySelectorAll('.uxset [data-s]').forEach(g => g.onclick = e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const k = g.dataset.s, v = parseFloat(b.dataset.v);
      if (k === 'zoom') UI.zoom = v; else UI[k] = !!v;
      saveUI(); applyUI(); redraw();
    });
  }

  /* ---------- help content ---------- */
  const QUICK = [
    ['🗺', 'Pick your map', 'The row of map names at the top of the Map page. The app remembers the last one.'],
    ['🔎', 'Search anything', 'The box at the top works on every page: missions, items, keys, extracts, bosses, places. Spelling mistakes are fine. Shortcut: press <b>/</b>.'],
    ['★', 'Find your mission', 'Search its name, or open <b>Missions</b>. Clicking a mission jumps to the map and highlights only what you need for it.'],
    ['🚪', 'Know your way out', 'Click any lettered extract to read exactly how to use it. On the map, click the spawn dot where you started to get a drawn route.'],
    ['⚙', 'Tell it about you', 'Choose <b>PvE</b> or <b>PvP</b> and type your level (top right). Boss chances, prices and what is unlocked for you then match your game.']
  ];
  const TOOLS = [
    ['📏 Measure', 'Click two points to get the distance and how long it takes to sprint. Right-clicking two points does the same without switching the tool on.'],
    ['📍 Add pin', 'Click the map to leave yourself a note. Pins are saved in this browser and shared with your squad if you use one.'],
    ['🛣 Route', 'Click several points to draw a path, then click Route again to name and save it.'],
    ['🧪 Labs guide', 'Step-by-step: how to get into The Lab and what the keycards do.'],
    ['👥 Squad', 'Share pins and routes with friends. One person creates a squad code, the others paste it. No accounts.'],
    ['📡 Track me', 'Shows your position on the map from the screenshots the game saves. Computer with Chrome or Edge only. It only reads file names in the folder you pick.'],
    ['📜 Auto-map', 'Switches to the right map when your raid loads, by watching the game\'s log folder. Computer with Chrome or Edge only.'],
    ['⇄ Share pins', 'Copy your pins as a code to send to someone, or paste theirs.']
  ];
  function helpBody(){
    const cats = (typeof CATS !== 'undefined') ? CATS : {};
    return '<h2>Quick start</h2><div class="uxgrid">' + QUICK.map(q => '<div class="pcard"><h3><span class="uxic">' + q[0] + '</span>' + q[1] + '</h3><p>' + q[2] + '</p></div>').join('') + '</div>' +
      '<h2>Display settings</h2><div class="psub">Make the app easier to read. Saved on this device.</div>' + settingsHTML() +
      '<h2>What the map layers show</h2><div class="psub">The coloured buttons in the <b>Layers</b> row switch each kind of marker on or off. Colour is never the only clue: extracts carry a letter, and every marker opens a written description when clicked.</div><div class="uxlist">' +
        Object.keys(cats).map(k => '<div><span class="dot" style="background:' + cats[k].color + '"></span><b>' + esc(cats[k].label) + '</b><span>' + esc(cats[k].tip || '') + '</span></div>').join('') + '</div>' +
      '<h2>Map tools</h2><div class="uxlist">' + TOOLS.map(t => '<div><b>' + t[0] + '</b><span>' + t[1] + '</span></div>').join('') + '</div>' +
      '<h2>The other pages</h2><div class="uxlist">' + Object.values(T.pages).filter(p => p.id !== 'map' && p.id !== 'help').sort((a, b) => (a.order || 50) - (b.order || 50)).map(p => '<div><b>' + (p.icon || '') + ' ' + esc(p.label) + '</b><span>' + esc(p.desc || '') + ' <a href="' + T.href(p.id) + '">Open</a></span></div>').join('') + '</div>' +
      '<h2>Using it on a phone or tablet</h2><div class="psub">Everything works by touch. On the Map page tap <b>☰ Panels</b> for the lists, and swipe the button rows sideways to reach more buttons. Use <b>▲ Hide</b> to give the map the whole screen. To keep it like an app, use your browser\'s “Add to Home Screen”.</div>' +
      '<h2>Keyboard</h2><div class="psub"><b>/</b> or <b>Ctrl+K</b> search · <b>Tab</b> moves between buttons · <b>Enter</b> or <b>Space</b> presses the focused button · <b>Esc</b> closes a panel · arrow keys move through search results.</div>' +
      '<h2>Where the information comes from</h2><div class="psub">Game data (missions, items, prices, extracts, boss chances) is rebuilt every 6 hours from the tarkov.dev community database; the chip at the top right shows how old it is. Hand-written guides are marked with the patch they were last checked against. Your pins, routes, level and progress are stored only in this browser. The app never touches the game: it is a website. Fan-made, not affiliated with Battlestate Games.</div>';
  }
  function renderHelp(root){
    const wrap = T.pageShell(root, '❓ Help', 'How to use the app, what every button means, and settings that make it easier to read.');
    const body = el('div', {}, helpBody()); wrap.appendChild(body);
    wireSettings(body, () => { if (T.route.page === 'help') renderHelp(document.getElementById('view')); });
  }
  T.registerPage({id: 'help', label: 'Help', icon: '❓', order: 90, desc: 'how to use the app, what the buttons mean, text size and contrast settings', keywords: 'help guide tutorial how to legend settings text size font contrast accessibility keyboard phone', render: renderHelp});

  function welcome(){
    if (LS.raw('tkm_seen')) return;
    LS.set('tkm_seen', '1');
    T.ui.modal({title: 'Welcome to Tarkov Tactical Maps', wide: true,
      html: '<p>A free, fan-made companion for Escape from Tarkov. Five things worth knowing:</p><div class="uxwel">' + QUICK.map(q => '<div><span class="uxic">' + q[0] + '</span><span><b>' + q[1] + '.</b> ' + q[2] + '</span></div>').join('') + '</div><p>You can reopen this any time under <b>❓ Help</b>, where you can also make the text larger or switch on high contrast.</p>',
      buttons: [{label: 'Open Help', value: 'help'}, {label: 'Start using the map', kind: 'primary', value: 'go'}]}).then(v => { if (v === 'help') T.go(T.href('help')); });
  }

  const start = () => { ariaShell(); applyUI(); tagButtons(); mo.observe(document.body, {childList: true, subtree: true}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  let welcomed = false;
  T.on('data', () => { if (!welcomed){ welcomed = true; setTimeout(welcome, 600); } });
  T.ux = {UI, applyUI, welcome};
})();
