// Home Safety Visit checklist. Entries stay in this browser tab. Email makes a PDF and hands it to the
// crew member's own mail app; this page sends nothing itself.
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

  // Builds the completed checklist as a PDF, laid out like the printed page
  function buildPdf() {
    const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' });
    const L = 40, R = 572, BOTTOM = 748;
    const RED = [179, 20, 27], INK = [23, 25, 29], GRAY = [85, 91, 102];
    // The built-in PDF font has no emoji or unusual characters, so swap or drop them
    const plain = t => t.replace(/[‘’′]/g, "'").replace(/[“”″]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/\t/g, ' ').normalize('NFC').replace(/[^\n\x20-\x7e\xa0-\xff]/g, '');
    let y = 0;
    const font = (size, bold, color) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...color); };
    const room = h => { if (y + h > BOTTOM) { doc.addPage(); y = 44; } };
    const wrap = (text, width) => doc.splitTextToSize(plain(text), width);

    font(18, true, INK);
    doc.text('Home Safety Visit', 306, 56, { align: 'center' });
    y = 82;

    const box = (label, value, x, w) => {
      font(9, true, INK);
      doc.text(label, x, y);
      font(11, false, INK);
      const lines = wrap(value, w - 16);
      const h = Math.max(1, lines.length) * 14 + 12;
      doc.setDrawColor(138, 144, 154).setLineWidth(0.8).roundedRect(x, y + 6, w, h, 5, 5);
      doc.text(lines, x + 8, y + 21, { lineHeightFactor: 14 / 11 });
      return h;
    };
    y += Math.max(box('Date of inspection', usDate(), L, 130), box('Address', fields[1].value.trim(), L + 142, R - L - 142)) + 28;

    const heading = (name, count) => {
      font(12, true, INK);
      doc.text(name, L, y);
      if (count) { font(9, true, GRAY); doc.text(count, R, y, { align: 'right' }); }
      doc.setDrawColor(...RED).setLineWidth(1.8).line(L, y + 6, R, y + 6);
      y += 20;
    };

    form.querySelectorAll('section[id]').forEach(section => {
      const items = [...section.querySelectorAll('label')];
      const note = section.querySelector('.hs-note');
      room(note ? 70 : 54);
      heading(section.querySelector('h2').firstChild.textContent.trim(), section.querySelector('.hs-count').textContent);
      if (note) { font(9, false, GRAY); doc.text(plain(note.textContent), L, y); y += 15; }
      items.forEach(label => {
        font(9.5, false, INK);
        const lines = wrap(label.textContent.trim(), R - L - 20);
        room(lines.length * 12 + 3);
        font(9.5, false, INK);
        if (label.querySelector('input').checked) {
          doc.setFillColor(...RED).setDrawColor(...RED).setLineWidth(0.8).roundedRect(L, y - 8, 10, 10, 1.5, 1.5, 'FD');
          doc.setDrawColor(255, 255, 255).setLineWidth(1.5).line(L + 2.2, y - 3, L + 4.3, y - 0.8).line(L + 4.3, y - 0.8, L + 8, y - 5.8);
        } else {
          doc.setDrawColor(110, 116, 126).setLineWidth(0.8).roundedRect(L, y - 8, 10, 10, 1.5, 1.5);
        }
        doc.text(lines, L + 18, y, { lineHeightFactor: 12 / 9.5 });
        y += lines.length * 12 + 3;
      });
      y += 8;
    });

    room(54);
    heading('Comments');
    font(10.5, false, INK);
    wrap(comments.value.trim() || 'None', R - L).forEach(line => { room(14); font(10.5, false, INK); doc.text(line, L, y); y += 14; });

    y += 8;
    font(8, false, GRAY);
    const credit = wrap(document.querySelector('.hs .sp-credit').textContent, R - L);
    room(credit.length * 10);
    font(8, false, GRAY);
    doc.text(credit, L, y, { lineHeightFactor: 1.25 });
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      font(8, false, GRAY);
      doc.text('Page ' + i + ' of ' + pages, R, 772, { align: 'right' });
    }
    return doc.output('blob');
  }

  function usDate() {
    const d = fields[0].value;
    return d ? d.slice(5, 7) + '/' + d.slice(8, 10) + '/' + d.slice(0, 4) : '';
  }
  const status = document.getElementById('hs-status');

  // window.print() does nothing in some iPhone views (home screen icon, links opened inside other apps), so
  // iPhones and iPads get the PDF in the share menu, which has Print and Save to Files.
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  let link;
  function showLink(file, text) {
    if (link) URL.revokeObjectURL(link.href);
    link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.target = '_blank';
    link.textContent = 'Open the PDF';
    status.replaceChildren(text + ' ', link);
  }
  async function shareMenu(file) {
    const share = { files: [file] };
    if (!(navigator.canShare && navigator.canShare(share))) { showLink(file, 'Your PDF is ready.'); return; }
    status.textContent = 'In the menu, choose Print or Save to Files.';
    try { await navigator.share(share); } catch (e) {
      showLink(file, e.name === 'AbortError' ? 'Menu closed.' : 'The menu could not open.');
    }
  }

  document.getElementById('hs-print').addEventListener('click', () => {
    if (!ios && !matchMedia('(pointer: coarse)').matches) { window.print(); return; }
    let file;
    try { file = makeFile(); } catch (e) { console.error(e); window.print(); return; }
    if (ios) { shareMenu(file); return; }
    showLink(file, 'If the print screen does not open, use this:');
    window.print();
  });
  function makeFile() {
    const name = ['home-safety-visit', fields[1].value.trim(), fields[0].value].filter(Boolean).join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) + '.pdf';
    return new File([buildPdf()], name, { type: 'application/pdf' });
  }

  // Computers: a web page cannot attach a file to an email, so save it and open a message to attach it to
  function downloadAndMail(file, subject) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    status.textContent = 'The PDF is saved in your downloads as ' + file.name + '. Attach it to the email, add who it goes to, then send it.';
    setTimeout(() => { window.location.href = 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent('The completed home safety checklist is attached.'); }, 600);
  }

  document.getElementById('hs-email').addEventListener('click', async () => {
    const address = fields[1].value.trim();
    const subject = ['Home safety visit', address, usDate()].filter(Boolean).join(', ');
    let file;
    try {
      file = makeFile();
    } catch (e) {
      console.error(e);
      status.textContent = 'The PDF could not be made. Use Print or save as PDF, then attach that file to an email.';
      return;
    }
    // Phones and tablets: the share menu attaches the PDF for you
    const share = { files: [file], title: subject };
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare(share)) {
      status.textContent = 'Choose your email app, add who it goes to, then send it. The PDF is already attached.';
      try { await navigator.share(share); } catch (e) {
        if (e.name === 'AbortError') status.textContent = 'Not sent. Tap Email checklist to try again.';
        else downloadAndMail(file, subject);
      }
      return;
    }
    downloadAndMail(file, subject);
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
