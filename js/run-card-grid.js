/* Draws a run card from its grid. Used by the town pages (js/run-cards.js) and by the run card editor (js/admin-cards.js).
   A card in run-cards/data/TOWN.json:
     id, t title, b button name, d date, o older District 14 contact printed on the card, m remark, pic original picture { n, s, c }
     w     column widths
     st    styles: bg and fg colors, n = not bold, l = left, z = large, v = sideways, nb = no lines
     rows  one line per row, one entry per column: [text, style, columns wide, rows tall], or null where a wider box covers it
     split the tables shown on a phone. "A+G2:J15" is columns G to J, rows 2 to 15, with column A repeated in front
     q     phone lists, where Hopkinton is not marked */
window.RunCardGrid = (function () {
  const letter = i => String.fromCharCode(65 + i);
  const range = s => {
    const m = s.match(/^(?:([A-Z])\+)?([A-Z])(\d+):([A-Z])(\d+)$/);
    const at = c => c.charCodeAt(0) - 65;
    return { key: m[1] ? at(m[1]) : -1, c0: at(m[2]), r0: m[3] - 1, c1: at(m[4]), r1: m[5] - 1 };
  };
  const PHONE = /(\(\d{3}\) ?\d{3}[- ]\d{4}|\b\d{3}[- ]\d{3}-\d{4})/;
  const phoneOnly = t => PHONE.test(t) && !/[a-z]{4}/i.test(t);

  // Text with phone numbers to tap
  function rich(node, text, plain) {
    text.split(PHONE).forEach((part, i) => {
      if (i % 2) {
        const a = document.createElement(plain ? 'span' : 'a');
        if (plain) a.className = 'nw'; else a.href = 'tel:' + part.replace(/\D/g, '');
        a.textContent = part;
        node.append(a);
      } else part.split(/(?<=\/)/).forEach((bit, n) => { // long names such as Oakland/Mapleville may wrap at the slash
        if (n) node.append(document.createElement('wbr'));
        bit.split(/(\b[A-Z]{1,2}-\d+\b)/).forEach((p, k) => { // "T-1" stays on one line
          if (k % 2) { const s = document.createElement('span'); s.className = 'nw'; s.textContent = p; node.append(s); } else node.append(p);
        });
      });
    });
  }

  // Which box fills each square of the grid
  function squares(card) {
    const map = card.rows.map(r => r.map(() => null));
    card.rows.forEach((row, r) => row.forEach((cell, c) => {
      if (!cell) return;
      const box = { cell, r, c, w: cell[2] || 1, h: cell[3] || 1 };
      for (let y = r; y < r + box.h; y++) for (let x = c; x < c + box.w; x++) if (map[y]) map[y][x] = box;
    }));
    return map;
  }
  // Boxes that send Hopkinton somewhere get the purple outline, phone lists and long notes do not
  function ours(card, map, box) {
    const t = box.cell[0];
    if (!/hopk/i.test(t) || t.length > 160 || /hopkinton\s*(:|-)\s*\(?\d{3}/i.test(t)) return false;
    const next = map[box.r][box.c + box.w];
    if (next && phoneOnly(next.cell[0])) return false;
    return !(card.q || []).some(s => { const q = range(s); return box.r >= q.r0 && box.r <= q.r1 && box.c >= q.c0 && box.c <= q.c1; });
  }

  // options: mark = outline Hopkinton. For the editor: plain = no phone links, cell = called for each box, all = keep blank rows and columns
  function table(card, cols, rows, options) {
    const map = squares(card);
    const t = document.createElement('table');
    t.className = 'rc-g';
    const total = cols.reduce((n, c) => n + card.w[c], 0);
    const group = document.createElement('colgroup');
    cols.forEach(c => { const col = document.createElement('col'); col.style.width = (card.w[c] / total * 100).toFixed(2) + '%'; group.append(col); });
    const body = document.createElement('tbody');
    const done = new Set();
    rows.forEach((r, y) => {
      const tr = document.createElement('tr');
      cols.forEach((c, x) => {
        const box = map[r][c];
        if (!box || done.has(box)) return;
        let w = 1, h = 1;
        while (cols[x + w] !== undefined && map[r][cols[x + w]] === box) w++;
        while (rows[y + h] !== undefined && map[rows[y + h]][c] === box) h++;
        // The repeated alarm column can be apart from the rest of a wide box, so only mark it done when all of it was used
        done.add(box);
        const s = card.st[box.cell[1]] || {};
        const td = document.createElement('td');
        if (w > 1) td.colSpan = w;
        if (h > 1) td.rowSpan = h;
        if (s.bg) td.style.backgroundColor = '#' + s.bg;
        if (s.fg) td.style.color = '#' + s.fg;
        td.className = ['n', 'l', 'z', 'v', 'nb'].filter(k => s[k]).join(' ');
        if (options && options.mark && ours(card, map, box)) td.classList.add('hk');
        const inner = s.v ? td.appendChild(document.createElement('span')) : td;
        rich(inner, box.cell[0], options && options.plain);
        if (options && options.cell) options.cell(td, box);
        tr.append(td);
      });
      body.append(tr);
    });
    t.append(group, body);
    return t;
  }
  const upTo = n => Array.from({ length: n }, (x, i) => i);
  const full = (card, options) => table(card, upTo(card.w.length), upTo(card.rows.length), options);

  // Phone: the card in parts, without the rows and columns that are blank on the card
  function split(card, options) {
    const map = squares(card);
    const seen = new Set();
    const parts = (card.split || []).map(range);
    parts.forEach(q => map.forEach((row, r) => row.forEach((box, c) => { if (box && r >= q.r0 && r <= q.r1 && (c === q.key || (c >= q.c0 && c <= q.c1))) seen.add(box); })));
    // Anything written outside those parts gets a table of its own, so nothing on a card can be missing on a phone
    const width = card.w.length;
    for (let r = 0; r < map.length; r++) {
      const left = r0 => map[r0] && map[r0].some(b => b && b.r === r0 && b.cell[0] && !seen.has(b) && !(card.st[b.cell[1]] || {}).v);
      if (!left(r)) continue;
      let end = r;
      while (left(end + 1)) end++;
      const cs = map.slice(r, end + 1).flatMap((row, y) => row.map((b, c) => b && b.r === r + y && b.cell[0] && !seen.has(b) ? c : -1)).filter(c => c >= 0);
      for (let c = Math.min(...cs); c <= Math.max(...cs); c += 4) parts.push({ key: c > 0 ? 0 : -1, c0: c, r0: r, c1: Math.min(c + 3, width - 1), r1: end });
      r = end;
    }
    return parts.map(q => {
      let cols = upTo(card.w.length).filter(c => c >= q.c0 && c <= q.c1);
      let rows = upTo(card.rows.length).filter(r => r >= q.r0 && r <= q.r1);
      const all = options && options.all;
      if (!all && !rows.some(r => cols.some(c => map[r][c] && map[r][c].cell[0]))) return null;
      if (q.key >= 0) cols.unshift(q.key);
      if (all) return table(card, cols, rows, options);
      const inside = rows.flatMap(r => cols.map(c => ({ r, c, box: map[r][c] }))).filter(p => p.box && p.box.cell[0]);
      const keep = (list, at) => {
        const spans = new Map();
        inside.forEach(p => { if (!spans.has(p.box)) spans.set(p.box, new Set()); spans.get(p.box).add(p[at]); });
        const kept = new Set();
        spans.forEach(set => { if (set.size === 1) set.forEach(v => kept.add(v)); });
        spans.forEach(set => { if (![...set].some(v => kept.has(v))) kept.add([...set][0]); });
        return list.filter(v => kept.has(v));
      };
      rows = keep(rows, 'r');
      cols = keep(cols, 'c');
      return table(card, cols, rows, options);
    }).filter(Boolean);
  }

  // The largest type, up to max, at which every word fits
  function fit(t, max, min) {
    const room = t.parentNode.clientWidth;
    if (!room) return;
    const ok = size => {
      t.style.fontSize = size + 'px';
      return t.offsetWidth <= room && !Array.from(t.querySelectorAll('td')).some(d => d.scrollWidth > d.clientWidth + 1);
    };
    if (ok(max)) return;
    let low = min * 4, high = max * 4;
    while (high - low > 1) { const mid = Math.floor((low + high) / 2); if (ok(mid / 4)) low = mid; else high = mid; }
    ok(low / 4);
  }
  return { full, split, fit, squares, range, letter };
})();
