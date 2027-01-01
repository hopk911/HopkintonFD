/* Run cards: builds the main page (run-cards.html) and each town page (run-card.html?town=...).
   Towns: js/run-cards-data.js. Cards: run-cards/data/TOWN.json. Tables: js/run-card-grid.js. */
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
      img.addEventListener('error', () => { img.src = 'images/engine1/noimage.jpg'; }, { once: true });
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
  const G = window.RunCardGrid;
  const mark = !town.slug.startsWith('hopkinton');

  // The part of the original picture inside its white border
  function crop(pic, label) {
    const [sw, sh] = pic.s;
    const [x, y, w, h] = pic.c;
    const box = el('span', 'rc-crop');
    box.style.aspectRatio = w + ' / ' + h;
    const img = el('img');
    img.alt = label;
    img.width = sw;
    img.height = sh;
    img.loading = 'lazy';
    img.src = file(town, town.pre + pic.n + '.jpg');
    img.style.width = (sw / w * 100) + '%';
    img.style.left = (-x / w * 100) + '%';
    img.style.top = (-y / h * 100) + '%';
    box.append(img);
    return box;
  }

  // Note for cards that print an older District 14 contact
  function d14(card) {
    const p = el('p', 'rc-d14');
    const a = el('a', '', window.D14_CONTROL.phone);
    a.href = 'tel:' + window.D14_CONTROL.phone;
    p.append(el('b', '', 'District 14 Control is now ' + window.D14_CONTROL.name + ', '), a, '. This card still lists ' + card.o + ' for District 14.');
    return p;
  }
  const OLD = 'This is the original picture. Changes made since then are only on the text card. Hopkinton Engine 3 is now Tanker 3.';

  let cards = [];
  // Type size for the tables that are on screen now
  function fitAll() {
    page.querySelectorAll('.rc-card:not([hidden]) .rc-g').forEach(t => { if (t.offsetParent) G.fit(t, t.closest('.rc-full') ? 13.5 : 14, 7); });
  }

  function build(data) {
    cards = data.cards;
    if (cards.some(c => c.rows)) page.classList.add('rc-wide');
    if (cards.length > 1) {
      const nav = el('nav', 'rc-jump rc-tabs');
      nav.setAttribute('aria-label', 'Choose a card');
      cards.forEach(c => {
        const a = el('a', '', c.b);
        a.href = '#card-' + c.id;
        nav.append(a);
      });
      page.append(nav);
    }
    cards.forEach(c => {
      const s = el('section', 'rc-card');
      s.id = 'card-' + c.id;
      const head = el('header');
      head.append(el('h2', '', c.t), el('span', 'rc-date', c.d ? 'Card dated ' + c.d : c.rows ? 'No date on this card' : ''));
      s.append(head);
      if (c.o) s.append(d14(c));
      if (c.rows) {
        const wide = el('div', 'rc-full');
        wide.append(G.full(c, { mark }));
        const small = el('div', 'rc-split');
        G.split(c, { mark }).forEach(t => { const w = el('div'); w.append(t); small.append(w); });
        s.append(wide, small);
        if (c.m) s.append(el('p', 'rc-foot', c.m));
      }
      if (c.pic) {
        const open = el('button', 'rc-open');
        open.type = 'button';
        open.setAttribute('aria-label', 'Open ' + c.t + ' full screen');
        if (c.rows) {
          open.classList.add('plain');
          open.append(el('span', 'rc-hint', 'See the original picture'));
        } else open.append(crop(c.pic, town.name + ' run card, ' + c.t), el('span', 'rc-hint', 'Tap to enlarge'));
        open.addEventListener('click', () => show(c));
        s.append(open);
      }
      page.append(s);
    });
    const pick = () => {
      const now = cards.find(c => '#card-' + c.id === location.hash) || cards[0];
      cards.forEach((c, i) => {
        document.getElementById('card-' + c.id).hidden = c !== now;
        const a = document.querySelectorAll('.rc-tabs a')[i];
        if (a && c === now) a.setAttribute('aria-current', 'true'); else if (a) a.removeAttribute('aria-current');
      });
      fitAll();
    };
    document.querySelectorAll('.rc-tabs a').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      history.replaceState(null, '', a.getAttribute('href'));
      pick();
    }));
    window.addEventListener('hashchange', pick);
    pick();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
  }

  // The cards are read fresh each time, so a change saved in the admin page shows on the next visit
  const wait = page.appendChild(el('p', 'rc-none', 'Loading the run cards…'));
  fetch('run-cards/data/' + town.slug + '.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => { wait.remove(); build(data); })
    .catch(() => {
      wait.textContent = 'The run cards could not be loaded. Check your connection. ';
      const a = el('a', '', 'Try again');
      a.href = location.href;
      a.addEventListener('click', e => { e.preventDefault(); location.reload(); });
      wait.append(a);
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
  const fit = () => Math.min(stage.clientWidth, stage.clientHeight * card.pic.c[2] / card.pic.c[3]);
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
    sheet = crop(c.pic, town.name + ' run card, ' + c.t);
    sheet.firstChild.draggable = false;
    stage.replaceChildren(sheet);
    view.querySelectorAll('.rc-d14').forEach(n => n.remove());
    if (c.rows) bar.after(el('p', 'rc-d14', OLD));
    view.showModal();
    document.body.style.overflow = 'hidden';
    sheet.style.width = fit() + 'px';
  }
  view.addEventListener('close', () => { document.body.style.overflow = ''; stage.replaceChildren(); });
  let width = innerWidth;
  window.addEventListener('resize', () => {
    if (view.open) sheet.style.width = fit() * scale + 'px';
    if (innerWidth !== width) { width = innerWidth; fitAll(); }
  });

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
})();
