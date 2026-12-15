/* =====================================================================
   Lake Explorer extras (app.html)
   - live numbers (water bodies, lake reports, km² of water)
   - the Overview section: latest stories, next initiatives, a mini map
   - links that open the forms straight away:
       app.html#share-story   app.html#submit-initiative
   ===================================================================== */
(function () {
  'use strict';
  const store = window.LakeSentryStore;
  const lakes = window.LAKE_SENTRY_LAKES || [];
  const WATER = window.LAKE_SENTRY_WATER;
  const $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function setStat(key, value) { document.querySelectorAll('[data-stat="' + key + '"]').forEach(function (n) { n.textContent = String(value); }); }

  /* ---------- Numbers ---------- */
  setStat('lakes', lakes.length);
  if (WATER) setStat('water', WATER.items.length);

  /* ---------- Overview: latest stories ---------- */
  function goTo(panel) { if (window.LakeSentryTabs) window.LakeSentryTabs.show(panel); }
  function renderStories() {
    const box = $('ov-stories'); if (!box || !store) return;
    const posts = store.read('posts').filter(function (p) { return p.status === 'approved'; })
      .sort(function (a, b) { return b.postedAt - a.postedAt; }).slice(0, 3);
    box.textContent = '';
    posts.forEach(function (p) {
      const li = el('li');
      const a = el('a', 'ov-row'); a.href = '#stories';
      const thumb = el('span', 'ov-thumb');
      if (p.photos && p.photos.length) { const i = el('img', 'h-full w-full object-cover'); i.src = p.photos[0].src; i.alt = ''; thumb.appendChild(i); }
      const t = el('span', 'min-w-0');
      t.append(el('span', 'block truncate font-semibold text-txt-1', p.title), el('span', 'block truncate text-xs text-txt-3', '📍 ' + store.lakeName(p.lake) + ' · ' + p.author));
      a.append(thumb, t); li.appendChild(a); box.appendChild(li);
    });
    if (!posts.length) {
      const li = el('li', 'text-sm text-txt-3', 'No stories yet. ');
      const b = el('button', 'font-semibold text-aqua underline', 'Share the first one'); b.type = 'button'; b.dataset.openWizard = 'story-dialog';
      li.appendChild(b); box.appendChild(li);
    }
  }

  /* ---------- Overview: next initiatives ---------- */
  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function renderInits() {
    const box = $('ov-inits'); if (!box || !store) return;
    const d = new Date(), today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const all = store.read('initiatives').filter(function (i) { return i.status === 'approved' && (!i.date || i.date >= today); })
      .sort(function (a, b) { return (a.date || '9999') < (b.date || '9999') ? -1 : 1; }).slice(0, 3);
    box.textContent = '';
    all.forEach(function (it) {
      const li = el('li');
      const a = el('a', 'ov-row'); a.href = '#initiatives';
      const badge = el('span', 'init-badge');
      if (it.date) { const dt = new Date(it.date + 'T00:00:00'); badge.append(el('span', 'init-badge-day', String(dt.getDate())), el('span', 'init-badge-mon', MONTHS[dt.getMonth()])); }
      else badge.append(el('span', 'init-badge-day', '↻'), el('span', 'init-badge-mon', 'ONGOING'));
      const t = el('span', 'min-w-0');
      t.append(el('span', 'block truncate font-semibold text-txt-1', it.name), el('span', 'block truncate text-xs text-txt-3', '📍 ' + store.lakeName(it.lake) + (it.organization ? ' · ' + it.organization : '')));
      a.append(badge, t); li.appendChild(a); box.appendChild(li);
    });
    if (!all.length) {
      const li = el('li', 'text-sm text-txt-3', 'Nothing coming up yet. ');
      const b = el('button', 'font-semibold text-aqua underline', 'Submit an initiative'); b.type = 'button'; b.dataset.openWizard = 'init-dialog';
      li.appendChild(b); box.appendChild(li);
    }
  }
  renderStories(); renderInits();
  document.addEventListener('lakesentry:posts-changed', renderStories);
  document.addEventListener('lakesentry:initiatives-changed', renderInits);

  /* ---------- Overview: mini map drawn from the water-body outlines ---------- */
  function drawMini() {
    const c = $('ov-map'); if (!c || !WATER) return;
    const ctx = c.getContext('2d'), W = c.width, H = c.height;
    const kx = Math.cos(17.4 * Math.PI / 180), spanX = (WATER.east - WATER.west) * kx, spanY = WATER.north - WATER.south;
    const s = Math.min(W / spanX, H / spanY) * 0.95, ox = (W - spanX * s) / 2, oy = (H - spanY * s) / 2;
    const css = getComputedStyle(document.documentElement);
    const aqua = 'rgb(' + css.getPropertyValue('--aqua').trim().split(/\s+/).join(',') + ')';
    let area = 0;
    ctx.clearRect(0, 0, W, H);
    WATER.items.forEach(function (it) {
      const f = it[2]; let x = 0, y = 0;
      ctx.beginPath();
      for (let i = 0; i < f.length; i += 2) {
        x += f[i]; y += f[i + 1];
        const px = ox + (x / WATER.scale) * kx * s, py = oy + (spanY - y / WATER.scale) * s;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = it[0] === 'R' || it[0] === 'C' ? 'rgba(46,120,210,.9)' : aqua;
      ctx.fill();
      if (it[0] === 'T' || it[0] === 'L') area += it[1];
    });
    setStat('area', (area / 1e6).toFixed(1));
  }
  drawMini();
  document.addEventListener('lakesentry:theme-changed', drawMini);

  /* ---------- Links that open a form directly ---------- */
  const ALIASES = { 'share-story': 'story-dialog', 'submit-initiative': 'init-dialog' };
  function fromHash() {
    const k = location.hash.slice(1);
    if (ALIASES[k] && window.LakeSentryWizard) {
      const d = $(ALIASES[k]);
      if (window.LakeSentryTabs) window.LakeSentryTabs.show(d.dataset.panel);
      window.LakeSentryWizard.open(d);
    }
  }
  setTimeout(fromHash, 0); // after tabs.js has set up the sections
  window.addEventListener('hashchange', fromHash);
})();
