/* Printing. Loaded on every page by include-header.js. The paper layout is in print.css.
   - Most pages: the Print button prints the page.
   - Truck pages: choose which cards to print. The list is read from the cards on the page, so new cards show up by themselves.
   - Equipment pages and run cards: choose one, several or all. New cabinets and cards show up by themselves.
   Nothing needs to change here when a page, card or cabinet is added. */
(function () {
  const main = document.querySelector('main');
  if (!main) return;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const button = (cls, text, fn) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  };
  const clean = s => s.replace(/\s+/g, ' ').trim();
  const pageName = doc => clean(doc.title.split(' — ')[0]);
  // A page that only says "coming soon"
  const isEmpty = m => m.textContent.length < 400 && /(coming|added) soon/i.test(m.textContent);
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  /* ===== Small date at the top of the first printed page ===== */
  const head = el('div', 'print-head');
  const stamp = el('span');
  head.append(stamp);
  document.body.prepend(head);
  // Headings such as "Hose" or "D1" do not say which truck, so the truck name is added on paper
  const truckName = pageName(document).replace(/ (Hose|Equipment)$/, '');
  if (truckName !== pageName(document)) {
    main.querySelectorAll('.section-title').forEach(h => { if (!clean(h.textContent).startsWith(truckName)) h.dataset.truck = truckName; });
  }

  /* ===== The sheet: pages put together for the printer, never seen on the screen ===== */
  const sheet = el('div');
  sheet.id = 'print-sheet';
  sheet.setAttribute('aria-hidden', 'true');
  document.body.append(sheet);
  const clear = () => {
    sheet.replaceChildren();
    sheet.className = '';
    document.body.classList.remove('print-sheet-on');
  };
  // The iPhone builds its preview after the page has moved on, so there the sheet stays until the next tap
  document.addEventListener('pointerdown', clear, true);
  document.addEventListener('keydown', clear, true);

  /* ===== Before and after printing, also with Ctrl+P ===== */
  let opened = [];
  // An open popup (checks and chores, phone tree, drug information) prints by itself
  function popup() {
    const open = document.querySelector('dialog[open]:is(.modal, .med)');
    if (!open || document.body.classList.contains('print-sheet-on')) return;
    const copy = open.cloneNode(true);
    copy.querySelectorAll('button').forEach(b => b.remove());
    sheet.replaceChildren(copy);
    document.body.classList.add('print-sheet-on');
  }
  function prepare() {
    popup();
    stamp.textContent = 'Printed ' + new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    // Folded sections print open, except on the ERG page, where they hold most of the book
    if (!document.body.classList.contains('page-erg')) {
      document.querySelectorAll('main details:not([open])').forEach(d => { d.open = true; opened.push(d); });
    }
    // Maps keep the view on the screen and shrink to the paper
    const map = document.getElementById('map');
    if (map && map.offsetWidth) {
      map.style.setProperty('--print-w', map.offsetWidth + 'px');
      map.style.setProperty('--print-h', map.offsetHeight + 'px');
      map.style.setProperty('--print-zoom', Math.min(1, 690 / map.offsetWidth, 800 / map.offsetHeight));
    }
  }
  window.addEventListener('beforeprint', prepare);
  window.addEventListener('afterprint', () => {
    opened.forEach(d => { d.open = false; });
    opened = [];
    if (!iOS) clear();
  });

  // Wait for the pictures, but not for ever
  function pictures(root) {
    const list = Array.from(root.querySelectorAll('img')).filter(i => i.getAttribute('src'));
    list.forEach(i => { i.loading = 'eager'; });
    const loaded = Promise.all(list.map(i => i.complete ? 0 : new Promise(done => { i.addEventListener('load', done); i.addEventListener('error', done); })));
    return Promise.race([loaded, new Promise(done => setTimeout(done, 20000))]);
  }
  async function printPage(btn) {
    const text = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Getting ready…';
    prepare();
    await pictures(document.body.classList.contains('print-sheet-on') ? sheet : main);
    btn.disabled = false;
    btn.textContent = text;
    window.print();
  }

  /* ===== Equipment: one table per cabinet, three items across ===== */
  function cabinet(section, truck) {
    const table = el('table', 'pe');
    const title = section.querySelector('.section-title') || section.querySelector('h2');
    const top = el('th');
    top.colSpan = 3;
    top.append(el('span', 'pe-truck', truck), title ? clean(title.textContent) : section.id);
    const thead = el('thead');
    thead.append(el('tr'));
    thead.firstChild.append(top);
    const body = el('tbody');
    table.append(thead, body);
    const wide = (cls, ...nodes) => {
      const tr = el('tr', cls), td = el('td');
      td.colSpan = 3;
      td.append(...nodes);
      tr.append(td);
      return tr;
    };

    // Read the cabinet from top to bottom
    const figures = Array.from(section.querySelectorAll('.comp-photo'));
    const parts = [];
    section.querySelectorAll('.comp-photo, caption, tr, p').forEach(n => {
      if (n.matches('.comp-photo')) parts.push({ photo: n });
      else if (n.parentElement.closest('.comp-photo, tr')) { if (n.matches('caption')) parts.push({ name: n }); else if (n.matches('tr')) parts.push({ item: n }); }
      else if (n.matches('caption')) {
        // With a photo for each part (D2 Front, D2 Rear), its name goes above its photo
        const before = parts[parts.length - 1];
        if (figures.length > 1 && before && before.photo) parts.splice(-1, 0, { name: n }); else parts.push({ name: n });
      } else if (n.matches('p')) parts.push({ note: n });
      else parts.push({ item: n });
    });

    let row = null;
    parts.forEach(p => {
      if (p.photo) {
        row = null;
        const f = p.photo.cloneNode(true);
        f.querySelectorAll('img').forEach(i => { if (/noimage/.test(i.src)) i.remove(); });
        if (f.querySelector('img')) { f.className = 'pe-photos'; body.append(wide('pe-photo', f)); }
      } else if (p.name || (p.item && !p.item.querySelector('td'))) {
        row = null;
        body.append(wide('pe-name', clean((p.name || p.item).textContent)));
      } else if (p.note) {
        row = null;
        body.append(wide('pe-note', ...p.note.cloneNode(true).childNodes));
      } else {
        const text = el('span'), pic = p.item.querySelector('img');
        Array.from(p.item.children).forEach(td => {
          const copy = td.cloneNode(true);
          copy.querySelectorAll('img, table').forEach(x => x.remove());
          if (clean(copy.textContent)) text.append(...(text.childNodes.length ? [el('br')] : []), ...copy.childNodes);
        });
        if (!clean(text.textContent)) return;
        if (!row || row.children.length === 3) { row = el('tr'); body.append(row); }
        const td = el('td'), box = el('div', 'pe-item');
        if (pic && !/noimage/.test(pic.src)) {
          const img = el('img');
          img.src = pic.src;
          img.alt = '';
          box.append(img);
        }
        box.append(text);
        td.append(box);
        row.append(td);
      }
    });
    body.querySelectorAll('tr:not([class])').forEach(tr => { while (tr.children.length < 3) tr.append(el('td')); });
    return table;
  }
  // Cabinets in the order of the buttons at the top of the page
  function cabinets(doc) {
    const all = Array.from(doc.querySelectorAll('.comp-section'));
    const order = Array.from(doc.querySelectorAll('.compartment-nav [data-target]'), a => a.dataset.target);
    const at = s => { const i = order.indexOf(s.id); return i < 0 ? 999 : i; };
    return all.sort((a, b) => at(a) - at(b));
  }
  const truckOf = doc => pageName(doc).replace(/ Equipment$/, '');

  /* ===== Any other page of the site, copied onto the sheet ===== */
  function copyPage(doc, file) {
    const part = el('section');
    const kind = file.match(/-(hose|specifications)\.html$/);
    if (kind) part.className = 'page-' + kind[1];
    const m = document.importNode(doc.querySelector('main'), true);
    m.querySelectorAll('script, dialog, iframe, video').forEach(n => n.remove());
    m.querySelectorAll('details').forEach(d => { d.open = true; });
    m.querySelectorAll('[id]').forEach(n => { if (!n.closest('svg')) n.removeAttribute('id'); });
    // Hose pages are only headed "Hose": name the truck as well
    const title = m.querySelector('.section-title');
    if (title && !clean(title.textContent).startsWith(pageName(document))) title.textContent = pageName(document) + ' ' + clean(title.textContent);
    part.append(m);
    return part;
  }
  // Styles that page uses and this one does not, for paper only
  function styles(doc) {
    const have = Array.from(document.querySelectorAll('link[rel=stylesheet]'), l => l.getAttribute('href').split('?')[0]);
    return Promise.all(Array.from(doc.querySelectorAll('link[rel=stylesheet]')).filter(l => !have.includes(l.getAttribute('href').split('?')[0])).map(l => new Promise(done => {
      const link = el('link');
      link.rel = 'stylesheet';
      link.media = 'print';
      link.href = l.getAttribute('href');
      link.onload = link.onerror = done;
      document.head.insertBefore(link, document.querySelector('link[href^="print.css"]'));
    })));
  }

  /* ===== The "what to print" box ===== */
  // groups: [{ name, items: [{ name, on, note, off, make }] }]   make() returns what goes on the sheet
  function choose(title, groups, options) {
    const box = el('dialog', 'print-box');
    const form = el('form');
    form.append(el('h2', '', title));
    const boxes = [];
    const tick = (parent, name, on, note) => {
      const label = el('label', 'print-tick');
      const input = el('input');
      input.type = 'checkbox';
      input.checked = !!on;
      const text = el('span', '', name);
      if (note) text.append(el('small', '', note));
      label.append(input, text);
      parent.append(label);
      return input;
    };
    const all = groups.reduce((n, g) => n + g.items.length, 0);
    if (all > 1) {
      const set = on => { boxes.forEach(b => { if (!b.input.disabled) b.input.checked = on; }); update(); };
      const quick = el('div', 'print-quick');
      quick.append(button('', 'Select all', () => set(true)), button('', 'Clear', () => set(false)));
      form.append(quick);
    }
    const list = el('div', 'print-list');
    groups.forEach(g => {
      if (g.name) list.append(el('h3', '', g.name));
      const grid = el('div', options.small ? 'print-ticks small' : 'print-ticks');
      g.items.forEach(i => {
        const input = tick(grid, i.name, i.on && !i.off, i.note);
        input.disabled = !!i.off;
        boxes.push({ input, item: i });
      });
      list.append(grid);
    });
    form.append(list);
    const extra = el('div', 'print-extra');
    const photos = options.photos && tick(extra, options.photos, true);
    const apart = options.apart && tick(extra, 'Start each one on a new page', false);
    if (extra.children.length) form.append(extra);
    const go = el('button', 'print-go', 'Print');
    go.type = 'submit';
    const bar = el('div', 'print-bar');
    bar.append(button('', 'Cancel', () => box.close()), go);
    form.append(bar);
    const update = () => {
      const n = boxes.filter(b => b.input.checked).length;
      go.disabled = !n;
      go.textContent = n > 1 ? 'Print ' + n : 'Print';
    };
    form.addEventListener('change', update);
    update();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      go.disabled = true;
      go.textContent = 'Getting ready…';
      clear();
      try {
        for (const b of boxes) if (b.input.checked) sheet.append(...[].concat(await b.item.make()));
        if (photos && !photos.checked) sheet.classList.add('no-photos');
        if (photos && !photos.checked) sheet.querySelectorAll('.pe img').forEach(i => i.remove());
        if (apart && apart.checked) sheet.classList.add('apart');
        if (options.ready) options.ready();
        await pictures(sheet);
        // Photos the page asks for that are not on the site
        sheet.querySelectorAll('.pe img').forEach(i => { if (!i.naturalWidth) (i.closest('.pe-photo') || i).remove(); });
      } catch (err) {
        clear();
        update();
        go.textContent = 'Did not work. Try again';
        return;
      }
      if (!box.open) { clear(); return; } // canceled while the pictures were loading
      box.close();
      document.body.classList.add('print-sheet-on');
      // A moment for the box to leave the screen
      setTimeout(() => window.print(), 60);
    });
    box.append(form);
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
    if (all === 1 && !options.photos) { boxes[0].input.checked = true; form.requestSubmit(go); } // nothing to choose
  }

  /* ===== What the Print button does on this page ===== */
  const cards = document.querySelector('#quick-links');

  async function truck(btn) {
    const name = pageName(document);
    btn.disabled = true;
    const items = await Promise.all(Array.from(cards.querySelectorAll('a.town-card'), async a => {
      const label = clean(a.textContent), file = new URL(a.href).pathname.split('/').pop();
      if (new URL(a.href).origin !== location.origin || !/\.html$/.test(file)) return { name: label, off: true, note: 'Open it to print it' };
      let doc;
      try {
        const res = await fetch(a.href, { cache: 'no-cache' });
        if (!res.ok) throw new Error(res.status);
        doc = new DOMParser().parseFromString(await res.text(), 'text/html');
        if (!doc.querySelector('main')) throw new Error('no main');
      } catch (e) { return { name: label, off: true, note: 'Could not be loaded' }; }
      const list = cabinets(doc);
      if (!list.length && isEmpty(doc.querySelector('main'))) return { name: label, off: true, note: 'Nothing on this page yet' };
      if (list.length) return { name: label, note: 'All ' + list.length + ' compartments. To print only some, open ' + label + '.', make: () => {
        const part = el('section');
        part.append(...list.map(s => cabinet(s, truckOf(doc))));
        return part;
      } };
      return { name: label, make: async () => { await styles(doc); return copyPage(doc, file); } };
    }));
    btn.disabled = false;
    choose('Print ' + name, [{ items }], { photos: items.some(i => /compartments/.test(i.note || '')) && 'Include equipment photos' });
  }

  function equipment() {
    const shown = document.querySelector('.comp-section:not([hidden])');
    const left = cabinets(document), groups = [];
    const item = (s, name) => ({ name, on: s === shown, make: () => cabinet(s, truckOf(document)) });
    const rows = document.querySelectorAll('.compartment-nav .cn-row');
    document.querySelectorAll('.compartment-nav .cn-tabs button').forEach((t, i) => {
      const items = Array.from(rows[i] ? rows[i].querySelectorAll('[data-target]') : []).map(a => {
        const at = left.findIndex(s => s.id === a.dataset.target);
        return at < 0 ? null : item(left.splice(at, 1)[0], clean(a.textContent));
      }).filter(Boolean);
      if (items.length) groups.push({ name: clean(t.textContent), items });
    });
    if (left.length) groups.push({ name: 'Other', items: left.map(s => item(s, clean((s.querySelector('h2') || s).textContent))) });
    choose('Print ' + truckOf(document) + ' equipment', groups, { small: true, photos: 'Include photos', apart: true });
  }

  function runCards() {
    const list = Array.from(main.querySelectorAll('.rc-card'));
    const items = list.map(c => ({ name: clean(c.querySelector('h2').textContent), on: !c.hidden, make: () => {
      const part = el('section', 'rc print-rc'), copy = c.cloneNode(true);
      copy.hidden = false;
      copy.removeAttribute('id');
      copy.querySelectorAll('.rc-split, .rc-open.plain, .rc-hint').forEach(n => n.remove());
      part.append(el('p', 'print-town', clean(main.querySelector('h1').textContent)), copy);
      return part;
    } }));
    choose('Print run cards', [{ items }], { ready: () => {
      sheet.classList.add('wide');
      const page = el('style');
      page.textContent = '@page { size: landscape; }';
      sheet.append(page);
      sheet.querySelectorAll('.print-rc').forEach(p => {
        const t = p.querySelector('.rc-g');
        // One card to a page, with the type as large as fits. Smaller type also wraps less, so try each size.
        let zoom = 1.3;
        do {
          zoom -= .05;
          p.style.width = 940 / zoom + 'px';
          if (t) window.RunCardGrid.fit(t, 13.5, 6);
        } while (zoom > .5 && p.offsetHeight * zoom > 660);
        p.style.width = '';
        p.style.setProperty('--print-zoom', zoom.toFixed(2));
      });
    } });
  }

  function start(btn) {
    clear();
    if (cards) truck(btn);
    else if (document.querySelector('.comp-section')) equipment();
    else if (main.querySelector('.rc-card .rc-g')) runCards();
    else printPage(btn);
  }

  /* ===== Print buttons ===== */
  const back = document.querySelector('.back-btn');
  const menuPage = !cards && main.querySelector('.town-card'); // only cards that open other pages
  if (back && !menuPage && !isEmpty(main)) {
    const tools = el('div', 'page-tools');
    back.before(tools);
    const btn = button('print-btn', 'Print', () => start(btn));
    tools.append(back, btn);
  }
  // Popups: checks and chores, phone tree, and the drug information
  document.querySelectorAll('.modal__bar, .med-bar').forEach(bar => {
    const close = bar.querySelector('button');
    if (!close || !bar.closest('dialog')) return;
    const btn = button((close.className + ' print-pop').trim(), 'Print', e => { e.stopPropagation(); printPage(btn); });
    close.before(btn);
  });
})();
