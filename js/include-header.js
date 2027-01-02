(function(){
  async function fetchWithFallbacks(urls){
    for (const u of urls){
      try {
        const res = await fetch(u, {cache:'no-cache'});
        if (res.ok) return res.text();
      } catch(_) {}
    }
    throw new Error('Failed to load header from: ' + urls.join(', '));
  }

  function resolveHeaderSrc(placeholder){
    const attr = placeholder.getAttribute('data-src');
    if (attr && attr.trim()) return [attr.trim()];
    // Try common locations relative to the page
    return ['header.html', '../header.html', '/header.html', '/partials/header.html'];
  }

  function bindHamburger(header){
    if (!header || header.dataset.hamburgerBound === '1') return;
    header.dataset.hamburgerBound = '1';

    const btn  = header.querySelector('.nav__toggle');
    const menu = header.querySelector('#primary-nav');
    if (!btn || !menu) return;

    function close(){ header.classList.remove('menu-open'); btn.setAttribute('aria-expanded','false'); }
    function toggle(){
      const open = header.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', toggle);
    menu.addEventListener('click', e => { if (e.target.tagName === 'A') close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', () => { if (matchMedia('(min-width:900px)').matches) close(); });
    document.addEventListener('click', e => { if (!header.contains(e.target)) close(); });
  }

  async function loadHeaderInto(placeholder){
    try {
      const candidates = resolveHeaderSrc(placeholder);
      const html = await fetchWithFallbacks(candidates);
      placeholder.innerHTML = html;
      bindHamburger(placeholder.querySelector('.site-header'));
      // Highlight the page you are on
      const here = location.pathname.split('/').pop() || 'index.html';
      placeholder.querySelectorAll('.nav__links a').forEach(link => {
        if (link.getAttribute('href') === here) link.setAttribute('aria-current', 'page');
      });
    } catch (e){
      console.error('[include-header] Error:', e);
    }
  }

  function init(){
    document.querySelectorAll('#header-placeholder').forEach(loadHeaderInto);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // expose (optional)
  window.__includeHeader = { loadHeaderInto, bindHamburger };
})();

/* ===== Compartment bar on equipment pages ===== */
(function () {
  function build() {
    const nav = document.querySelector('.compartment-nav');
    if (!nav) return;
    let opening = false;
    const exists = a => document.getElementById(a.dataset.target); // skip links with no section
    const groups = Array.from(nav.querySelectorAll('.comp-dropdown'), d => ({
      name: d.querySelector('.comp-btn').textContent.replace('▾', '').trim(),
      links: Array.from(d.querySelectorAll('a[data-target]')).filter(exists)
    }));
    const all = Array.from(nav.querySelectorAll('a[data-target]'));
    const pick = ids => all.filter(a => ids.includes(a.dataset.target) && exists(a) && !a.closest('.comp-dropdown')); // only buttons not already on a side
    groups.push({ name: 'Front & Rear', links: pick(['Front', 'Rear', 'RearHose', 'RearLadder']) });
    groups.push({ name: 'Cab & Top', links: pick(['Cab', 'Top']) });

    if (!groups.some(g => g.links.length)) { nav.style.display = 'none'; return; } // no cabinets yet

    const tabs = document.createElement('div');
    tabs.className = 'cn-tabs';
    const rows = [];
    const show = i => {
      rows.forEach((r, n) => { r.hidden = n !== i; });
      Array.from(tabs.children).forEach((t, n) => t.setAttribute('aria-pressed', n === i));
    };
    const choose = (link, i) => { show(i); link.click(); };

    groups.filter(g => g.links.length).forEach((g, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.textContent = g.name;
      tab.addEventListener('click', () => choose(g.links[0], i));
      tabs.append(tab);
      const row = document.createElement('div');
      row.className = 'cn-row';
      row.append(...g.links);
      rows.push(row);
    });
    nav.replaceChildren(tabs, ...rows);

    nav.addEventListener('click', e => {
      const link = e.target.closest('a[data-target]');
      if (!link) return;
      // Not on the automatic first open: adding #name while loading makes the page jump down to it
      if (!opening) history.replaceState(null, '', '#' + link.dataset.target);
    });

    // Open the compartment named in the address, otherwise the first one
    let start = 0;
    const wanted = rows.findIndex(r => r.querySelector('[data-target="' + CSS.escape(location.hash.slice(1)) + '"]'));
    if (wanted >= 0) start = wanted;
    const link = rows[start] && (rows[start].querySelector('[data-target="' + CSS.escape(location.hash.slice(1)) + '"]') || rows[start].firstElementChild);
    if (link) { opening = true; choose(link, start); opening = false; }
  }
  // Build as soon as the page is parsed, without waiting for the photos
  const start = () => {
    build();
    document.querySelector('.compartment-nav')?.classList.add('cn-ready');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();


/* ===== Image popup: tap anywhere or press Escape to close ===== */
(function () {
  const close = () => {
    const modal = document.getElementById('imgModal');
    if (modal) modal.style.display = 'none';
  };
  document.addEventListener('click', e => { if (e.target.closest('#imgModal')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();


/* ===== Checks and chores: highlight today and jump to it ===== */
document.addEventListener('click', e => {
  if (!e.target.closest('[data-modal="#modal-checks-chores"]')) return;
  const day = String(new Date().getDay());
  setTimeout(() => {
    document.querySelectorAll('.week .day').forEach(d => d.classList.toggle('today', d.dataset.day === day));
    const today = document.querySelector('.week .today');
    if (today) today.scrollIntoView({ block: 'nearest' });
  });
});


/* ===== Back-to-top button on equipment pages (shown on phones) ===== */
(function () {
  // runs on every page; hidden on computers except where styles.css says otherwise
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.textContent = '↑ Top';
  btn.setAttribute('aria-label', 'Back to top of page');
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.append(btn);
  window.addEventListener('scroll', () => btn.classList.toggle('show', window.scrollY > 300), { passive: true });
})();


/* ===== Open a popup named in the address (used by home page shortcuts) ===== */
window.addEventListener('load', () => {
  if (!location.hash.startsWith('#modal-')) return;
  const trigger = document.querySelector('[data-modal="' + CSS.escape(location.hash).replace('\\#', '#') + '"]');
  if (trigger) trigger.click();
});


/* ===== Back button on every page except Home ===== */
(function () {
  const parents = {"tanker3-specifications.html":"tanker3.html","rescue1-specifications.html":"rescue1.html","squad1-specifications.html":"squad1.html","boats-specifications.html":"boats.html","ambulance2-specifications.html":"ambulance2.html","brush6-specifications.html":"brush6.html","tanker3-equipment.html":"tanker3.html","rescue1-equipment.html":"rescue1.html","squad1-equipment.html":"squad1.html","boats-equipment.html":"boats.html","ambulance2-equipment.html":"ambulance2.html","brush6-equipment.html":"brush6.html","ambulance1-equipment.html":"ambulance1.html","ambulance1-specifications.html":"ambulance1.html","sops.html":"administrative.html","Brush11-equipment.html":"brush11.html","Brush11-foam.html":"brush11.html","Brush11-hose.html":"brush11.html","Brush11-specifications.html":"brush11.html","engine2-foam.html":"engine2.html","engine1.html":"apparatus.html","engine2.html":"apparatus.html","ladder1.html":"apparatus.html","tanker3.html":"apparatus.html","rescue1.html":"apparatus.html","brush6.html":"apparatus.html","brush11.html":"apparatus.html","squad1.html":"apparatus.html","boats.html":"apparatus.html","ambulance1.html":"apparatus.html","ambulance2.html":"apparatus.html","hydrant-maps.html":"maps.html","cistern-map.html":"maps.html","out-of-hydrant.html":"maps.html","landing-zone.html":"maps.html","highway-maps.html":"maps.html","mass-pike.html":"highway-maps.html","i-495.html":"highway-maps.html","trail-maps.html":"maps.html","contract2025.html":"contract.html","contract2022.html":"contract.html","contract2021.html":"contract.html","contract2018.html":"contract.html","contract2015.html":"contract.html","file-of-life.html":"crr.html","community-cpr.html":"crr.html","car-seat-safety.html":"crr.html","smoke-co-installation.html":"crr.html","home-safety-visit.html":"crr.html","sand-for-seniors.html":"crr.html","fall-prevention.html":"crr.html","address-signs.html":"crr.html","engine1-specifications.html":"engine1.html","engine1-hose.html":"engine1.html","engine1-equipment.html":"engine1.html","engine1-foam.html":"engine1.html","engine2-specifications.html":"engine2.html","engine2-hose.html":"engine2.html","engine2-equipment.html":"engine2.html","ladder1-specifications.html":"ladder1.html","ladder1-hose.html":"ladder1.html","ladder1-equipment.html":"ladder1.html","ladder1-foam.html":"ladder1.html"};
  const page = location.pathname.split('/').pop() || 'index.html';
  const header = document.getElementById('header-placeholder');
  if (page === 'index.html' || !header) return;
  const back = document.createElement('a');
  back.className = 'back-btn';
  back.href = parents[page] || 'index.html';
  back.textContent = '← Back';
  header.after(back);
})();


/* ===== Remove the older Back links, now replaced by the Back button ===== */
if (document.querySelector('.back-btn')) {
  document.querySelectorAll('main p > a:only-child').forEach(a => {
    if (a.textContent.trim() === '← Back') a.parentElement.remove();
  });
}


/* ===== Top button inside the Phone Tree and Checks popups (phones) ===== */
document.querySelectorAll('#modal-phone-tree, #modal-checks-chores').forEach(dialog => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.textContent = '↑ Top';
  btn.addEventListener('click', () => dialog.scrollTo({ top: 0, behavior: 'smooth' }));
  dialog.append(btn);
  dialog.addEventListener('scroll', () => btn.classList.toggle('show', dialog.scrollTop > 200), { passive: true });
});

/* ===== Mark hose and specification pages so styles.css can lay them out ===== */
(function () {
  const match = location.pathname.match(/-(hose|specifications)(\.html)?$/);
  if (match) document.body.classList.add('page-' + match[1]);
})();

/* ===== Printing: the Print button and the printed layout (js/print.js and print.css) ===== */
(function () {
  // These pages already have their own Print button, and the admin page is not for paper
  if (document.body.classList.contains('admin') || document.querySelector('main.hs')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'print.css?v=1';
  const js = document.createElement('script');
  js.src = 'js/print.js?v=1';
  css.onload = () => document.body.append(js);
  document.head.append(css);
})();
