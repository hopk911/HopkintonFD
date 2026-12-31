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

  // Note for cards that print an older District 14 contact
  function d14(card) {
    const p = el('p', 'rc-d14');
    const a = el('a', '', window.D14_CONTROL.phone);
    a.href = 'tel:' + window.D14_CONTROL.phone;
    p.append(el('b', '', 'District 14 Control is now ' + window.D14_CONTROL.name + ', '), a, '. This card still lists ' + card.o + ' for District 14.');
    return p;
  }

  // Text with phone numbers to tap
  function rich(node, text) {
    text.split(/(\d{3}-\d{3}-\d{4})/).forEach((part, i) => {
      if (i % 2) {
        const a = el('a', '', part);
        a.href = 'tel:' + part;
        node.append(a);
      } else if (part) node.append(part);
    });
    return node;
  }
  // A card retyped as text in its original grid: one table on a computer, split into its parts on a phone
  function typed(x) {
    const td = (text, cls, span) => {
      const n = rich(el('td', cls), text || '');
      if (/hopk/i.test(text)) n.classList.add('hk');
      if (span) n.colSpan = span;
      return n;
    };
    const table = (cls, rows) => {
      const t = el('table', 'rc-g ' + cls);
      const b = el('tbody');
      rows.forEach(cells => { const r = el('tr'); r.append(...cells); b.append(r); });
      t.append(b);
      return t;
    };
    const has = a => a.some(Boolean);
    const COLOR = { rd: 'green red', y: 'yellow', b: 'blue', g: 'green', w: '' };
    const wide = Math.max(...x.notes.map(n => n.length)) - 1;
    const notes = ([c, ...t]) => {
      while (t.length > 1 && /hopk/i.test(t[0]) && !t[t.length - 1]) t.pop();
      return t.map((v, i) => td(v, COLOR[c], i === t.length - 1 ? wide - i : 0));
    };
    const half = (cells, side, alarm) => cells.map((v, i) => td(v, side === 0 && i === x.blue ? 'blue' : +alarm === x.yellow && x.yellow ? 'yellow' : ''));
    const heads = side => x.head[side].map(v => td(v, 'head'));
    const subs = side => x.sub[side].map((v, i) => td(v, 'small' + (side === 0 && i === x.blue ? ' blue' : '')));
    const box = el('div', 'rc-text');

    // Computer
    const bar = () => td('', 'bar');
    const info = x.info.flatMap(([l, v]) => [td(l, 'small'), td(v, /\d{3}-\d{4}/.test(v) ? 'num' : 'small')]);
    const top = [td(x.name, 'name', 3), info[0], info[1], bar(), info[2]];
    if (info[4]) { info[3].colSpan = 2; info[5].colSpan = wide; top.push(info[3], info[4], info[5]); }
    else { info[3].colSpan = 3; top.push(info[3], td('', '', wide)); }
    const rows = [top,
      [td('DIST.14', 'small'), td(x.title[0], 'left', 4), bar(), td(x.title[1], 'left', 4), td('NOTES', '', wide)],
      [td('ALARM', 'small'), ...heads(0), bar(), ...heads(1), ...notes(x.notes[0])],
      [td(''), ...subs(0), bar(), ...subs(1), ...notes(x.notes[1])],
      ...x.rows.map(([a, l, r], i) => [td(a, 'alarm'), ...half(l, 0, a), bar(), ...half(r, 1, a), ...notes(x.notes[i + 2])])];
    x.foot.forEach((f, i) => rows.push([i === 0 ? td(x.note, 'left', 10) : td(i === 1 ? x.add : '', 'left green', 10), ...notes(f)]));
    if (x.foot.length === 1) rows.push([td(x.add, 'left green', 10 + wide)]);
    if (!x.dist) rows[1][0].textContent = '';
    box.append(table('rc-full', rows));

    // Phone: columns, rows and halves that are blank on the card are left out
    const split = el('div', 'rc-split');
    split.append(table('', [[td(x.name, 'name'), td(x.info[0].join('\n'), 'small')],
      x.info.slice(1).map(([l, v]) => { const n = td(l + '\n' + v, 'small num2'); if (x.info.length === 2) n.colSpan = 2; return n; })]));
    [0, 1].forEach(side => {
      const used = x.head[side].map((h, i) => h || x.rows.some(r => r[side + 1][i]));
      const keep = a => a.filter((v, i) => used[i]);
      const live = x.rows.filter(r => has(r[side + 1]) || r[0]);
      if (!x.rows.some(r => has(r[side + 1]))) {
        split.append(table('', [[td(x.title[side], 'left')], [td('Blank on this card', 'small')]]));
        return;
      }
      const n = used.filter(Boolean).length + 1;
      const out = [[td(x.title[side], 'left', n)], [td(x.rows[0][0] ? '#' : '', 'small'), ...keep(heads(side))]];
      if (has(x.sub[side])) out.push([td(''), ...keep(subs(side))]);
      live.forEach(r => out.push([td(r[0], 'alarm'), ...keep(half(r[side + 1], side, r[0]))]));
      split.append(table('rc-half n' + n, out));
    });
    const list = [...x.notes, ...x.foot].filter(n => has(n.slice(1)));
    const last = [[td('NOTES', '', wide)], ...list.map(notes), [td(x.note, 'small', wide)]];
    if (x.add) last.push([td(x.add, 'left small green', wide)]);
    split.append(table('', last));
    box.append(split);

    if (x.more) box.append(table('rc-phones', x.more.map(r => r.map((v, i) => td(v, 'yellow' + (i ? ' left' : ''))))));
    if (x.odd) box.append(el('p', 'rc-foot', x.odd));
    return box;
  }

  // When every card is text, buttons at the top show one card at a time
  const tabs = town.cards.every(c => c.x);
  if (tabs) page.classList.add('rc-wide');
  let summary;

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
    panel.append(el('p', 'rc-foot', 'Copied from the run cards. If they ever differ, go by the original card.'));
    if (tabs) summary = panel; else page.append(panel);
  }

  if (town.cards.length > 1) {
    const nav = el('nav', tabs ? 'rc-jump rc-tabs' : 'rc-jump');
    nav.setAttribute('aria-label', tabs ? 'Choose a card' : 'Jump to a card');
    town.cards.forEach(c => {
      const a = el('a', '', tabs ? c.x.b : c.t);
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
    if (c.x) {
      open.classList.add('plain');
      open.append(el('span', 'rc-hint', 'See the original picture'));
    } else open.append(crop(c, town.name + ' run card, ' + c.t), el('span', 'rc-hint', 'Tap to enlarge'));
    open.addEventListener('click', () => show(c));
    s.append(head);
    if (c.o) s.append(d14(c));
    if (c.x) s.append(typed(c.x));
    s.append(open);
    page.append(s);
  });

  if (summary) page.append(summary);
  if (tabs) {
    const pick = () => {
      const now = town.cards.find(c => '#card-' + c.n === location.hash) || town.cards[0];
      town.cards.forEach((c, i) => {
        document.getElementById('card-' + c.n).hidden = c !== now;
        const a = document.querySelectorAll('.rc-tabs a')[i];
        if (c === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    document.querySelectorAll('.rc-tabs a, .rc-panel a').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      history.replaceState(null, '', a.getAttribute('href'));
      pick();
      if (a.closest('.rc-panel')) document.querySelector('.rc-tabs').scrollIntoView();
    }));
    window.addEventListener('hashchange', pick);
    pick();
  }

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
    view.querySelector('.rc-d14')?.remove();
    if (c.o) bar.after(d14(c));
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
  if (target && !tabs) target.scrollIntoView();
})();
