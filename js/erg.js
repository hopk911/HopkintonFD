/* ERG lookup page. The guidebook data is in js/erg-data.js */
(function () {
  const E = window.ERG, $ = id => document.getElementById(id);
  const home = $('erg-home'), view = $('erg-view'), box = $('erg-search'), results = $('erg-results'), start = $('erg-start');
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => s.toLowerCase().replace(/sulph/g, 'sulf').replace(/[^a-z0-9]+/g, ' ').trim();

  // Address for each material: ID number plus its place among the names that share it
  const count = {};
  const mats = E.m.map(([id, guide, name, green]) => {
    const k = id || 'x', n = count[k] = (count[k] || 0) + 1;
    return { id, guide, name, green, key: k + '-' + n, words: norm(name) };
  });
  const byKey = Object.fromEntries(mats.map(m => [m.key, m]));
  const row = m => '<a class="erg-row" href="#m-' + m.key + '"><b>' + (m.id || '—') + '</b><span>' + esc(m.name) + '</span>' +
    (m.green ? '<span class="erg-tag">Toxic gas</span>' : '') + '<small>Guide ' + m.guide + '</small></a>';

  function search() {
    const q = norm(box.value).replace(/^(un|na|id)\s*(?=\d)/, '');
    start.hidden = !!q;
    if (!q) { results.innerHTML = ''; return; }
    let hits;
    if (/^\d{1,4}$/.test(q)) hits = mats.filter(m => m.id.startsWith(q));
    else {
      const parts = q.split(' ');
      const rank = m => m.words === q ? 0 : m.words.startsWith(q + ' ') ? 1 : m.words.startsWith(q) ? 2 : (' ' + m.words).includes(' ' + q) ? 3 : 4;
      hits = mats.filter(m => parts.every(p => m.words.includes(p))).map(m => [rank(m), m]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    }
    const max = 60;
    results.innerHTML = hits.length
      ? '<p class="erg-hint">' + hits.length + (hits.length === 1 ? ' match' : ' matches') + (hits.length > max ? '. Showing the first ' + max + ', keep typing to narrow it down.' : '') + '</p><div>' + hits.slice(0, max).map(row).join('') + '</div>'
      : '<p>No match in the ERG. Check the number or spelling. If the material is not known, use <a href="#g-111">Guide 111</a>.</p>';
  }

  // Turn "GUIDE 147" and the first aid mention into links
  const links = (t, own) => t.replace(/GUIDE (1[1-7]\d)/g, (s, g) => E.g[g] && g !== own ? '<a href="#g-' + g + '">' + s + '</a>' : s)
    .replace(/“General First Aid” section/, '<a href="#erg-firstaid">“General First Aid” section</a>')
    .replace(/telephone number listed on the inside back cover/, '<a href="#erg-phones">telephone number listed on the inside back cover</a>');
  function lines(list, own) {
    let out = '', open = false;
    list.forEach(([k, t]) => {
      if (k !== 0 && open) { out += '</ul>'; open = false; }
      if (k === 0) { if (!open) { out += '<ul>'; open = true; } out += '<li>' + links(t, own) + '</li>'; }
      else if (k === 1 && !/CAUTION|Refer to|\*/.test(t)) out += '<h4>' + t.replace(/<\/?b>/g, '') + '</h4>';
      else out += '<p>' + links(t, own) + '</p>';
    });
    return out + (open ? '</ul>' : '');
  }
  const card = (id, title, body, cls) => '<section class="erg-card ' + (cls || '') + '" id="' + id + '"><h3>' + title + '</h3>' + body + '</section>';
  const tidy = s => s[0] + s.slice(1).toLowerCase();

  function distances(m) {
    const base = s => s.replace(/\s*\(when spilled (in water|on land)\)/, '');
    const groups = E.t1.filter(g => g[0].some(i => i[0] === m.id && base(i[1]) === m.name));
    let water = 0;
    let html = groups.map(([names, d, page]) => {
      const mine = names.find(i => i[0] === m.id && base(i[1]) === m.name)[1];
      const when = (mine.match(/when spilled (in water|on land)/) || [])[0];
      if (when === 'when spilled in water') water++;
      const val = v => v.replace(/^(.*?) (\(.*)$/, '<span>$1</span> <span>$2</span>');
      const set = (title, a) => '<div><h5>' + title + '</h5><dl><dt>Isolate, all directions</dt><dd>' + val(a[0]) + '</dd><dt>Protect downwind, day</dt><dd>' + val(a[1]) + '</dd><dt>Protect downwind, night</dt><dd>' + val(a[2]) + '</dd></dl></div>';
      return (when ? '<h4>' + when[0].toUpperCase() + when.slice(1) + '</h4>' : '') + '<div class="erg-dist">' + set('Small spill', d.slice(0, 3)) +
        (d.length > 3 ? set('Large spill', d.slice(3)) : '<div><h5>Large spill</h5><p>See the table below. It depends on the container and the wind.</p></div>') +
        '</div><p class="erg-src">Table 1, ERG page ' + page + '</p>';
    }).join('');
    if (E.t3[m.id]) {
      const cell = (r, i) => '<td>' + r[i + 1] + ' mi<small>' + r[i] + ' km</small></td>';
      const table = (title, at) => '<h4>Large spill, protect downwind, ' + title + '</h4><div class="erg-scroll"><table class="erg-wind"><thead><tr><th>Container</th><th>Isolate</th><th>Low wind<small>under 6 mph</small></th><th>Moderate<small>6 to 12 mph</small></th><th>High wind<small>over 12 mph</small></th></tr></thead><tbody>' +
        E.t3[m.id].map(r => '<tr><th style="white-space:normal">' + r[0] + '</th><td>' + r[2] + ' ft<small>' + r[1] + ' m</small></td>' + cell(r, at) + cell(r, at + 2) + cell(r, at + 4) + '</tr>').join('') + '</tbody></table></div>';
      html += table('day', 3) + table('night', 9) + '<p class="erg-src">Table 3, ERG pages 341 to 343</p>';
    }
    if (/\d\+ mi/.test(html)) html += '<p>"+" means distance can be larger in certain atmospheric conditions.</p>';
    if (water && water === groups.length) html = '<p><b>These distances apply only when the material is spilled in water.</b> If it is not, use the evacuation distances from the guide.</p>' + html;
    const gas = E.t2.find(t => t[0] === m.id && t[1] === m.name);
    if (gas) html += '<p><b>Toxic gas produced when spilled in water:</b> ' + gas[2].split(' ').map(g => g.replace(/(\d)/g, '<sub>$1</sub>')).join(', ') + ' <span class="erg-src">(Table 2)</span></p>';
    return html;
  }

  function show(guideNo, m) {
    const g = E.g[guideNo.replace('P', '')], own = guideNo.replace('P', '');
    const secs = g.s.map(([t, l]) => [t, l]);
    const evac = secs.find(s => s[0] === 'EVACUATION');
    let html = '<button type="button" class="erg-back">← ERG search</button><div class="erg-title">' +
      (m ? '<h2>' + esc(m.name) + '</h2><p><b>' + (m.id ? 'ID ' + m.id + ' · ' : '') + 'Guide ' + guideNo + '</b></p><p>' + esc(g.t) + '</p>' + (m.green ? '<p><span class="erg-tag">Highlighted in the ERG: toxic by inhalation or water-reactive</span></p>' : '')
         : '<h2>Guide ' + own + '</h2><p>' + esc(g.t) + '</p>') + '</div>';
    const cards = [];
    if (m && m.green) cards.push(['erg-spill', 'Spill, no fire', distances(m), 'is-green']);
    cards.push(['erg-evac', m && m.green ? 'Evacuation from the guide, use for fire' : 'Evacuation', lines(evac[1], own) +
      (m && m.green ? '<p>With a fire, also protect downwind using the spill distances above for any remaining material release.</p>' : '')]);
    if (guideNo.endsWith('P')) cards.push(['erg-poly', 'Polymerization hazard', '<p>The P after the guide number means this material may polymerize explosively when heated or involved in a fire.</p>']);
    secs.filter(s => s !== evac).forEach((s, i) => cards.push(['erg-s' + i, tidy(s[0]), lines(s[1], own)]));
    html += '<nav class="erg-jump" aria-label="Jump to section">' + cards.map(c => '<a href="#' + c[0] + '">' + c[1].split(' from')[0] + '</a>').join('') + '</nav>' +
      cards.map(c => card(...c)).join('') + '<p class="erg-pdf"><a href="pdf/ERG2024.pdf#page=' + (g.p + 2) + '">Check it in the PDF</a> (guide on pages ' + g.p + ' and ' + (g.p + 1) + ')</p>';
    view.innerHTML = html;
  }

  let from = 0;
  function route() {
    const h = location.hash.slice(1), m = h.startsWith('m-') && byKey[h.slice(2)], g = h.startsWith('g-') && E.g[h.slice(2)];
    if (m || g) {
      if (view.hidden) from = scrollY;
      m ? show(m.guide, m) : show(h.slice(2));
      home.hidden = true; view.hidden = false; scrollTo(0, 0);
    } else {
      const was = !view.hidden;
      view.hidden = true; home.hidden = false;
      if (h === 'erg-firstaid' || h === 'erg-phones') {
        box.value = ''; search(); $(h).open = true; $(h).scrollIntoView();
      } else if (was) scrollTo(0, from);
    }
  }
  view.addEventListener('click', e => {
    if (e.target.closest('.erg-back')) { location.hash = 'search'; return; }
    const jump = e.target.closest('.erg-jump a');
    if (jump) { e.preventDefault(); $(jump.getAttribute('href').slice(1)).scrollIntoView({ behavior: 'smooth' }); }
  });
  box.addEventListener('input', search);
  $('erg-guide-form').addEventListener('submit', e => {
    e.preventDefault();
    const n = $('erg-guide-no').value.trim();
    $('erg-guide-msg').textContent = E.g[n] ? '' : 'There is no Guide ' + n + '.';
    if (E.g[n]) location.hash = 'g-' + n;
  });

  // Shortcuts: ID number, guidebook name, label shown
  $('erg-quick').innerHTML = [['1203', 'Gasoline'], ['1202', 'Diesel fuel'], ['1978', 'Propane'], ['1971', 'Natural gas, compressed', 'Natural gas'],
    ['1016', 'Carbon monoxide, compressed', 'Carbon monoxide'], ['1005', 'Ammonia, anhydrous', 'Ammonia'], ['1017', 'Chlorine'], ['3556', 'Vehicle, lithium ion battery powered', 'Lithium-ion vehicle']]
    .map(([id, name, label]) => { const m = mats.find(x => x.id === id && x.name === name); return m ? '<a href="#m-' + m.key + '">' + (label || name) + '<small>' + id + '</small></a>' : ''; }).join('');
  $('erg-guides').innerHTML = Object.keys(E.g).map(n => '<a class="erg-row" href="#g-' + n + '"><b>' + n + '</b><span>' + esc(E.g[n].t) + '</span></a>').join('');
  window.addEventListener('hashchange', route);
  search(); route();
})();
