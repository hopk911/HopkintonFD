// Home page search: reads the equipment and SOP pages, so results stay current when those pages change.
(function () {
  const TRUCKS = [['Engine 1', 'engine1-equipment.html'], ['Engine 2', 'engine2-equipment.html'], ['Ladder 1', 'ladder1-equipment.html'], ['Tanker 3', 'tanker3-equipment.html'], ['Rescue 1', 'rescue1-equipment.html'], ['Brush 6', 'brush6-equipment.html'], ['Brush 11', 'Brush11-equipment.html'], ['Squad 1', 'squad1-equipment.html'], ['Boats', 'boats-equipment.html'], ['Ambulance 1', 'ambulance1-equipment.html'], ['Ambulance 2', 'ambulance2-equipment.html']];
  const box = document.getElementById('site-search');
  const out = document.getElementById('search-results');
  if (!box || !out) return;

  const squash = s => s.toLowerCase().replace(/[^a-z0-9.]/g, '');
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const load = async file => {
    const res = await fetch(file);
    if (!res.ok) throw new Error(file);
    return new DOMParser().parseFromString(await res.text(), 'text/html');
  };
  let loading;
  let entries = [];
  let failed = [];

  function add(group, title, where, href) {
    entries.push({ group, title, where, href, key: squash(title + ' ' + where) });
  }

  async function equipment([truck, file]) {
    const doc = await load(file);
    const seen = new Set();
    // Show the name on the cabinet's button, unless two cabinets share it (such as Pump Panel)
    const names = Array.from(doc.querySelectorAll('.compartment-nav [data-target]'), a => [a.dataset.target, clean(a.textContent)]);
    const label = id => {
      const own = names.find(n => n[0] === id);
      return own && names.filter(n => n[1] === own[1]).length === 1 ? own[1] : id;
    };
    doc.querySelectorAll('.comp-section').forEach(section => {
      section.querySelectorAll('.info-table img').forEach(img => {
        const name = clean(img.getAttribute('alt'));
        const key = section.id + '|' + name;
        if (!name || seen.has(key)) return;
        seen.add(key);
        add('Equipment', name, truck + ' · ' + label(section.id), file + '#' + section.id);
      });
    });
  }

  async function sops() {
    const doc = await load('sops.html');
    doc.querySelectorAll('.doc-section li > a').forEach(a => {
      add('SOPs & SOGs', clean(a.querySelector('.doc-title')?.textContent), clean(a.querySelector('.doc-code')?.textContent), a.getAttribute('href'));
    });
  }

  function index() {
    if (loading) return loading;
    document.querySelectorAll('.home .town-card').forEach(card => {
      add('Pages', clean(card.textContent), '', card.getAttribute('href'));
    });
    const jobs = TRUCKS.map(t => [t[0], equipment(t)]).concat([['SOPs', sops()]]);
    loading = Promise.all(jobs.map(([label, job]) => job.catch(() => failed.push(label))));
    return loading;
  }

  function show() {
    const words = box.value.split(/\s+/).map(squash).filter(Boolean);
    // A lone letter belongs to the next word, so "k tool" means "K-Tool"
    for (let i = words.length - 2; i >= 0; i--) {
      if (/^[a-z]$/.test(words[i])) words.splice(i, 2, words[i] + words[i + 1]);
    }
    out.replaceChildren();
    document.body.classList.toggle('searching', words.length > 0);
    if (!words.length) return;
    const found = entries.filter(e => words.every(w => e.key.includes(w)));
    const note = text => {
      const p = document.createElement('p');
      p.textContent = text;
      out.append(p);
    };
    if (!found.length) note('Nothing found. Try a shorter word.');
    ['Pages', 'Equipment', 'SOPs & SOGs'].forEach(group => {
      const list = found.filter(e => e.group === group);
      if (!list.length) return;
      const h = document.createElement('h3');
      h.textContent = group + ' (' + list.length + ')';
      out.append(h);
      list.slice(0, 40).forEach(e => {
        const a = document.createElement('a');
        a.href = e.href;
        if (e.href.startsWith('https://drive.') || e.href.startsWith('https://docs.')) { a.target = '_blank'; a.rel = 'noopener'; }
        const title = document.createElement('span');
        title.textContent = e.title;
        const where = document.createElement('b');
        where.textContent = e.where;
        a.append(title, where);
        out.append(a);
      });
      if (list.length > 40) note('Showing the first 40. Add another word to narrow it.');
    });
    if (failed.length) note('Could not search: ' + failed.join(', ') + '.');
  }

  const run = () => index().then(show);
  box.addEventListener('focus', index);
  box.addEventListener('input', run);
  if (box.value) run(); // the browser may restore the text after Back
  window.addEventListener('pageshow', () => { if (box.value) run(); });
})();
