// Site Admin: edits equipment pages and saves them to GitHub.
// The page's own HTML stays the only copy of the list, so the site, the search and hand edits keep working.
(function () {
  const REPO = 'https://api.github.com/repos/hopk911/HopkintonFD';
  const RAW = 'https://raw.githubusercontent.com/hopk911/HopkintonFD/main/';
  const PAGES = [
    { name: 'Ambulance 1', file: 'ambulance1-equipment.html', photos: 'images/ambulance1' },
    { name: 'Engine 1', file: 'engine1-equipment.html', photos: 'images/engine1', twin: 'Engine 2' },
    { name: 'Engine 2', file: 'engine2-equipment.html', photos: 'images/engine2', twin: 'Engine 1' },
    { name: 'Ladder 1', file: 'ladder1-equipment.html', photos: 'images/ladder1' }
  ];
  const LABELS = ['Min Quantity', 'Quantity'];
  const EMPTY = '<p>Supplies for this cabinet will be added soon.</p>\n';
  const $ = id => document.getElementById(id);

  /* ---------- Reading and writing the page's HTML ---------- */
  const text = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const attr = s => text(s).replace(/"/g, '&quot;');
  const copy = x => JSON.parse(JSON.stringify(x));
  const tidy = s => s.replace(/\s+/g, ' ').trim();

  // Two layouts: 'amb' pages wrap their tables and can hold kits, the truck pages are plainer
  function itemHtml(it, amb) {
    const name = tidy(it.name);
    const qty = it.label && tidy(it.qty) ? it.label + ': ' + tidy(it.qty) : '';
    const shown = text(name) + (qty ? ' <br/>' + text(qty) : '');
    const link = tidy(it.link || '');
    return '<tr><td>' + (link ? '<a href="' + attr(link) + '" rel="noopener" target="_blank">' + shown + '</a>' : shown) +
      '</td><td class="img-cell"><img alt="' + attr(name + (qty ? ' — ' + qty : '')) + '"' + (amb ? ' loading="lazy"' : '') + ' src="' + attr(it.src) + '"/></td></tr>\n';
  }
  function photoHtml(p) {
    return '<figure class="comp-photo">\n<img alt="' + attr(p.alt) + '" src="' + attr(p.src) + '"/>\n' +
      (p.note === null || !tidy(p.note) ? '' : '<figcaption>' + text(tidy(p.note)) + '</figcaption>\n') + '</figure>\n';
  }
  function tableHtml(t, amb) {
    return (t.photo ? photoHtml(t.photo) : '') + '<table class="info-table">\n' +
      (tidy(t.caption) ? '<caption class="subheading">' + text(tidy(t.caption)) + '</caption>\n' : '') +
      (amb ? '<colgroup><col/><col class="img-col"/></colgroup>\n' : '') +
      t.groups.map(g => '<tbody>\n' +
        (g.heading === null ? '' : '<tr class="bin-row"><th colspan="2" scope="rowgroup">' + text(tidy(g.heading)) + '</th></tr>\n') +
        g.items.map(it => itemHtml(it, amb)).join('') + '</tbody>\n').join('') +
      '</table>\n';
  }
  function cabinetHtml(c) {
    const tables = c.tables.map(t => tableHtml(t, c.amb)).join('');
    return '<section class="comp-section" hidden="" id="' + attr(c.id) + '">\n<div class="comp-layout">\n<div class="comp-content">\n' +
      '<h2 class="section-title">' + text(tidy(c.title)) + '</h2>' + photoHtml(c.photo) +
      (c.amb ? '<div class="amb-tables">\n' + (tables || EMPTY) + '</div>\n' : tables) + '</div>\n</div>\n</section>';
  }

  let nextId = 1;
  // The readers stop at anything they do not know, so a cabinet with something unusual in it is locked, not damaged.
  function need(ok) { if (!ok) throw new Error('unknown layout'); }
  function parts(node, attrs) {
    need(Array.from(node.attributes).every(a => attrs.includes(a.name)));
    return Array.from(node.childNodes).filter(n => n.nodeType !== 8 && !(n.nodeType === 3 && !n.data.trim()));
  }
  const onlyText = (node, attrs) => { need(parts(node, attrs).every(n => n.nodeType === 3)); return tidy(node.textContent); };
  const only = (list, tag) => { need(list.length === 1 && list[0].localName === tag); return list[0]; };

  function readItem(tr) {
    const cells = parts(tr, []);
    need(cells.length === 2 && cells.every(c => c.localName === 'td'));
    const img = only(parts(cells[1], ['class']), 'img');
    parts(img, ['alt', 'loading', 'src', 'class']);
    let bits = parts(cells[0], []);
    let link = '';
    if (bits.length === 1 && bits[0].localName === 'a') {
      link = bits[0].getAttribute('href');
      bits = parts(bits[0], ['href', 'rel', 'target']);
    }
    const br = bits.findIndex(n => n.localName === 'br');
    need(bits.every((n, i) => i === br || n.nodeType === 3));
    const join = list => tidy(list.map(n => n.data).join(''));
    const item = { id: nextId++, name: join(br < 0 ? bits : bits.slice(0, br)), label: '', qty: '', src: img.getAttribute('src'), link };
    if (br >= 0) {
      const line = join(bits.slice(br + 1));
      item.label = LABELS.find(l => line.startsWith(l + ': ')) || '';
      need(item.label);
      item.qty = line.slice(item.label.length + 2);
      if (!item.name) { // written as "Quantity: 2 Tripod Light"
        const m = item.qty.match(/^(\d+) (.+)$/);
        need(m);
        item.qty = m[1];
        item.name = m[2];
      }
    }
    need(item.name && item.src);
    return item;
  }
  function readPhoto(fig) {
    const kids = parts(fig, ['class']);
    const note = kids.length === 2 ? kids.pop() : null;
    need(!note || note.localName === 'figcaption');
    const img = only(kids, 'img');
    parts(img, ['alt', 'src']);
    return { id: nextId++, src: img.getAttribute('src'), alt: img.getAttribute('alt'), note: note ? onlyText(note, []) : null };
  }
  function readTable(t, photo) {
    const out = { id: nextId++, caption: '', photo, groups: [] };
    parts(t, ['class']).forEach(k => {
      if (k.localName === 'caption') out.caption = onlyText(k, ['class']);
      else if (k.localName === 'tbody') {
        const g = { id: nextId++, heading: null, items: [] };
        parts(k, []).forEach((r, i) => {
          if (!i && r.className === 'bin-row') g.heading = onlyText(only(parts(r, ['class']), 'th'), ['colspan', 'scope']);
          else g.items.push(readItem(r));
        });
        out.groups.push(g);
      } else need(k.localName === 'colgroup');
    });
    need(out.groups.length);
    return out;
  }
  function readCabinet(html) {
    const sec = new DOMParser().parseFromString(html, 'text/html').querySelector('.comp-section');
    const box = only(parts(only(parts(sec, ['class', 'hidden', 'id']), 'div'), ['class']), 'div');
    const [title, photo, ...rest] = parts(box, ['class']);
    need(title.localName === 'h2' && photo.localName === 'figure');
    const amb = rest.length === 1 && rest[0].className === 'amb-tables';
    const c = { id: sec.id, amb, title: onlyText(title, ['class']), photo: readPhoto(photo), tables: [] };
    let list = amb ? parts(rest[0], ['class']) : rest;
    if (amb && list.length === 1 && list[0].localName === 'p') { need(list[0].outerHTML === EMPTY.trim()); list = []; }
    let waiting = null;
    list.forEach(n => {
      if (n.localName === 'figure') { need(!waiting); waiting = readPhoto(n); return; }
      need(n.localName === 'table');
      c.tables.push(readTable(n, waiting));
      waiting = null;
    });
    need(!waiting);
    return c;
  }
  const words = html => tidy(new DOMParser().parseFromString(html.replace(/</g, ' <'), 'text/html').body.textContent).split(' ').sort().join(' ');
  function readPage(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const found = html.match(/<section class="comp-section"[\s\S]*?<\/section>/g) || [];
    if (!found.length) throw new Error('No cabinets were found on this page.');
    return found.map(original => {
      let c = null;
      try { c = readCabinet(original); } catch (e) { /* locked below */ }
      // Last check: writing the cabinet back must keep every word and photo
      const photos = h => (h.match(/ src="[^"]*"/g) || []).join();
      if (!c || words(cabinetHtml(c)) !== words(original) || photos(cabinetHtml(c)) !== photos(original)) {
        const id = (original.match(/ id="([^"]*)"/) || [])[1];
        c = { id, title: id, tables: [], locked: true };
      }
      const link = doc.querySelector('.compartment-nav [data-target="' + CSS.escape(c.id) + '"]');
      const tab = link && link.closest('.comp-dropdown');
      c.button = link ? tidy(link.textContent) : c.id;
      c.tab = tab ? tidy(tab.querySelector('.comp-btn').textContent.replace('▾', '')) : 'Other';
      return c;
    });
  }
  // Only the cabinets that changed are rewritten. Everything else on the page is left as it was.
  function writePage(base, before, now) {
    let i = 0;
    let out = base.replace(/<section class="comp-section"[\s\S]*?<\/section>/g, original => {
      const c = now[i++];
      return c.locked || cabinetHtml(c) === cabinetHtml(before[i - 1]) ? original : cabinetHtml(c);
    });
    now.forEach((c, n) => {
      if (tidy(c.button) === before[n].button) return;
      const start = 'data-target="' + c.id + '" href="#">';
      const at = out.indexOf(start);
      const end = out.indexOf('</a>', at);
      if (at < 0 || end < 0) throw new Error('The button for ' + c.title + ' could not be renamed.');
      const old = out.slice(at, end + 4);
      out = out.replace(old, () => start + text(tidy(c.button)) + '</a>');
    });
    return out;
  }

  /* ---------- GitHub ---------- */
  let key = '';
  async function api(path, body, method) {
    let res;
    try {
      res = await fetch(REPO + path, {
        method: method || (body ? 'POST' : 'GET'),
        cache: 'no-store',
        headers: Object.assign({ Authorization: 'Bearer ' + key }, body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      throw new Error('Could not reach GitHub. Check your internet connection and try again.');
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const limited = res.status === 429 || (res.status === 403 && /rate limit/i.test(data.message || ''));
    const err = new Error(
      res.status === 401 ? 'GitHub did not accept the key. It may be mistyped, expired or deleted.' :
      limited ? 'GitHub is asking us to slow down. Wait a few minutes and try again.' :
      res.status === 403 || res.status === 404 ? 'This key is not allowed to edit the site. It needs the HopkintonFD repository, with Contents set to Read and write.' :
      'GitHub answered with an error (' + res.status + '): ' + (data.message || 'no details'));
    err.status = res.status;
    throw err;
  }
  const headCommit = async () => (await api('/git/ref/heads/main')).object.sha;
  async function readFile(file, ref) {
    const f = await api('/contents/' + file + '?ref=' + ref);
    const bytes = Uint8Array.from(atob(f.content.replace(/\s/g, '')), ch => ch.charCodeAt(0));
    return { sha: f.sha, html: new TextDecoder().decode(bytes) };
  }

  /* ---------- Engine 1 and Engine 2 carry the same gear ---------- */
  const both = () => !!page.twin && $('both').checked;
  // Text and layout only. Photos may differ, because color-coded gear does.
  const shape = c => JSON.stringify(c, (k, v) => (['id', 'src', 'alt'].includes(k) ? undefined : v));
  const holders = c => [c.photo, ...c.tables.flatMap(t => [...(t.photo ? [t.photo] : []), ...t.groups.flatMap(g => g.items)])];
  function twinPage(twin, html) {
    const theirs = readPage(html);
    const other = src => src.split(page.photos.replace('images/', '') + '/').join(twin.photos.replace('images/', '') + '/');
    const known = new Map();
    const same = base.cabinets.map((c, i) => {
      const t = theirs[i];
      if (!t || t.id !== c.id || t.locked || c.locked || shape(t) !== shape(c)) return false;
      const h = holders(t);
      holders(c).forEach((x, n) => known.set(x.id, { mine: x.src, theirs: h[n].src }));
      return true;
    });
    const after = copy(theirs);
    const added = []; // photos the other engine needs: [our path, their path]
    cabinets.forEach((c, i) => {
      if (c.locked || (cabinetHtml(c) === cabinetHtml(base.cabinets[i]) && c.button === base.cabinets[i].button)) return;
      if (!same[i]) throw new Error(tidy(c.button) + ' is not the same on ' + twin.name + ', so nothing was saved. Untick “Also change ' + twin.name + '” to save ' + page.name + ' only.');
      const mine = copy(c);
      holders(mine).forEach(x => {
        const k = known.get(x.id);
        if (k && k.mine === x.src) { x.src = k.theirs; return; }
        const to = other(x.src);
        if (to !== x.src) added.push([x.src, to]);
        x.src = to;
      });
      after[i] = mine;
    });
    return { html: writePage(html, theirs, after), added };
  }

  /* ---------- Editor state ---------- */
  let page = PAGES[0];
  let base = null;      // { sha, html, cabinets } as last read from or saved to GitHub
  let cabinets = [];    // what is on screen
  let current = '';     // id of the open cabinet
  let undo = [];
  let busy = false;
  let typing = null;    // the field being typed in, so one field is one undo step
  let liveTimer = 0;
  const uploads = new Map(); // photo path -> { data, url }
  const cabinet = () => cabinets.find(c => c.id === current);
  const dirty = () => !!base && writePage(base.html, base.cabinets, cabinets) !== base.html;

  function say(message, good) {
    $('msg').textContent = message || '';
    $('msg').classList.toggle('good', !!good);
  }
  function refreshBar(label) {
    const changed = dirty();
    $('state').textContent = label || (busy ? 'Working…' : changed ? 'Changes not saved yet' : 'No unsaved changes');
    $('save').disabled = busy || !changed;
    $('undo').disabled = busy || !undo.length;
    ['page', 'cabinet', 'history', 'signout', 'both'].forEach(id => { $(id).disabled = busy; });
    $('work').inert = busy;
  }
  function remember() { undo.push(JSON.stringify(cabinets)); if (undo.length > 100) undo.shift(); }
  function change(fn, movedId) {
    remember();
    fn();
    typing = null;
    say('');
    draw(movedId);
  }

  /* ---------- Drawing ---------- */
  function el(tag, props, ...kids) {
    const n = Object.assign(document.createElement(tag), props || {});
    n.append(...kids);
    return n;
  }
  function button(label, title, onclick, disabled, cls) {
    const b = el('button', { type: 'button', className: 'ad-btn ' + (cls || ''), textContent: label, onclick, disabled: !!disabled });
    if (title) { b.title = title; b.setAttribute('aria-label', title); }
    return b;
  }
  function field(label, obj, prop, cls, placeholder) {
    const input = el('input', { type: 'text', value: obj[prop] || '', placeholder: placeholder || '' });
    input.addEventListener('input', () => {
      if (typing !== input) { remember(); typing = input; }
      obj[prop] = input.value;
      refreshBar();
    });
    input.addEventListener('blur', () => { if (typing === input) typing = null; });
    return el('div', { className: cls || '' }, el('label', {}, label, input));
  }
  function picture(src) {
    const img = el('img', { alt: '', loading: 'lazy' });
    // A photo saved a moment ago may not be on the live site yet, so fall back to GitHub's copy
    img.addEventListener('error', () => { img.src = RAW + src; }, { once: true });
    img.src = uploads.has(src) ? uploads.get(src).url : src;
    return img;
  }
  function photoButton(target, name) {
    const b = el('button', { type: 'button', className: 'ad-photo' }, picture(target.src), 'Change photo');
    b.setAttribute('aria-label', 'Change photo of ' + (name || target.name || 'new item'));
    b.onclick = () => openPhotos(target, name);
    return b;
  }
  const swap = (list, i, j) => { [list[i], list[j]] = [list[j], list[i]]; };

  function places() {
    const out = [];
    cabinets.filter(c => !c.locked).forEach(c => c.tables.forEach((t, n) => t.groups.forEach(g => {
      const shelf = [tidy(t.caption) || (c.tables.length > 1 ? 'List ' + (n + 1) : ''), g.heading].filter(Boolean).join(', ');
      out.push({ id: g.id, group: g, label: c.button + (shelf ? ': ' + shelf : '') });
    })));
    // An empty cabinet gets its first shelf when something is moved there
    cabinets.filter(c => !c.locked && !c.tables.length).forEach(c => out.push({ id: 'new-' + c.id, label: c.button, cabinet: c }));
    return out;
  }
  function drawItem(it, i, group) {
    const move = el('select');
    move.setAttribute('aria-label', 'Move ' + (it.name || 'item') + ' to another place');
    move.append(el('option', { value: '', textContent: 'Move to…' }));
    places().filter(p => p.group !== group).forEach(p => move.append(el('option', { value: p.id, textContent: p.label })));
    move.onchange = () => {
      const to = places().find(p => String(p.id) === move.value);
      if (!to) return;
      change(() => {
        group.items.splice(i, 1);
        if (to.group) to.group.items.push(it);
        else to.cabinet.tables.push({ id: nextId++, caption: '', photo: null, groups: [{ id: nextId++, heading: null, items: [it] }] });
      });
      say('Moved ' + (it.name || 'item') + ' to ' + to.label + '.', true);
    };
    const label = el('select');
    label.append(el('option', { value: '', textContent: 'No quantity' }), ...LABELS.map(l => el('option', { value: l, textContent: l })));
    label.value = it.label;
    label.onchange = () => change(() => { it.label = label.value; });
    const row = el('div', { className: 'ad-item' },
      photoButton(it),
      field('Item', it, 'name', 'ad-name'),
      el('div', { className: 'ad-label' + (it.label ? '' : ' wide') }, el('label', {}, 'Quantity shown as', label)));
    if (it.label) row.append(field('Amount', it, 'qty', 'ad-qty'));
    if (it.link) row.append(field('Opens this link when tapped (clear it to remove the link)', it, 'link', 'ad-link'));
    row.append(el('div', { className: 'ad-tools' },
      button('↑', 'Move up', () => change(() => swap(group.items, i, i - 1), it.id), i === 0, 'ad-square'),
      button('↓', 'Move down', () => change(() => swap(group.items, i, i + 1), it.id), i === group.items.length - 1, 'ad-square'),
      move,
      button('Delete', '', () => {
        change(() => group.items.splice(i, 1));
        say('Deleted ' + (it.name || 'item') + '. Press Undo to bring it back.', true);
      })));
    row.dataset.id = it.id;
    return row;
  }
  function drawGroup(g, table) {
    const box = el('div', { className: g.heading === null ? '' : 'ad-group' });
    if (g.heading !== null) {
      box.append(el('div', { className: 'ad-shelf-head' }, field('Kit or bag name', g, 'heading'),
        button('Delete kit', '', () => change(() => table.groups.splice(table.groups.indexOf(g), 1)), g.items.length > 0)));
    }
    g.items.forEach((it, i) => box.append(drawItem(it, i, g)));
    box.append(el('div', { className: 'ad-row' }, button('+ Add item', '', () => {
      const it = { id: nextId++, name: '', label: '', qty: '', src: page.photos + '/noimage.jpg', link: '' };
      change(() => g.items.push(it), it.id);
      const input = document.querySelector('[data-id="' + it.id + '"] .ad-name input');
      if (input) input.focus();
    })));
    return box;
  }
  function draw(movedId) {
    const tabs = new Map();
    cabinets.forEach(c => { if (!tabs.has(c.tab)) tabs.set(c.tab, []); tabs.get(c.tab).push(c); });
    $('cabinet').replaceChildren(...Array.from(tabs, ([tab, list]) =>
      el('optgroup', { label: tab }, ...list.map(c => el('option', { value: c.id, textContent: c.button })))));
    if (!cabinet()) current = cabinets[0].id;
    $('cabinet').value = current;
    const c = cabinet();
    const work = $('work');
    work.replaceChildren();
    if (c.locked) {
      work.append(el('div', { className: 'ad-card' }, 'This cabinet has a layout the admin page does not know, so it is locked to keep it safe. Ask Claude to update the admin page.'));
      refreshBar();
      return;
    }
    work.append(el('div', { className: 'ad-card ad-cab' }, photoButton(c.photo, tidy(c.title)),
      el('div', { className: 'ad-cab-fields' }, field('Heading', c, 'title'), field('Button name', c, 'button'),
        ...(c.photo.note === null ? [] : [field('Words under the photo', c.photo, 'note')]))));
    c.tables.forEach((t, i) => {
      const count = t.groups.reduce((n, g) => n + g.items.length, 0);
      const card = el('div', { className: 'ad-card' },
        el('div', { className: 'ad-shelf-head' }, field('Shelf or section name', t, 'caption', '', 'No name'),
          button('↑', 'Move shelf up', () => change(() => swap(c.tables, i, i - 1)), i === 0, 'ad-square'),
          button('↓', 'Move shelf down', () => change(() => swap(c.tables, i, i + 1)), i === c.tables.length - 1, 'ad-square')),
        ...(t.photo ? [el('div', { className: 'ad-cab' }, photoButton(t.photo, tidy(c.button + ' ' + t.caption)),
          el('div', { className: 'ad-cab-fields' }, ...(t.photo.note === null ? [] : [field('Words under the photo', t.photo, 'note')])))] : []),
        ...t.groups.map(g => drawGroup(g, t)));
      const del = button('Delete shelf', count ? 'Move or delete its items first' : '', () => change(() => c.tables.splice(i, 1)), count > 0);
      if (count) del.setAttribute('aria-label', 'Delete shelf. Move or delete its items first');
      card.append(el('div', { className: 'ad-row' },
        ...(c.amb ? [button('+ Add kit or bag', '', () => change(() => t.groups.push({ id: nextId++, heading: 'New kit', items: [] })))] : []), del));
      work.append(card);
    });
    work.append(button('+ Add shelf', '', () => change(() => c.tables.push({ id: nextId++, caption: 'New shelf', photo: null, groups: [{ id: nextId++, heading: null, items: [] }] }))));
    if (movedId) {
      const row = work.querySelector('[data-id="' + movedId + '"]');
      if (row) { row.classList.add('moved'); row.scrollIntoView({ block: 'nearest' }); }
    }
    refreshBar();
  }

  /* ---------- Photos ---------- */
  let photoTarget = null;
  let photoList = null;
  function setPhoto(src) {
    const { id, cabinet: name } = photoTarget;
    change(() => {
      const x = cabinets.filter(c => !c.locked).flatMap(holders).find(h => h.id === id);
      x.src = src;
      if (name) x.alt = src.endsWith('/noimage.jpg') ? name + ' photo not available yet' : name;
    }, name ? null : id);
  }
  const listPhotos = async (p, ref) => (await api('/contents/' + p.photos + '?ref=' + ref)).filter(f => f.type === 'file' && /\.(png|jpe?g|webp)$/i.test(f.name));
  async function openPhotos(target, name) {
    photoTarget = { id: target.id, cabinet: name, name: target.name || name };
    $('photo-find').value = '';
    $('photo-box').showModal();
    if (!photoList) {
      $('photo-grid').textContent = 'Loading photos…';
      try {
        const from = page;
        const list = await listPhotos(page, 'main');
        if (from !== page) return;
        photoList = list.map(f => f.path).filter(p => !p.endsWith('/noimage.jpg'));
      } catch (e) { $('photo-grid').textContent = e.message; return; }
    }
    drawPhotos();
  }
  function drawPhotos() {
    const want = $('photo-find').value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const all = Array.from(new Set([...Array.from(uploads.keys()).filter(p => p.startsWith(page.photos + '/')), ...(photoList || [])]));
    const short = p => p.split('/').pop().replace(/\.\w+$/, '');
    $('photo-grid').replaceChildren(...all.filter(p => short(p).toLowerCase().replace(/[^a-z0-9]/g, '').includes(want)).map(p => {
      const b = el('button', { type: 'button', className: 'ad-photo' }, picture(p), short(p));
      b.onclick = () => { $('photo-box').close(); setPhoto(p); };
      return b;
    }));
  }
  // Shrinks the photo and redraws it, which also drops the location a phone stores inside it
  async function preparePhoto(file, max) {
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (e) {
      throw new Error('That file could not be opened as a photo. Use a JPG or PNG. An iPhone HEIC photo has to be exported as JPG first.');
    }
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = el('canvas', { width: Math.max(1, Math.round(bmp.width * scale)), height: Math.max(1, Math.round(bmp.height * scale)) });
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = false;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { clear = true; break; }
    const url = canvas.toDataURL(clear ? 'image/png' : 'image/jpeg', 0.86);
    return { ext: clear ? 'png' : 'jpg', data: url.split(',')[1], url };
  }
  async function uploadPhoto(file) {
    say('');
    try {
      const p = await preparePhoto(file, photoTarget.cabinet ? 1400 : 900);
      const slug = (photoTarget.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '') || 'photo';
      // A new name every time, so phones never show an old saved copy
      const path = page.photos + '/' + slug + '-' + Date.now().toString(36) + '.' + p.ext;
      uploads.set(path, { data: p.data, url: p.url });
      setPhoto(path);
    } catch (e) { say(e.message); }
  }

  /* ---------- Loading, saving, history ---------- */
  function adopt(sha, html) {
    const read = readPage(html);
    base = { sha, html, cabinets: copy(read) };
    cabinets = read;
    undo = [];
    typing = null;
  }
  async function load() {
    const f = await readFile(page.file, await headCommit());
    adopt(f.sha, f.html);
    $('view').href = page.file;
    $('both-row').hidden = !page.twin;
    $('both-name').textContent = 'Also change ' + (page.twin || '');
  }
  function problem() {
    for (const c of cabinets) {
      if (c.locked) continue;
      const stop = why => { current = c.id; draw(); return why; };
      if (!tidy(c.title) || !tidy(c.button)) return stop('The ' + c.id + ' cabinet needs a heading and a button name.');
      for (const t of c.tables) for (const g of t.groups) {
        for (const it of g.items) if (it.link && !/^(https:\/\/|[\w-]+[\w./-]*$)/i.test(tidy(it.link))) return stop('The link on ' + it.name + ' should start with https:// or be a file on this site, such as pdf/manual.pdf.');
        if (g.heading !== null && !tidy(g.heading)) return stop('A kit or bag in ' + c.button + ' has no name.');
        for (const it of g.items) {
          if (!tidy(it.name)) return stop('An item in ' + c.button + ' has no name. Name it or delete it.');
          if (it.label && !tidy(it.qty)) return stop(it.name + ' has no amount. Fill it in, or choose “No quantity”.');
        }
      }
    }
    return '';
  }
  async function save() {
    const why = problem();
    if (why) { say(why); return; }
    const html = writePage(base.html, base.cabinets, cabinets);
    const changed = cabinets.filter((c, i) => JSON.stringify(c) !== JSON.stringify(base.cabinets[i])).map(c => tidy(c.button));
    const photos = Array.from(uploads).filter(([path, u]) => !u.saved && html.includes('src="' + path + '"'));
    clearTimeout(liveTimer);
    busy = true;
    say('');
    refreshBar('Saving…');
    try {
      if (readPage(html).some((c, i) => c.locked && !cabinets[i].locked)) throw new Error('Something in this change could not be written safely, so nothing was saved. Press Undo and try it another way.');
      const head = await headCommit();
      const now = await readFile(page.file, head);
      if (now.sha !== base.sha) throw new Error('This page was changed somewhere else since you opened it, so nothing was saved. Copy anything you need, then reload this page to get the newest version.');
      const twin = both() ? PAGES.find(p => p.name === page.twin) : null;
      const second = twin ? twinPage(twin, (await readFile(twin.file, head)).html) : null;
      const tree = [];
      const blob = async (path, content, encoding) => tree.push({ path, mode: '100644', type: 'blob', sha: (await api('/git/blobs', { content, encoding })).sha });
      for (const [path, u] of photos) { await blob(path, u.data, 'base64'); u.sha = tree[tree.length - 1].sha; }
      if (second && second.added.length) {
        const [ours, theirs] = await Promise.all([listPhotos(page, head), listPhotos(twin, head)]);
        for (const [from, to] of new Map(second.added)) {
          if (theirs.some(f => f.path === to)) continue;
          const have = uploads.has(from) ? uploads.get(from).sha : (ours.find(f => f.path === from) || {}).sha;
          if (!have) throw new Error('A photo could not be copied to ' + twin.name + ', so nothing was saved.');
          tree.push({ path: to, mode: '100644', type: 'blob', sha: have });
        }
      }
      if (second) await blob(twin.file, second.html, 'utf-8');
      await blob(page.file, html, 'utf-8');
      const pageSha = tree[tree.length - 1].sha;
      const parent = await api('/git/commits/' + head);
      const newTree = await api('/git/trees', { base_tree: parent.tree.sha, tree });
      const commit = await api('/git/commits', { message: 'Admin page: ' + page.name + (twin ? ' and ' + twin.name : '') + ' equipment (' + changed.join(', ') + ')', tree: newTree.sha, parents: [head] });
      try {
        await api('/git/refs/heads/main', { sha: commit.sha, force: false }, 'PATCH');
      } catch (e) {
        if (e.status === 409 || e.status === 422) throw new Error('The site was updated somewhere else at the same moment, so nothing was saved. Press Save again.');
        throw e;
      }
      photos.forEach(([, u]) => { u.saved = true; });
      adopt(pageSha, html);
      say('Saved' + (twin ? ' to ' + page.name + ' and ' + twin.name : '') + '. The live site usually updates within a few minutes.', true);
      watchLive(html, 0);
    } catch (e) {
      say(e.message);
    }
    busy = false;
    draw();
  }
  // Checks the live page until it shows what was just saved
  function watchLive(html, tries) {
    liveTimer = setTimeout(async () => {
      let live = '';
      try { live = await (await fetch(page.file + '?check=' + Date.now(), { cache: 'no-store' })).text(); } catch (e) { /* try again */ }
      if (live === html) say('Saved, and the live site is updated. A page that is already open needs a refresh.', true);
      else if (tries < 30) watchLive(html, tries + 1);
      else say('Your change is saved on GitHub, but the live site has not updated after 10 minutes. Check again later.');
    }, 20000);
  }
  async function showHistory() {
    $('history-list').textContent = 'Loading…';
    $('history-box').showModal();
    try {
      const list = await api('/commits?sha=main&per_page=20&path=' + page.file);
      $('history-list').replaceChildren(...list.map((c, i) => {
        const when = new Date(c.commit.author.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
        const b = el('button', { type: 'button', className: 'ad-btn' }, el('span', { textContent: c.commit.message.split('\n')[0] }), when + (i ? '' : ' (current)'));
        b.onclick = () => openVersion(c.sha, when);
        return b;
      }));
    } catch (e) { $('history-list').textContent = e.message; }
  }
  async function openVersion(ref, when) {
    $('history-box').close();
    try {
      const old = readPage((await readFile(page.file, ref)).html);
      const same = old.length === cabinets.length && old.every((c, i) => c.id === cabinets[i].id && c.locked === cabinets[i].locked);
      if (!same) { say('The version from ' + when + ' has a different layout, so it cannot be opened here. Ask Claude to bring it back.'); return; }
      // Keep the link between an item here and the same item on the other engine
      const free = cabinets.filter(c => !c.locked).flatMap(holders);
      old.filter(c => !c.locked).flatMap(holders).forEach(x => {
        const at = free.findIndex(y => y.src === x.src && y.name === x.name);
        if (at >= 0) x.id = free.splice(at, 1)[0].id;
      });
      change(() => { cabinets = old; });
      say('Showing the version from ' + when + '. Press Save to put it back on the site, or Undo to return.', true);
    } catch (e) { say(e.message); }
  }

  /* ---------- Sign in ---------- */
  const store = 'hfd-admin-key';
  async function signIn(value, keep) {
    key = value;
    // Every key can read a public site, so test writing with a scrap that never appears on the site
    await api('/git/blobs', { content: 'Admin page sign-in check', encoding: 'utf-8' });
    await load();
    sessionStorage.setItem(store, key);
    if (keep) localStorage.setItem(store, key);
    $('signin').hidden = true;
    $('editor').hidden = false;
    draw();
  }
  function signOut() {
    if (dirty() && !confirm('Sign out and lose the changes you have not saved?')) return;
    sessionStorage.removeItem(store);
    localStorage.removeItem(store);
    base = null;
    location.reload();
  }
  $('signin-form').addEventListener('submit', async e => {
    e.preventDefault();
    const go = e.target.querySelector('button');
    go.disabled = true;
    $('signin-msg').textContent = '';
    try {
      await signIn($('key').value.trim(), $('remember').checked);
      $('key').value = '';
    } catch (err) { $('signin-msg').textContent = err.message; }
    go.disabled = false;
  });

  /* ---------- Buttons ---------- */
  PAGES.forEach((p, i) => $('page').append(el('option', { value: i, textContent: p.name })));
  $('page').onchange = async () => {
    const back = PAGES.indexOf(page);
    if (dirty() && !confirm('Leave this page and lose the changes you have not saved?')) { $('page').value = back; return; }
    page = PAGES[$('page').value];
    photoList = null;
    clearTimeout(liveTimer);
    say('');
    // Nothing can be edited until the new page is in, so a change can't land on the wrong truck
    busy = true;
    refreshBar('Loading…');
    try { await load(); } catch (e) { page = PAGES[back]; $('page').value = back; say(e.message); }
    busy = false;
    draw();
  };
  $('cabinet').onchange = () => { current = $('cabinet').value; say(''); draw(); };
  $('save').onclick = save;
  $('undo').onclick = () => { if (undo.length) { cabinets = JSON.parse(undo.pop()); typing = null; say(''); draw(); } };
  $('history').onclick = showHistory;
  $('signout').onclick = signOut;
  $('photo-upload').onclick = () => $('file').click();
  $('photo-none').onclick = () => { $('photo-box').close(); setPhoto(page.photos + '/noimage.jpg'); };
  $('photo-find').oninput = drawPhotos;
  $('file').onchange = () => { const f = $('file').files[0]; $('file').value = ''; if (f) { $('photo-box').close(); uploadPhoto(f); } };
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
  window.addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });

  (async () => {
    const saved = sessionStorage.getItem(store) || localStorage.getItem(store);
    if (saved) {
      try { await signIn(saved, false); return; } catch (e) { $('signin-msg').textContent = e.message; }
    }
    $('signin').hidden = false;
  })();
})();
