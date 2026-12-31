// Site Admin: edits equipment pages and saves them to GitHub.
// The page's own HTML stays the only copy of the list, so the site, the search and hand edits keep working.
(function () {
  const REPO = 'https://api.github.com/repos/hopk911/HopkintonFD';
  const RAW = 'https://raw.githubusercontent.com/hopk911/HopkintonFD/main/';
  const PAGES = [
    { name: 'Ambulance 1 Equipment', file: 'ambulance1-equipment.html', photos: 'images/ambulance1' }
  ];
  const LABELS = ['Min Quantity', 'Quantity'];
  const EMPTY = '<p>Supplies for this cabinet will be added soon.</p>\n';
  const $ = id => document.getElementById(id);

  /* ---------- Reading and writing the page's HTML ---------- */
  const text = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const attr = s => text(s).replace(/"/g, '&quot;');
  const tidy = s => s.replace(/\s+/g, ' ').trim();

  function itemHtml(it) {
    const name = tidy(it.name);
    const qty = it.label && tidy(it.qty) ? it.label + ': ' + tidy(it.qty) : '';
    return '<tr><td>' + text(name) + (qty ? ' <br/>' + text(qty) : '') + '</td><td class="img-cell"><img alt="' +
      attr(name + (qty ? ' — ' + qty : '')) + '" loading="lazy" src="' + attr(it.src) + '"/></td></tr>\n';
  }
  function tableHtml(t) {
    return '<table class="info-table">\n' +
      (tidy(t.caption) ? '<caption class="subheading">' + text(tidy(t.caption)) + '</caption>\n' : '') +
      '<colgroup><col/><col class="img-col"/></colgroup>\n' +
      t.groups.map(g => '<tbody>\n' +
        (g.heading === null ? '' : '<tr class="bin-row"><th colspan="2" scope="rowgroup">' + text(tidy(g.heading)) + '</th></tr>\n') +
        g.items.map(itemHtml).join('') + '</tbody>\n').join('') +
      '</table>\n';
  }
  function cabinetHtml(c) {
    return '<section class="comp-section" hidden="" id="' + attr(c.id) + '">\n<div class="comp-layout">\n<div class="comp-content">\n' +
      '<h2 class="section-title">' + text(tidy(c.title)) + '</h2><figure class="comp-photo">\n<img alt="' + attr(c.alt) + '" src="' + attr(c.src) + '"/>\n</figure>\n' +
      '<div class="amb-tables">\n' + (c.tables.map(tableHtml).join('') || EMPTY) + '</div>\n</div>\n</div>\n</section>';
  }

  let nextId = 1;
  function readItem(tr) {
    const cell = tr.cells[0];
    const img = tr.querySelector('img');
    const br = cell.querySelector('br');
    const line = br ? cell.lastChild.textContent : '';
    const label = LABELS.find(l => line.startsWith(l + ': ')) || '';
    return { id: nextId++, name: br ? cell.firstChild.textContent.trimEnd() : cell.textContent, label, qty: label ? line.slice(label.length + 2) : '', src: img.getAttribute('src') };
  }
  function readCabinet(html) {
    const sec = new DOMParser().parseFromString(html, 'text/html').querySelector('.comp-section');
    const photo = sec.querySelector('.comp-photo img');
    return {
      id: sec.id,
      title: sec.querySelector('h2').textContent,
      src: photo.getAttribute('src'),
      alt: photo.getAttribute('alt'),
      tables: Array.from(sec.querySelectorAll('table'), t => ({
        id: nextId++,
        caption: t.caption ? t.caption.textContent : '',
        groups: Array.from(t.tBodies, b => {
          const head = b.querySelector('.bin-row th');
          return { id: nextId++, heading: head ? head.textContent : null, items: Array.from(b.rows).filter(r => !r.classList.contains('bin-row')).map(readItem) };
        })
      }))
    };
  }
  // A cabinet is editable only if writing it back gives exactly what was read, so nothing can be lost.
  function readPage(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const found = html.match(/<section class="comp-section"[\s\S]*?<\/section>/g) || [];
    if (!found.length) throw new Error('No cabinets were found on this page.');
    return found.map(original => {
      let c;
      try { c = readCabinet(original); } catch (e) { c = null; }
      if (!c || cabinetHtml(c) !== original) {
        const id = (original.match(/ id="([^"]*)"/) || [])[1];
        c = { id, title: id, tables: [], locked: true };
      }
      const link = doc.querySelector('.compartment-nav [data-target="' + CSS.escape(c.id) + '"]');
      const tab = link && link.closest('.comp-dropdown');
      c.button = link ? link.textContent : c.id;
      c.tab = tab ? tab.querySelector('.comp-btn').textContent.replace('▾', '').trim() : 'Cabinets';
      return c;
    });
  }
  // Only the cabinets that changed are rewritten. Everything else on the page is left as it was.
  function writePage(base, before, now) {
    let i = 0;
    let out = base.replace(/<section class="comp-section"[\s\S]*?<\/section>/g, original => {
      const c = now[i++];
      return c.locked ? original : cabinetHtml(c);
    });
    now.forEach((c, n) => {
      if (tidy(c.button) === before[n].button) return;
      const start = 'data-target="' + c.id + '" href="#">';
      const old = start + text(before[n].button) + '</a>';
      if (!out.includes(old)) throw new Error('The button for ' + c.title + ' could not be renamed.');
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
  const copy = x => JSON.parse(JSON.stringify(x));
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
    ['page', 'cabinet', 'history', 'signout'].forEach(id => { $(id).disabled = busy; });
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
  function photoButton(target, isCabinet) {
    const b = el('button', { type: 'button', className: 'ad-photo' }, picture(target.src), 'Change photo');
    b.setAttribute('aria-label', 'Change photo of ' + (target.name || target.title || 'new item'));
    b.onclick = () => openPhotos(target, isCabinet);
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
        else to.cabinet.tables.push({ id: nextId++, caption: '', groups: [{ id: nextId++, heading: null, items: [it] }] });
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
      const it = { id: nextId++, name: '', label: '', qty: '', src: page.photos + '/noimage.jpg' };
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
    work.append(el('div', { className: 'ad-card ad-cab' }, photoButton(c, true),
      el('div', { className: 'ad-cab-fields' }, field('Heading', c, 'title'), field('Button name', c, 'button'))));
    c.tables.forEach((t, i) => {
      const count = t.groups.reduce((n, g) => n + g.items.length, 0);
      const card = el('div', { className: 'ad-card' },
        el('div', { className: 'ad-shelf-head' }, field('Shelf or section name', t, 'caption', '', 'No name'),
          button('↑', 'Move shelf up', () => change(() => swap(c.tables, i, i - 1)), i === 0, 'ad-square'),
          button('↓', 'Move shelf down', () => change(() => swap(c.tables, i, i + 1)), i === c.tables.length - 1, 'ad-square')),
        ...t.groups.map(g => drawGroup(g, t)));
      const del = button('Delete shelf', count ? 'Move or delete its items first' : '', () => change(() => c.tables.splice(i, 1)), count > 0);
      if (count) del.setAttribute('aria-label', 'Delete shelf. Move or delete its items first');
      card.append(el('div', { className: 'ad-row' },
        button('+ Add kit or bag', '', () => change(() => t.groups.push({ id: nextId++, heading: 'New kit', items: [] }))), del));
      work.append(card);
    });
    work.append(button('+ Add shelf', '', () => change(() => c.tables.push({ id: nextId++, caption: 'New shelf', groups: [{ id: nextId++, heading: null, items: [] }] }))));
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
    const { id, isCabinet } = photoTarget;
    change(() => {
      if (isCabinet) {
        const c = cabinets.find(x => x.id === id);
        c.src = src;
        c.alt = src.endsWith('/noimage.jpg') ? tidy(c.button) + ' cabinet photo not available yet' : tidy(c.title);
      } else {
        cabinets.forEach(c => c.tables.forEach(t => t.groups.forEach(g => g.items.forEach(it => { if (it.id === id) it.src = src; }))));
      }
    }, isCabinet ? null : id);
  }
  async function openPhotos(target, isCabinet) {
    photoTarget = { id: target.id, isCabinet, name: target.name || target.title };
    $('photo-find').value = '';
    $('photo-box').showModal();
    if (!photoList) {
      $('photo-grid').textContent = 'Loading photos…';
      try {
        const list = await api('/contents/' + page.photos + '?ref=main');
        photoList = list.filter(f => f.type === 'file' && /\.(png|jpe?g|webp)$/i.test(f.name) && f.name !== 'noimage.jpg').map(f => f.path);
      } catch (e) { $('photo-grid').textContent = e.message; return; }
    }
    drawPhotos();
  }
  function drawPhotos() {
    const want = $('photo-find').value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const all = Array.from(new Set([...uploads.keys(), ...(photoList || [])]));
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
      const p = await preparePhoto(file, photoTarget.isCabinet ? 1400 : 900);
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
  }
  function problem() {
    for (const c of cabinets) {
      if (c.locked) continue;
      const stop = why => { current = c.id; draw(); return why; };
      if (!tidy(c.title) || !tidy(c.button)) return stop('The ' + c.id + ' cabinet needs a heading and a button name.');
      for (const t of c.tables) for (const g of t.groups) {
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
      const tree = [];
      const blob = async (path, content, encoding) => tree.push({ path, mode: '100644', type: 'blob', sha: (await api('/git/blobs', { content, encoding })).sha });
      for (const [path, u] of photos) await blob(path, u.data, 'base64');
      await blob(page.file, html, 'utf-8');
      const pageSha = tree[tree.length - 1].sha;
      const parent = await api('/git/commits/' + head);
      const newTree = await api('/git/trees', { base_tree: parent.tree.sha, tree });
      const commit = await api('/git/commits', { message: 'Admin page: ' + page.name + ' (' + changed.join(', ') + ')', tree: newTree.sha, parents: [head] });
      try {
        await api('/git/refs/heads/main', { sha: commit.sha, force: false }, 'PATCH');
      } catch (e) {
        if (e.status === 409 || e.status === 422) throw new Error('The site was updated somewhere else at the same moment, so nothing was saved. Press Save again.');
        throw e;
      }
      photos.forEach(([, u]) => { u.saved = true; });
      adopt(pageSha, html);
      say('Saved. The live site usually updates within a few minutes.', true);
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
    try { await load(); draw(); } catch (e) { page = PAGES[back]; $('page').value = back; say(e.message); }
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
