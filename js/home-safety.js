// Home Safety Visit checklist. Entries stay in this browser tab. Email opens the crew member's own mail app; this page sends nothing itself.
(function () {
  const form = document.getElementById('checklist');
  const boxes = [...form.querySelectorAll('input[type=checkbox]')];
  const fields = ['hs-date', 'hs-address', 'hs-comments'].map(id => document.getElementById(id));
  const KEY = 'home-safety-visit';
  const comments = fields[2];

  function count() {
    form.querySelectorAll('.hs-count').forEach(el => {
      const all = el.closest('section').querySelectorAll('input[type=checkbox]');
      const done = [...all].filter(b => b.checked).length;
      el.textContent = done + ' of ' + all.length;
      el.classList.toggle('done', done === all.length);
    });
  }
  function save() {
    count();
    try { sessionStorage.setItem(KEY, JSON.stringify({ b: boxes.map(b => b.checked), f: fields.map(f => f.value) })); } catch (_) {}
  }
  try { // survives a refresh, gone when the tab closes
    const old = JSON.parse(sessionStorage.getItem(KEY));
    if (old) {
      boxes.forEach((b, i) => { b.checked = !!old.b[i]; });
      fields.forEach((f, i) => { f.value = old.f[i] || ''; });
    }
  } catch (_) {}
  count();
  form.addEventListener('input', save);
  form.addEventListener('submit', e => e.preventDefault());
  // Show every line of the comments on paper
  window.addEventListener('beforeprint', () => { comments.style.height = 'auto'; comments.style.height = comments.scrollHeight + 4 + 'px'; });
  document.getElementById('hs-print').addEventListener('click', () => window.print());

  // Each section is one line when every item is checked, otherwise it lists what is not checked.
  // That says everything in the fewest words, because some mail apps cut off long messages.
  function report() {
    const [date, address, notes] = fields.map(f => f.value.trim());
    const day = date ? date.slice(5, 7) + '/' + date.slice(8, 10) + '/' + date.slice(0, 4) : '';
    const lines = ['HFD Home Safety Checklist', 'Date of inspection: ' + day, 'Address: ' + address, ''];
    form.querySelectorAll('section[id]').forEach(section => {
      const items = [...section.querySelectorAll('input[type=checkbox]')];
      const open = items.filter(b => !b.checked);
      const name = section.querySelector('h2').firstChild.textContent.trim().toUpperCase();
      lines.push(name + ': ' + (items.length - open.length) + ' of ' + items.length + ' checked');
      if (open.length) lines.push('Not checked:', ...open.map(b => '- ' + b.nextElementSibling.textContent));
      lines.push('');
    });
    lines.push('Comments: ' + (notes || 'None'));
    return { subject: ['Home safety visit', address, day].filter(Boolean).join(', '), body: lines.join('\n') };
  }
  const status = document.getElementById('hs-status');
  document.getElementById('hs-email').addEventListener('click', () => {
    const mail = report();
    status.textContent = 'Opening your email app. Add who it goes to, then send it.';
    // Copied too, for computers whose mail app opens blank or cuts the message short
    navigator.clipboard?.writeText(mail.body).then(() => {
      status.textContent += ' If the message is blank or cut short, paste it in. The checklist has been copied.';
    }, () => {});
    window.location.href = 'mailto:?subject=' + encodeURIComponent(mail.subject) + '&body=' + encodeURIComponent(mail.body.replace(/\r?\n/g, '\r\n'));
  });

  // Clear needs a second tap, so one stray tap cannot wipe a visit
  const clear = document.getElementById('hs-clear');
  let timer;
  const reset = () => { clearTimeout(timer); timer = 0; clear.textContent = 'Clear'; };
  clear.addEventListener('click', () => {
    if (!timer) { clear.textContent = 'Tap again to clear'; timer = setTimeout(reset, 4000); return; }
    reset();
    form.reset();
    status.textContent = '';
    try { sessionStorage.removeItem(KEY); } catch (_) {}
    count();
    window.scrollTo({ top: 0 });
  });
})();
