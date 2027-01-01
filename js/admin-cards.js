// Run card editor: changes the boxes of a town's run cards and saves them to GitHub.
// run-cards/data/TOWN.json on the site is the only copy of the cards. The tables are drawn by js/run-card-grid.js.
(function () {
  const REPO = 'https://api.github.com/repos/hopk911/HopkintonFD';
  const TOWNS = window.RUN_CARDS;
  const G = window.RunCardGrid;
  const $ = id => document.getElementById(id);
  const copy = x => JSON.parse(JSON.stringify(x));
  const fileOf = t => 'run-cards/data/' + t.slug + '.json';
  const photoOf = t => 'run-cards/' + t.dir + '/station.jpg';

  /* ---------- The file: one line for each row of a card, so changes are easy to follow on GitHub ---------- */
  function write(cards) {
    const J = v => JSON.stringify(v);
    const one = o => {
      const b = Object.keys(o).map(k => '"' + k + '":' + (k === 'rows' ? '[\n' + o.rows.map(J).join(',\n') + '\n]' : J(o[k])));
      return '{' + [b.slice(0, 4).join(','), ...b.slice(4)].join(',\n') + '}';
    };
    return '{"cards":[\n' + cards.map(one).join(',\n') + '\n]}\n';
  }
  function read(text) {
    let cards;
    try { cards = JSON.parse(text).cards; } catch (e) { /* below */ }
    if (!Array.isArray(cards) || !cards.length || !cards.every(sound)) throw new Error('The run card file could not be read, so it cannot be edited here. Ask Claude to look at it.');
    return cards;
  }
  // Every square of the card has to belong to exactly one box
  function sound(c) {
    if (!c.rows) return true;
    const used = c.rows.map(() => c.w.map(() => 0));
    let ok = c.rows.every(r => r.length === c.w.length);
    c.rows.forEach((row, r) => row.forEach((cell, k) => {
      if (!cell) return;
      if (typeof cell[0] !== 'string' || !c.st[cell[1]]) ok = false;
      for (let y = r; y < r + (cell[3] || 1); y++) for (let x = k; x < k + (cell[2] || 1); x++) if (used[y] && used[y][x] !== undefined) used[y][x]++; else ok = false;
    }));
    return ok && used.every(r => r.every(n => n === 1));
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
      res.status === 401 ? 'GitHub did not accept the key. It may be expired or deleted. Sign in again on the Site Admin page.' :
      limited ? 'GitHub is asking us to slow down. Wait a few minutes and try again.' :
      res.status === 404 && path.startsWith('/contents/') ? 'Its run card file is not on the site yet. Upload the run-cards/data folder first.' :
      res.status === 403 || res.status === 404 ? 'This key is not allowed to edit the site. It needs the HopkintonFD repository, with Contents set to Read and write.' :
      'GitHub answered with an error (' + res.status + '): ' + (data.message || 'no details'));
    err.status = res.status;
    throw err;
  }
  const headCommit = async () => (await api('/git/ref/heads/main')).object.sha;
  async function readFile(file, ref) {
    const f = await api('/contents/' + file + '?ref=' + ref);
    const bytes = Uint8Array.from(atob(f.content.replace(/\s/g, '')), ch => ch.charCodeAt(0));
    return { sha: f.sha, text: new TextDecoder().decode(bytes) };
  }

  /* ---------- State ---------- */
  let town = null;    // the town being edited, empty on the list of towns
  let base = null;    // { sha, cards } as last read from or saved to GitHub
  let cards = [];     // what is on screen
  let current = 0;    // position of the open card
  let undo = [];
  let busy = false;
  let typing = null;  // the field being typed in, so one field is one undo step
  let photo = null;   // a new station photo that is not saved yet { data, url }
  const saved = {};   // photos saved on this visit, because the live site needs a few minutes to show them
  let target = null;  // the box open in the dialog
  let liveTimer = 0;
  const card = () => cards[current];
  const dirty = () => !!base && (!!photo || write(cards) !== write(base.cards));

  function say(message, good) {
    $('msg').textContent = message || '';
    $('msg').classList.toggle('good', !!good);
  }
  function refreshBar(label) {
    const changed = dirty();
    $('state').textContent = label || (busy ? 'Working…' : changed ? 'Changes not saved yet' : 'No unsaved changes');
    $('save').disabled = busy || !changed;
    $('undo').disabled = busy || !undo.length;
    ['town', 'card', 'title', 'date', 'note', 'old', 'history', 'photo-change'].forEach(id => { $(id).disabled = busy; });
    $('work').inert = busy;
  }
  function remember() { undo.push({ text: JSON.stringify({ cards, current }), photo }); if (undo.length > 100) undo.shift(); }
  function change(fn) {
    remember();
    fn();
    typing = null;
    say('');
    draw();
  }

  /* ---------- Drawing ---------- */
  function el(tag, props, ...kids) {
    const n = Object.assign(document.createElement(tag), props || {});
    n.append(...kids);
    return n;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function fit() {
    $('work').querySelectorAll('.rc-g').forEach(t => { if (t.offsetParent) G.fit(t, t.closest('.rc-full') ? 13.5 : 14, 7); });
  }
  function draw() {
    const c = card();
    const src = photo ? photo.url : photoSrc(town);
    if ($('photo').getAttribute('src') !== src) showPhoto($('photo'), src);
    $('card').replaceChildren(...cards.map((x, i) => el('option', { value: i, textContent: x.t })));
    $('card').value = current;
    $('title').value = c.t;
    $('date').value = c.d || '';
    $('note').value = c.m || '';
    $('date').parentNode.hidden = $('note').parentNode.hidden = !c.rows;
    // Which note was on the card when it was opened, so that it can be turned back on
    const was = (base.cards.find(x => x.id === c.id) || {}).o || c.o;
    $('old-row').hidden = !was;
    $('old').checked = !!c.o;
    $('old').value = was || '';
    $('old-text').textContent = was ? 'Show the yellow note that District 14 Control is now ' + window.D14_CONTROL.name + '. Untick it once this card no longer lists ' + was + '.' : '';
    $('picture').hidden = !c.pic;
    if (c.pic) $('picture').href = 'run-cards/' + encodeURIComponent(town.dir) + '/' + town.pre + c.pic.n + '.jpg';
    $('view').href = 'run-card.html?town=' + town.slug + '#card-' + c.id;
    $('help').textContent = c.rows ? 'Tap any box on the card to change it.' : 'This one is a map, so only its title can be changed here.';
    const work = $('work');
    work.hidden = !c.rows;
    work.replaceChildren();
    if (c.rows) {
      const old = base.cards.find(x => x.id === c.id);
      const cell = (td, box) => {
        td.tabIndex = 0;
        td.setAttribute('role', 'button');
        td.setAttribute('aria-label', 'Change box: ' + (box.cell[0] || 'blank'));
        td.dataset.at = box.r + ',' + box.c;
        const before = old && old.rows && old.rows.length === c.rows.length && old.rows[box.r][box.c];
        if (before && (before[0] !== box.cell[0] || !same(old.st[before[1]], c.st[box.cell[1]]))) td.classList.add('changed');
      };
      const options = { mark: !town.slug.startsWith('hopkinton'), plain: true, all: true, cell };
      const small = el('div', { className: 'rc-split' });
      G.split(c, options).forEach(t => small.append(el('div', {}, t)));
      work.append(el('div', { className: 'rc-full' }, G.full(c, options)), small);
      fit();
    }
    refreshBar();
  }

  /* ---------- Station photo ---------- */
  const photoSrc = t => saved[t.slug] || photoOf(t).split('/').map(encodeURIComponent).join('/');
  function showPhoto(img, src) {
    img.onerror = () => { img.onerror = null; img.src = 'images/engine1/noimage.jpg'; };
    img.src = src;
  }
  // Shrinks the photo and redraws it, which also drops the location a phone stores inside it
  async function choosePhoto(file) {
    say('');
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (e) {
      say('That file could not be opened as a photo. Use a JPG or PNG. An iPhone HEIC photo has to be exported as JPG first.');
      return;
    }
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = el('canvas', { width: Math.max(1, Math.round(bmp.width * scale)), height: Math.max(1, Math.round(bmp.height * scale)) });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', 0.86);
    change(() => { photo = { url, data: url.split(',')[1] }; });
  }

  /* ---------- Changing a box ---------- */
  const dark = hex => { const n = parseInt(hex, 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 110; };
  let color = '';
  function openBox(r, c) {
    const cell = card().rows[r][c];
    target = { r, c };
    const st = card().st[cell[1]];
    color = st.bg || '';
    $('box-text').value = cell[0];
    $('box-text').rows = Math.min(8, Math.max(2, cell[0].split('\n').length));
    // The colors that this card already uses
    const list = ['', ...new Set([...card().st.map(s => s.bg).filter(b => b && b !== 'FFFFFF'), 'FFFF00'])];
    if (color === 'FFFFFF') color = '';
    const paint = () => $('box-colors').replaceChildren(...list.map(b => {
      const x = el('button', { type: 'button', className: 'ac-color' });
      x.style.background = b ? '#' + b : '#fff';
      x.setAttribute('aria-pressed', b === color);
      x.setAttribute('aria-label', b ? 'Color ' + b : 'No color');
      x.title = b ? '' : 'No color';
      x.onclick = () => { color = b; paint(); };
      return x;
    }));
    paint();
    $('row-cut').hidden = card().rows.length < 2;
    $('box').showModal();
  }
  function setBox(text, bg) {
    const cell = card().rows[target.r][target.c];
    const st = card().st[cell[1]];
    const clean = text.replace(/\r/g, '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).join('\n').trim();
    const was = st.bg === 'FFFFFF' ? '' : st.bg || '';
    if (clean === cell[0] && bg === was) return;
    change(() => {
      cell[0] = clean;
      if (bg === was) return;
      const next = Object.assign({}, st);
      if (bg) next.bg = bg; else delete next.bg;
      // White letters on a dark box, and the other way around
      if (bg && dark(bg)) next.fg = 'FFFFFF'; else if (next.fg === 'FFFFFF') delete next.fg;
      let at = card().st.findIndex(s => same(Object.entries(s).sort(), Object.entries(next).sort()));
      if (at < 0) at = card().st.push(next) - 1;
      cell[1] = at;
    });
  }
  // Row numbers inside the phone parts and phone lists move along with the card
  const moved = (list, fn) => (list || []).map(s => {
    const q = G.range(s);
    const [a, b] = fn(q.r0, q.r1);
    return b < a ? null : (q.key >= 0 ? G.letter(q.key) + '+' : '') + G.letter(q.c0) + (a + 1) + ':' + G.letter(q.c1) + (b + 1);
  }).filter(Boolean);
  function ranges(c, fn) {
    c.split = moved(c.split, fn);
    if (c.q) c.q = moved(c.q, fn);
  }
  function addRow(r) { // below row r
    const c = card();
    const map = G.squares(c);
    const row = [];
    for (let k = 0; k < c.w.length;) {
      const box = map[r][k];
      if (box.r + box.h - 1 > r) { // a tall box runs through, so it grows
        box.cell[2] = box.w;
        box.cell[3] = box.h + 1;
        for (let n = 0; n < box.w; n++) row.push(null);
      } else {
        row.push(box.w > 1 ? ['', box.cell[1], box.w, 1] : ['', box.cell[1]]);
        for (let n = 1; n < box.w; n++) row.push(null);
      }
      k += box.w;
    }
    c.rows.splice(r + 1, 0, row);
    ranges(c, (a, b) => [a > r ? a + 1 : a, b >= r ? b + 1 : b]);
  }
  function cutRow(r) {
    const c = card();
    const map = G.squares(c);
    new Set(map[r]).forEach(box => {
      if (box.h === 1) return;
      box.cell[2] = box.w;
      box.cell[3] = box.h - 1;
      if (box.r === r) c.rows[r + 1][box.c] = box.cell; // the box started here, so it starts one row lower
    });
    c.rows.splice(r, 1);
    ranges(c, (a, b) => [a > r ? a - 1 : a, b >= r ? b - 1 : b]);
  }

  /* ---------- Loading, saving, history ---------- */
  function adopt(sha, list) {
    base = { sha, cards: copy(list) };
    photo = null;
    cards = list;
    undo = [];
    typing = null;
  }
  async function save() {
    const bad = cards.findIndex(c => !c.t.trim());
    if (bad >= 0) { current = bad; draw(); say('This card needs a title.'); return; }
    const list = copy(cards);
    const text = write(list);
    const changed = list.filter(c => !same(c, base.cards.find(b => b.id === c.id))).map(c => c.t);
    const cardsChanged = text !== write(base.cards);
    const pic = photo;
    if (pic) changed.push('station photo');
    clearTimeout(liveTimer);
    busy = true;
    say('');
    refreshBar('Saving…');
    try {
      if (write(read(text)) !== text) throw new Error('Something in this change could not be written safely, so nothing was saved. Press Undo and try it another way.');
      const file = fileOf(town);
      const head = await headCommit();
      if ((await readFile(file, head)).sha !== base.sha) throw new Error('These run cards were changed somewhere else since you opened them, so nothing was saved. Copy anything you need, then reload this page to get the newest version.');
      const entries = [];
      const blob = async (path, content, encoding) => {
        const sha = (await api('/git/blobs', { content, encoding })).sha;
        entries.push({ path, mode: '100644', type: 'blob', sha });
        return sha;
      };
      const sha = cardsChanged ? await blob(file, text, 'utf-8') : base.sha;
      if (pic) await blob(photoOf(town), pic.data, 'base64');
      const parent = await api('/git/commits/' + head);
      const tree = await api('/git/trees', { base_tree: parent.tree.sha, tree: entries });
      const commit = await api('/git/commits', { message: 'Admin page: ' + town.name + ' run cards (' + changed.join(', ') + ')', tree: tree.sha, parents: [head] });
      try {
        await api('/git/refs/heads/main', { sha: commit.sha, force: false }, 'PATCH');
      } catch (e) {
        if (e.status === 409 || e.status === 422) throw new Error('The site was updated somewhere else at the same moment, so nothing was saved. Press Save again.');
        throw e;
      }
      adopt(sha, list);
      if (pic) {
        saved[town.slug] = pic.url;
        $('list-grid').querySelector('a[href="#' + town.slug + '"] img').src = pic.url;
      }
      say('Saved. The live site usually updates within a few minutes.', true);
      watchLive([...(cardsChanged ? [[file, btoa(unescape(encodeURIComponent(text)))]] : []), ...(pic ? [[photoOf(town), pic.data]] : [])], 0);
    } catch (e) { say(e.message); }
    busy = false;
    draw();
  }
  // Checks the live files until they show what was just saved. files = [path, content as base64]
  const isLive = async ([path, data]) => {
    const res = await fetch(path.split('/').map(encodeURIComponent).join('/') + '?check=' + Date.now(), { cache: 'no-store' });
    const bytes = new Uint8Array(await res.arrayBuffer());
    const want = atob(data);
    return res.ok && bytes.length === want.length && bytes.every((b, i) => b === want.charCodeAt(i));
  };
  function watchLive(files, tries) {
    liveTimer = setTimeout(async () => {
      let live = false;
      try { live = (await Promise.all(files.map(isLive))).every(Boolean); } catch (e) { /* try again */ }
      if (live) say('Saved, and the live site is updated. A page that is already open needs a refresh.', true);
      else if (tries < 30) watchLive(files, tries + 1);
      else say('Your change is saved on GitHub, but the live site has not updated after 10 minutes. Check again later.');
    }, 20000);
  }
  async function showHistory() {
    $('history-list').textContent = 'Loading…';
    $('history-box').showModal();
    try {
      const list = await api('/commits?sha=main&per_page=20&path=' + fileOf(town));
      $('history-list').replaceChildren(...list.map((c, i) => {
        const when = new Date(c.commit.author.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
        const b = el('button', { type: 'button', className: 'ad-btn' }, el('span', { textContent: c.commit.message.split('\n')[0] }), when + (i ? '' : ' (current)'));
        b.onclick = async () => {
          $('history-box').close();
          try {
            const old = read((await readFile(fileOf(town), c.sha)).text);
            change(() => { cards = old; current = Math.min(current, old.length - 1); });
            say('Showing the version from ' + when + '. Press Save to put it back on the site, or Undo to return.', true);
          } catch (e) { say(e.message); }
        };
        return b;
      }));
    } catch (e) { $('history-list').textContent = e.message; }
  }

  /* ---------- Moving between towns. The address decides what is open (admin-cards.html#ashland) ---------- */
  const back = document.querySelector('.back-btn'); // made by js/include-header.js
  function showList(message) {
    town = null;
    base = null;
    cards = [];
    photo = null;
    undo = [];
    $('list-msg').textContent = message || '';
    $('editor').hidden = true;
    $('list').hidden = false;
    if (back) { back.href = 'admin.html'; back.textContent = '← Site Admin'; }
  }
  async function route() {
    if (!key) return;
    const want = TOWNS.find(t => '#' + t.slug === location.hash.toLowerCase()) || null;
    if (want === town && (want || !$('list').hidden)) return;
    if (busy || (dirty() && !confirm('Leave this town and lose the changes you have not saved?'))) {
      history.pushState(null, '', '#' + (town ? town.slug : ''));
      if (town) $('town').value = town.slug;
      return;
    }
    clearTimeout(liveTimer);
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    say('');
    if (!want) { showList(); window.scrollTo(0, 0); return; }
    busy = true;
    $('list').inert = true;
    $('list-msg').textContent = 'Loading…';
    refreshBar('Loading…');
    let failed = '';
    try {
      const f = await readFile(fileOf(want), await headCommit());
      adopt(f.sha, read(f.text));
    } catch (e) { failed = want.name + ' could not be opened. ' + e.message; }
    busy = false;
    $('list').inert = false;
    if (failed) { history.replaceState(null, '', location.pathname); showList(failed); return; }
    town = want;
    current = 0;
    $('town').value = town.slug;
    $('list').hidden = true;
    $('list-msg').textContent = '';
    $('editor').hidden = false;
    if (back) { back.href = '#'; back.textContent = '← All towns'; }
    draw();
    window.scrollTo(0, 0);
    route(); // the address may have changed while the town was loading
  }
  window.addEventListener('hashchange', route);

  /* ---------- Buttons and fields ---------- */
  TOWNS.forEach(t => {
    $('town').append(el('option', { value: t.slug, textContent: t.name }));
    const img = el('img', { alt: '', loading: 'lazy' });
    showPhoto(img, photoSrc(t));
    $('list-grid').append(el('a', { className: 'town-card', href: '#' + t.slug },
      el('div', { className: 'town-card__media' }, img),
      el('div', { className: 'town-card__label', textContent: t.name })));
  });
  if (back) { back.href = 'admin.html'; back.textContent = '← Site Admin'; }
  $('town').onchange = () => { location.hash = $('town').value; };
  $('card').onchange = () => { current = +$('card').value; typing = null; say(''); draw(); };
  [['title', 't'], ['date', 'd'], ['note', 'm']].forEach(([id, prop]) => {
    $(id).addEventListener('input', () => {
      if (typing !== id) { remember(); typing = id; }
      const value = $(id).value;
      if (value || prop === 't' || prop === 'd') card()[prop] = value;
      else delete card()[prop];
      if (prop === 'm') cards[current] = order(card());
      if (prop === 't') $('card').selectedOptions[0].textContent = value;
      refreshBar();
    });
    $(id).addEventListener('blur', () => { if (typing === id) typing = null; });
  });
  // Keeps the parts of a card in the same order in the file
  const ORDER = ['id', 't', 'b', 'd', 'pic', 'o', 'm', 'q', 'split', 'w', 'st', 'rows'];
  function order(c) {
    const out = {};
    [...ORDER, ...Object.keys(c).filter(k => !ORDER.includes(k))].forEach(k => { if (c[k] !== undefined) out[k] = c[k]; });
    return out;
  }
  $('old').onchange = () => change(() => {
    if ($('old').checked) card().o = $('old').value; else delete card().o;
    cards[current] = order(card());
  });
  const pick = e => {
    const td = e.target.closest('td[data-at]');
    if (!td || busy) return;
    e.preventDefault();
    openBox(...td.dataset.at.split(',').map(Number));
  };
  $('work').addEventListener('click', pick);
  $('work').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pick(e); });
  $('box-form').addEventListener('submit', e => { e.preventDefault(); $('box').close(); setBox($('box-text').value, color); });
  // The row below the whole box, or the row the box starts on
  $('row-add').onclick = () => { $('box').close(); const cell = card().rows[target.r][target.c]; change(() => addRow(target.r + (cell[3] || 1) - 1)); };
  $('row-cut').onclick = () => {
    const text = G.squares(card())[target.r].filter((b, i, all) => b.r === target.r && b.cell[0] && all.indexOf(b) === i).map(b => b.cell[0].replace(/\n/g, ' '));
    if (text.length && !confirm('Delete this whole row?\n\n' + text.join(', '))) return;
    $('box').close();
    change(() => cutRow(target.r));
  };
  $('photo-change').onclick = () => $('file').click();
  $('file').onchange = () => { const f = $('file').files[0]; $('file').value = ''; if (f && town && !busy) choosePhoto(f); };
  $('save').onclick = save;
  $('undo').onclick = () => { if (undo.length) { const last = undo.pop(); ({ cards, current } = JSON.parse(last.text)); photo = last.photo; typing = null; say(''); draw(); } };
  $('history').onclick = showHistory;
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
  window.addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });
  let width = innerWidth;
  window.addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; fit(); } });

  // Same key as the Site Admin page. It is checked when a town is opened or saved.
  key = sessionStorage.getItem('hfd-admin-key') || localStorage.getItem('hfd-admin-key') || '';
  if (key) route(); else $('signin').hidden = false;
})();
