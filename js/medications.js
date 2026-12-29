/* Medications page: tabs, search and the drug information popup.
   Drug information is in medications-data.js. Each popup has its own address, such as #drug-ketorolac. */
(function () {
  const { drugs, protocols, pdf, version, effective } = window.MEDS;
  const $ = id => document.getElementById(id);
  const LEVEL = { P: 'Paramedic standing order', MC: 'Medical control may order', A: 'Standing order, Advanced EMT and up', E: 'Standing order, EMT and up', DIR: 'Medical director option, if authorized', RPC: 'Routine Patient Care' };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const link = (href, text) => { const a = el('a', '', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };

  const source = $('mb-source');
  source.append('Doses come from the ', link(pdf, 'Massachusetts Statewide Treatment Protocols ' + version), ', effective ' + effective + '. Drug class, onset, duration and side effects come from FDA drug labels. The protocols and medical control always come first. Interfacility transfer and USAR orders are not included.');

  /* All medications, A to Z */
  const list = Object.entries(drugs).sort((a, b) => a[1].name.localeCompare(b[1].name));
  list.forEach(([id, d]) => {
    const card = el('a', 'mb-card');
    card.href = '#drug-' + id;
    card.append(el('b', '', d.name), el('small', '', d.brand), el('small', '', d.use));
    card.dataset.find = [d.name, d.brand, d.use, d.carried.join(' '), (d.facts.cls || []).join(' ')].join(' ').toLowerCase();
    $('mb-grid').append(card);
  });

  /* Tabs */
  const tabs = document.querySelectorAll('.mb-tabs button');
  function show(name) {
    tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.panel === name));
    document.querySelectorAll('.mb-panel').forEach(p => { p.hidden = p.id !== 'box-' + name; });
  }
  tabs.forEach(t => t.addEventListener('click', () => {
    if (t.dataset.panel !== 'all') { $('mb-q').value = ''; filter(); }
    show(t.dataset.panel);
  }));

  function filter() {
    const words = $('mb-q').value.toLowerCase().split(/\s+/).filter(Boolean);
    let found = 0;
    document.querySelectorAll('.mb-card').forEach(c => {
      c.hidden = !words.every(w => c.dataset.find.includes(w));
      c.style.display = c.hidden ? 'none' : '';
      if (!c.hidden) found++;
    });
    $('mb-none').hidden = found > 0;
  }
  $('mb-q').addEventListener('input', () => { filter(); if ($('mb-q').value.trim()) show('all'); });

  /* Popup */
  const dialog = $('med');
  let opened = false; // true when this page added the address, so closing can go back
  function protocolLink(number, page) {
    const names = number.split(', ').map(n => n + ' ' + protocols[n]).join('; ');
    return link(pdf + '#page=' + page, 'Protocol ' + names + ' (PDF page ' + page + ')');
  }
  function facts(f, body) {
    body.append(el('h3', '', 'Drug facts'));
    const box = el('div', 'med-facts');
    body.append(box);
    if (f.none) { box.append(el('p', '', f.none)); return; }
    const table = el('dl');
    [['Class', f.cls], ['Onset', f.on], ['Duration', f.dur], ['Side effects', f.se]].forEach(([name, lines]) => {
      const dd = el('dd', lines.length ? '' : 'none');
      (lines.length ? lines : ['Not listed on the FDA label']).forEach(line => dd.append(el('p', '', line)));
      table.append(el('dt', '', name), dd);
    });
    const from = el('p', 'med-from', f.src.length > 1 ? 'Sources: ' : 'Source: ');
    f.src.forEach(([name, maker, year, set], i) => {
      if (i) from.append('; ');
      from.append(link('https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=' + set, 'FDA label, ' + name + ' (' + maker + ', ' + year + ')'));
    });
    box.append(table, from);
  }
  function fill(id, form) {
    const d = drugs[id], body = $('med-body');
    $('med-title').textContent = d.name + (d.brand ? ' (' + d.brand + ')' : '');
    body.replaceChildren();
    body.append(el('p', '', d.use));
    if (d.warn) { const w = el('div', 'med-caution'); w.append(el('b', '', d.warn)); body.append(w); }
    body.append(el('h3', '', 'Carried as'));
    const forms = el('ul', 'med-forms');
    d.carried.forEach((c, i) => forms.append(el('li', d.carried.length > 1 && i === form ? 'on' : '', c)));
    body.append(forms);
    facts(d.facts, body);
    const group = (title, rows) => {
      if (!rows.length) return;
      body.append(el('h3', '', title));
      rows.forEach(([number, who, level, text, page]) => {
        const box = el('div', 'med-order ' + level), tags = el('div', 'med-tags');
        tags.append(el('span', '', who), el('span', 'lv', LEVEL[level]));
        box.append(tags, el('p', 'med-text', text), protocolLink(number, page));
        body.append(box);
      });
    };
    const child = o => /pediatric|newborn|year|month|kg/i.test(o[1]) && !/adult|12 years|15 years and/i.test(o[1]);
    group('Dosing', d.orders.filter(o => !child(o)));
    group('Pediatric dosing', d.orders.filter(child));
    if (d.cautions.length) {
      body.append(el('h3', '', 'Cautions and contraindications'));
      d.cautions.forEach(([number, text, page]) => {
        const box = el('div', 'med-caution');
        box.append(el('p', 'med-text', text), protocolLink(number, page));
        body.append(box);
      });
    } else body.append(el('h3', '', 'Cautions and contraindications'), el('p', '', 'None listed for this drug in the protocols. Check the FDA label.'));
    if (d.note) { const n = el('div', 'med-note'); n.append(el('b', '', 'Note: '), d.note); body.append(n); }
  }

  function sync() {
    const m = location.hash.match(/^#drug-([a-z0-9]+)(?:-(\d))?$/);
    if (m && drugs[m[1]]) {
      fill(m[1], m[2] ? +m[2] : -1);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      $('med-title').focus({ preventScroll: true });
    } else if (dialog.open) dialog.close();
  }
  document.addEventListener('click', e => { if (e.target.closest('a[href^="#drug-"]')) opened = true; });
  window.addEventListener('hashchange', sync);
  dialog.addEventListener('close', () => {
    if (!location.hash.startsWith('#drug-')) return;
    if (opened) { opened = false; history.back(); }
    else history.replaceState(null, '', location.pathname + location.search);
  });
  $('med-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  show('front');
  sync();
})();
