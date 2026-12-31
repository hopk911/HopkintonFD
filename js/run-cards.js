/* Run cards: builds the main page (run-cards.html) and each town page (run-card.html?town=...) from js/run-cards-data.js */
(function () {
  const TOWNS = window.RUN_CARDS || [];
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const file = (town, name) => 'run-cards/' + encodeURIComponent(town.dir) + '/' + name;

  /* ===== Main page ===== */
  const home = document.getElementById('rc-home');
  if (home) {
    const own = document.getElementById('rc-own');
    const towns = document.getElementById('rc-towns');
    const cards = TOWNS.map(t => {
      const a = el('a', 'town-card');
      a.href = 'run-card.html?town=' + t.slug;
      const media = el('div', 'town-card__media');
      const img = el('img');
      img.loading = 'lazy';
      img.alt = '';
      img.src = file(t, 'station.jpg');
      media.append(img);
      a.append(media, el('div', 'town-card__label', t.name));
      (t.slug.startsWith('hopkinton') ? own : towns).append(a);
      return a;
    });
    // "Westboro" and "Westborough" both find Westborough
    const squash = s => s.toLowerCase().replace(/borough/g, 'boro').replace(/[^a-z0-9]/g, '');
    const box = document.getElementById('rc-search');
    const filter = () => {
      const want = squash(box.value);
      cards.forEach((c, i) => { c.hidden = !squash(TOWNS[i].name).includes(want); });
      document.querySelectorAll('.rc-section').forEach(s => { s.hidden = !s.querySelector('.town-card:not([hidden])'); });
      document.getElementById('rc-none').hidden = cards.some(c => !c.hidden);
    };
    box.addEventListener('input', filter);
    box.addEventListener('keydown', e => {
      const left = cards.filter(c => !c.hidden);
      if (e.key === 'Enter' && box.value && left.length === 1) location.href = left[0].href;
    });
    window.addEventListener('pageshow', filter);
    return;
  }

  /* ===== Town page ===== */
  const page = document.getElementById('rc-town');
  if (!page) return;
  const back = document.querySelector('.back-btn');
  if (back) back.href = 'run-cards.html';
  const town = TOWNS.find(t => t.slug === new URLSearchParams(location.search).get('town'));
  if (!town) {
    const p = el('p', 'rc-none', 'That town was not found. ');
    const a = el('a', '', 'See all run cards');
    a.href = 'run-cards.html';
    p.append(a);
    page.append(p);
    return;
  }
  document.title = town.name + ' Run Cards — Hopkinton Fire Department';
  page.append(el('h1', 'section-title', town.name + ' Run Cards'));

  const isMap = c => /map$/i.test(c.t);
  const TAGS = { scene: 'To the scene', cover: 'Station cover' };

  function crop(card, label) {
    const [sw, sh] = card.s;
    const [x, y, w, h] = card.c;
    const box = el('span', 'rc-crop');
    box.style.aspectRatio = w + ' / ' + h;
    const img = el('img');
    img.alt = label;
    img.width = sw;
    img.height = sh;
    img.loading = 'lazy';
    img.src = file(town, town.pre + card.n + '.jpg');
    img.style.width = (sw / w * 100) + '%';
    img.style.left = (-x / w * 100) + '%';
    img.style.top = (-y / h * 100) + '%';
    box.append(img);
    return box;
  }

  // When does Hopkinton go?
  if (!town.slug.startsWith('hopkinton')) {
    const panel = el('section', 'rc-panel');
    panel.append(el('h2', '', 'When does Hopkinton go?'));
    town.cards.filter(c => !isMap(c)).forEach(c => {
      const g = el('div', 'rc-group');
      const h = el('h3');
      const a = el('a', '', c.t);
      a.href = '#card-' + c.n;
      h.append(a);
      g.append(h);
      if (c.h.length) {
        const ul = el('ul', 'rc-go');
        c.h.filter(r => r[2] !== 'call').forEach(([when, unit, where, note]) => {
          const li = el('li');
          li.append(el('span', 'when', when), el('span', 'unit', unit), el('span', 'rc-tag ' + where, TAGS[where]), el('span', 'note', note));
          ul.append(li);
        });
        const calls = c.h.filter(r => r[2] === 'call').map(([when, unit, , note]) => {
          const more = [when === 'Special call' ? '' : when, note].filter(Boolean).join(', ');
          return unit + (more ? ' (' + more + ')' : '');
        });
        if (calls.length) {
          const li = el('li', 'rc-calls');
          li.append(el('b', '', 'If called: '), calls.join('; '));
          ul.append(li);
        }
        g.append(ul);
      } else g.append(el('div', 'note', 'Hopkinton is not named on this card.'));
      panel.append(g);
    });
    panel.append(el('p', 'rc-foot', 'Copied from the cards below. If they ever differ, go by the card.'));
    page.append(panel);
  }

  if (town.cards.length > 1) {
    const nav = el('nav', 'rc-jump');
    nav.setAttribute('aria-label', 'Jump to a card');
    town.cards.forEach(c => {
      const a = el('a', '', c.t);
      a.href = '#card-' + c.n;
      nav.append(a);
    });
    page.append(nav);
  }

  town.cards.forEach(c => {
    const s = el('section', 'rc-card');
    s.id = 'card-' + c.n;
    const head = el('header');
    head.append(el('h2', '', c.t), el('span', 'rc-date', c.d ? 'Card dated ' + c.d : isMap(c) ? '' : 'No date on this card'));
    const open = el('button', 'rc-open');
    open.type = 'button';
    open.setAttribute('aria-label', 'Open ' + c.t + ' full screen');
    open.append(crop(c, town.name + ' run card, ' + c.t), el('span', 'rc-hint', 'Tap to enlarge'));
    open.addEventListener('click', () => show(c));
    s.append(head, open);
    page.append(s);
  });

  /* ===== Full screen, with zoom ===== */
  const view = el('dialog', 'rc-view');
  const bar = el('div', 'rc-bar');
  const name = el('b');
  const stage = el('div', 'rc-stage');
  const button = (text, label, fn, cls) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.addEventListener('click', fn);
    return b;
  };
  const middle = () => {
    const r = stage.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  bar.append(name, button('−', 'Zoom out', () => zoom(scale / 1.5, ...middle())), button('+', 'Zoom in', () => zoom(scale * 1.5, ...middle())),
    button('Close', 'Close', () => view.close(), 'rc-close'));
  view.append(bar, stage);
  document.body.append(view);

  let sheet, card, scale = 1;
  const fit = () => Math.min(stage.clientWidth, stage.clientHeight * card.c[2] / card.c[3]);
  // Change the size and keep the spot at (x, y) on the screen where it is
  function zoom(to, x, y) {
    const before = sheet.getBoundingClientRect();
    const px = (x - before.left) / before.width;
    const py = (y - before.top) / before.height;
    scale = Math.max(1, Math.min(8, to));
    sheet.style.width = fit() * scale + 'px';
    const after = sheet.getBoundingClientRect();
    stage.scrollLeft += after.left + px * after.width - x;
    stage.scrollTop += after.top + py * after.height - y;
  }
  function show(c) {
    card = c;
    scale = 1;
    name.textContent = town.name + ': ' + c.t;
    sheet = crop(c, town.name + ' run card, ' + c.t);
    sheet.firstChild.draggable = false;
    stage.replaceChildren(sheet);
    view.showModal();
    document.body.style.overflow = 'hidden';
    sheet.style.width = fit() + 'px';
  }
  view.addEventListener('close', () => { document.body.style.overflow = ''; stage.replaceChildren(); });
  window.addEventListener('resize', () => { if (view.open) sheet.style.width = fit() * scale + 'px'; });

  // Two fingers to zoom
  let pinch = null;
  const spread = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  stage.addEventListener('touchstart', e => { if (e.touches.length === 2) pinch = { d: spread(e.touches), s: scale }; }, { passive: true });
  stage.addEventListener('touchmove', e => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    zoom(pinch.s * spread(e.touches) / pinch.d, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
  }, { passive: false });
  stage.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = null; });
  ['gesturestart', 'gesturechange'].forEach(n => view.addEventListener(n, e => e.preventDefault()));

  // Double tap or double click to zoom in, and again to go back
  const toggle = (x, y) => zoom(scale > 1.05 ? 1 : 3, x, y);
  let last = null;
  stage.addEventListener('touchend', e => {
    if (e.touches.length || e.changedTouches.length !== 1) return;
    const t = e.changedTouches[0];
    const now = { at: Date.now(), x: t.clientX, y: t.clientY };
    if (last && now.at - last.at < 300 && Math.hypot(now.x - last.x, now.y - last.y) < 30) {
      e.preventDefault();
      toggle(now.x, now.y);
      last = null;
    } else last = now;
  });
  stage.addEventListener('dblclick', e => toggle(e.clientX, e.clientY));

  // Drag with a mouse, zoom with the wheel
  let drag = null;
  stage.addEventListener('mousedown', e => { drag = [e.clientX, e.clientY, stage.scrollLeft, stage.scrollTop]; });
  window.addEventListener('mousemove', e => {
    if (!drag) return;
    stage.scrollLeft = drag[2] - (e.clientX - drag[0]);
    stage.scrollTop = drag[3] - (e.clientY - drag[1]);
  });
  window.addEventListener('mouseup', () => { drag = null; });
  stage.addEventListener('wheel', e => { e.preventDefault(); zoom(scale * Math.exp(-e.deltaY / 400), e.clientX, e.clientY); }, { passive: false });

  // The cards are built after the page loads, so go to the one named in the address
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) target.scrollIntoView();
})();
