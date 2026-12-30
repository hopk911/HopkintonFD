// File of Life card. Nothing typed here is stored or sent by this site. Print, Email and Save all draw the
// same card, laid out like the department's printed card: front on the left, back on the right.
(function () {
  const form = document.getElementById('card');
  const status = document.getElementById('fl-status');
  const patch = document.getElementById('fl-patch');
  const sheet = document.getElementById('fl-sheet');
  const ruler = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' });
  const val = k => (form.elements[k].value || '').trim();
  const on = k => form.elements[k].checked;
  const names = pre => [...form.querySelectorAll('input[type=checkbox][name^="' + pre + '"]')].map(b => b.parentNode.textContent.trim());
  const CONDITIONS = names('m'), ALLERGIES = names('a');
  const NO_CONDITIONS = 0, DEMENTIA = 11, ALZHEIMERS = 12, HEPATITIS = 20, NO_ALLERGIES = 14;

  // The card's font has no emoji or non-Latin letters. Swap what has an equal, and report the rest.
  const plain = t => t.replace(/[‘’′]/g, "'").replace(/[“”″]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/\t/g, ' ').replace(/\r/g, '').normalize('NFC');
  const BAD = /[^\n\x20-\x7e\xa0-\xff]/g;

  // Card geometry in points. The card is 3.63 x 9 inches and folds into four 2.25 inch panels.
  const W = 261.4, H = 648, X0 = 44.6, Y0 = 60, PANEL = 162, PAD = 8, ROW = 15.2;

  function layout() {
    const ops = [], problems = [];
    const width = (t, size, bold) => { ruler.setFont('helvetica', bold ? 'bold' : 'normal'); ruler.setFontSize(size); return ruler.getTextWidth(t); };
    const text = (t, x, y, size, bold, align) => ops.push({ k: 't', t, x: align === 'center' ? x - width(t, size, bold) / 2 : x, y, size, bold: !!bold });
    const line = (x1, y1, x2, y2, w, dash) => ops.push({ k: 'l', x1, y1, x2, y2, w: w || 0.6, dash });
    const box = (x, y, checked) => {
      ops.push({ k: 'r', x, y, s: 6.6 });
      if (checked) { line(x + 1.2, y + 1.2, x + 5.4, y + 5.4, 1.3); line(x + 5.4, y + 1.2, x + 1.2, y + 5.4, 1.3); }
    };
    const clean = (t, name) => {
      const p = plain(t);
      if (p.replace(BAD, '') !== p) problems.push(name + ' has letters or symbols the card cannot print.');
      return p.replace(BAD, '');
    };
    const wrap = (t, size, w) => { ruler.setFont('helvetica', 'normal'); ruler.setFontSize(size); return ruler.splitTextToSize(t, w); };
    // Fits an entry in its space: smaller type first, then two lines. Says so when it still does not fit.
    const entry = (raw, name, x, w, bottom, h) => {
      const t = clean(raw, name);
      if (!t) return;
      for (let s = 8.5; s >= 6; s -= 0.5) if (width(t, s) <= w) { text(t, x, bottom - 4, s); return; }
      for (let s = 6.5; s >= 6; s -= 0.5) {
        const lines = wrap(t, s, w);
        if (lines.length <= 2 && lines.every(l => width(l, s) <= w + 0.5) && h >= 14) { lines.forEach((l, i) => text(l, x, bottom - 9 + i * 6.8, s)); return; }
      }
      problems.push(name + ' is too long for the card.');
    };
    // One ruled row: label, entry, line underneath
    const field = (label, raw, name, x, w, bottom, o) => {
      o = o || {};
      const size = o.size || 7.2;
      let lw;
      if (o.top) { text(o.top, x, bottom - 8.6, 6.2); text(label, x, bottom - 2.6, 6.2); lw = Math.max(width(o.top, 6.2), width(label, 6.2)); }
      else { text(label, x, bottom - 4, size, o.bold); lw = width(label, size, o.bold); }
      entry(raw, name, x + lw + 3, w - lw - 5, bottom, ROW);
    };

    // Front
    let L = X0 + PAD, R = X0 + W - PAD, M = X0 + W / 2;
    const rule = y => line(L, y, R, y);
    const full = R - L, half = 128;
    text('KEEP INFORMATION UP TO DATE', M, Y0 + 151, 11, true, 'center');

    let y = Y0 + PANEL + 5;
    rule(y); y += ROW;
    field('Name:', val('name'), 'Name', L, full - 26, y);
    text('Sex:', R - 21, y - 8.6, 6.8);
    text('M', R - 20, y - 2, 6.8); text('F', R - 8, y - 2, 6.8);
    if (val('sex')) ops.push({ k: 'c', x: val('sex') === 'M' ? R - 17.2 : R - 5.9, y: y - 4.3, r: 4.3 });
    rule(y); y += ROW;
    field('Address:', val('addr'), 'Address', L, full, y); rule(y); y += ROW;
    const dob = val('dob').split('-');
    field('Date of Birth:', dob.length === 3 ? dob[1] + ' / ' + dob[2] + ' / ' + dob[0] : '', 'Date of birth', L + 140, full - 140, y);
    if (dob.length !== 3) { text('/', L + 200, y - 4, 7.2); text('/', L + 220, y - 4, 7.2); }
    rule(y); y += 13;
    text('EMERGENCY CONTACTS', M, y - 3, 10, true, 'center'); rule(y); y += ROW;
    [1, 2].forEach(n => {
      const who = 'Contact ' + n;
      field('Name:', val('c' + n + 'name'), who + ' name', L, half, y);
      field('Phone #:', val('c' + n + 'home'), who + ' home phone', L + half + 3, full - half - 3, y, { top: 'Home' }); rule(y); y += ROW;
      field('Address:', val('c' + n + 'addr'), who + ' address', L, full, y); rule(y); y += ROW;
      field('Relation:', val('c' + n + 'rel'), who + ' relation', L, half, y);
      field('Phone #:', val('c' + n + 'work'), who + ' work phone', L + half + 3, full - half - 3, y, { top: 'Work' }); rule(y); y += ROW;
    });

    y = Y0 + 2 * PANEL + 4;
    rule(y); y += 13;
    text('MEDICAL DATA', M, y - 3, 10, true, 'center'); rule(y); y += ROW;
    field('Last Updated: Mo.', val('mo'), 'Last updated month', L, 104, y, { size: 8.6, bold: true });
    field('Yr.', val('yr'), 'Last updated year', L + 112, 44, y, { size: 8.6, bold: true });
    field('Blood Type:', val('blood'), 'Blood type', L + 158, full - 158, y); rule(y); y += ROW;
    field('Doctor:', val('doc'), 'Doctor', L, 133, y);
    field('Phone #:', val('docph'), 'Doctor phone', L + 136, full - 136, y); rule(y); y += ROW;
    field('Preferred Hospital:', val('hosp'), 'Preferred hospital', L, full, y); rule(y); y += ROW;
    text('Use pencil for ease in making changes.', M, y - 4, 7.6, false, 'center'); rule(y); y += ROW;
    text('Special Conditions/Remarks:', L, y - 4, 7.8, true); rule(y);
    remarks(y);
    for (let i = 0; i < 4; i++) { y += ROW; rule(y); }

    function remarks(top) {
      const t = clean(form.elements.remarks.value.trim(), 'Special conditions/remarks');
      if (!t) return;
      for (const [s, max, pitch] of [[8.5, 4, ROW], [8, 4, ROW], [7.5, 4, ROW], [7, 8, ROW / 2], [6.5, 8, ROW / 2], [6, 8, ROW / 2]]) {
        const lines = wrap(t, s, full - 4);
        if (lines.length <= max) { lines.forEach((l, i) => text(l, L + 2, top + pitch * (i + 1) - (pitch === ROW ? 4 : 1.8), s)); return; }
      }
      problems.push('Special conditions/remarks is too long for the card.');
    }

    const c1 = 117, c2 = 175; // column lines in the medication table
    const meds = (top, from, count, h) => {
      let b = top + 14;
      line(L, top, R, top);
      text('Medication', L + c1 / 2, b - 4, 8, true, 'center');
      text('Dosage', L + (c1 + c2) / 2, b - 4, 8, true, 'center');
      text('Frequency', L + (c2 + full) / 2, b - 4, 8, true, 'center');
      line(L, b, R, b);
      for (let i = from; i < from + count; i++) {
        b += h;
        entry(val('med' + i), 'Medication ' + i, L + 2, c1 - 4, b, h);
        entry(val('dose' + i), 'Dosage ' + i, L + c1 + 2, c2 - c1 - 4, b, h);
        entry(val('freq' + i), 'Frequency ' + i, L + c2 + 2, full - c2 - 4, b, h);
        line(L, b, R, b);
      }
      line(L + c1, top, L + c1, b); line(L + c2, top, L + c2, b);
      return b;
    };
    y = meds(Y0 + 3 * PANEL + 3, 1, 8, 15);
    text('SEE BACK OF CARD FOR ADDITIONAL INFORMATION', L + 2, y + 8.5, 6.8, true);
    text('\xae  FILE OF LIFE', L + 6, y + 17, 6.8, true);

    // Back
    L += W; R += W; M += W;
    y = Y0 + 11;
    text('Use pencil for ease in making changes', L + 2, y - 2, 7.2);
    y = meds(y + 1, 9, 6, 15) + ROW;
    text('Recent Surgery:', L, y - 4, 8.8, true);
    text('Date:', L + 190, y - 4, 8.8, true);
    const sx = [L + 70, L + 2, L + 2], dx = [L + 214, L + 190, L + 190];
    for (let i = 0; i < 3; i++) {
      entry(val('surg' + (i + 1)), 'Surgery ' + (i + 1), sx[i], L + 186 - sx[i], y, ROW);
      entry(val('surgd' + (i + 1)), 'Surgery date ' + (i + 1), dx[i], R - dx[i], y, ROW);
      rule(y); y += ROW;
    }
    field('Religion:', val('relig'), 'Religion', L, full, y); rule(y); y += ROW;
    field('Living Will on file at:', val('will'), 'Living Will on file at', L, full, y); rule(y); y += ROW;
    field('Health Care Proxy on file at:', val('proxy'), 'Health Care Proxy on file at', L, full, y); rule(y);
    y += 10;
    text('Do you have an EMS-NO CPR Directive or a DNR form?', L, y, 7.8, true);
    y += 12;
    text('YES', L, y, 7.8, true); box(L + 19, y - 6, val('dnr') === 'Y');
    text('NO', L + 42, y, 7.8, true); box(L + 57, y - 6, val('dnr') === 'N');
    text('Where is it located?', L + 82, y, 7.8, true);
    y += ROW + 1;
    entry(val('dnrloc'), 'DNR location', L + 2, full - 4, y, ROW); rule(y);
    y += 12;
    text('MEDICAL CONDITIONS', M, y - 2.5, 10, true, 'center'); rule(y);
    y += 8.5;
    text('Check all that exist', M, y - 1, 7.2, false, 'center');

    const P = 10.1; // checklist row height
    const tick = (label, checked, x, base) => { box(x, base - 6, checked); text(label, x + 14, base, 7.2); };
    const top = y + 8;
    let a = top;
    for (let i = 0; i < 18; i++) {
      if (i === ALZHEIMERS) continue;
      if (i === DEMENTIA) {
        tick('Dementia', on('m11') || on('m12'), L + 2, a); box(L + 48, a - 6, on('m11'));
        text("Alzheimer's", L + 60, a, 7.2); box(L + 98, a - 6, on('m12'));
      } else tick(CONDITIONS[i], on('m' + i), L + 2, a);
      a += P;
    }
    let b = top;
    for (let i = 18; i < CONDITIONS.length; i++) {
      if (i === HEPATITIS) {
        tick('Hepatitis-Type [', on('m20'), L + 132, b); text(']', R - 5, b, 7.2);
        entry(val('heptype'), 'Hepatitis type', L + 200, R - L - 208, b + 4, 0);
      } else tick(CONDITIONS[i], on('m' + i), L + 132, b);
      b += P;
    }
    tick('Other:', !!val('mother'), L + 2, a + 1);
    entry(val('mother'), 'Other medical condition', L + 40, full - 42, a + 5, ROW);
    line(L + 38, a + 3.5, R, a + 3.5);
    y = a + 14.5;
    text('ALLERGIES', M, y, 10, true, 'center');
    y += 10;
    ALLERGIES.forEach((n, i) => tick(n, on('a' + i), L + 2 + Math.floor(i / 5) * 78, y + (i % 5) * P));
    y += 5 * P + 2;
    tick('Environmental:', !!val('aenv'), L + 2, y); entry(val('aenv'), 'Environmental allergy', L + 67, full - 69, y + 4, ROW); line(L + 65, y + 2.5, R, y + 2.5);
    y += 13.5;
    tick('Other:', !!val('aother'), L + 2, y); entry(val('aother'), 'Other allergy', L + 40, full - 42, y + 4, ROW);
    y += 3.5; rule(y); y += 12;
    text('MEDICAL INSURANCE', M, y - 2.5, 10, true, 'center'); rule(y);
    [['Med Ins Co:', 'ins1', 'Med Ins Co'], ['Policy #:', 'pol1', 'Policy #'], ['Other Med Ins Co:', 'ins2', 'Other Med Ins Co'], ['Policy #:', 'pol2', 'Other policy #']].forEach(r => { y += 13.4; field(r[0], val(r[1]), r[2], L, full, y); rule(y); });
    y += 13.4;
    field('Medicaid #:', val('caid'), 'Medicaid #', L, 122, y); field('Medicare #:', val('care'), 'Medicare #', L + 124, full - 124, y); rule(y);

    // Cut line, center fold and fold marks
    text('Cut along the outside line. Fold down the middle, then fold at the marks to fit the sleeve.', X0 + W, Y0 - 16, 8, false, 'center');
    [[X0, Y0, X0 + 2 * W, Y0], [X0, Y0 + H, X0 + 2 * W, Y0 + H], [X0, Y0, X0, Y0 + H], [X0 + 2 * W, Y0, X0 + 2 * W, Y0 + H]].forEach(s => line(...s, 0.8));
    line(X0 + W, Y0, X0 + W, Y0 + H, 0.5, true);
    for (let i = 1; i < 4; i++) { line(X0 - 9, Y0 + i * PANEL, X0 - 2, Y0 + i * PANEL); line(X0 + 2 * W + 2, Y0 + i * PANEL, X0 + 2 * W + 9, Y0 + i * PANEL); }

    // Contradictions a crew could not sort out on scene
    if (on('m' + NO_CONDITIONS) && (CONDITIONS.some((_, i) => i !== NO_CONDITIONS && on('m' + i)) || val('mother'))) problems.push('"No known medical conditions" is checked along with a condition.');
    if (on('a' + NO_ALLERGIES) && (ALLERGIES.some((_, i) => i !== NO_ALLERGIES && on('a' + i)) || val('aenv') || val('aother'))) problems.push('"No Known Allergies" is checked along with an allergy.');
    if (form.elements.dob.validity.badInput) problems.push('Date of birth is not complete.');
    return { ops, problems };
  }

  const NS = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const PH = 118, PW = PH * 718 / 900, PX = X0 + (W - PW) / 2, PY = Y0 + 14;

  // Keep the patch in memory, so making a card needs nothing more from the network
  let picture = patch;
  const photo = node('image', { x: PX, y: PY, width: PW, height: PH });
  const keep = () => {
    const c = document.createElement('canvas');
    c.width = patch.naturalWidth; c.height = patch.naturalHeight;
    c.getContext('2d').drawImage(patch, 0, 0);
    picture = c.toDataURL('image/jpeg', 0.92);
    photo.setAttribute('href', picture);
  };
  if (patch.complete && patch.naturalWidth) keep(); else patch.addEventListener('load', keep);

  function makePdf(ops) {
    const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' });
    doc.setProperties({ title: 'File of Life' });
    doc.addImage(picture, 'JPEG', PX, PY, PW, PH);
    doc.setTextColor(0, 0, 0); doc.setDrawColor(0, 0, 0);
    ops.forEach(o => {
      if (o.k === 't') { doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size); doc.text(o.t, o.x, o.y); return; }
      doc.setLineWidth(o.w || 0.6);
      if (o.k === 'l') { doc.setLineDashPattern(o.dash ? [3, 3] : [], 0); doc.line(o.x1, o.y1, o.x2, o.y2); doc.setLineDashPattern([], 0); }
      if (o.k === 'r') doc.rect(o.x, o.y, o.s, o.s);
      if (o.k === 'c') doc.circle(o.x, o.y, o.r);
    });
    return new File([doc.output('blob')], 'file-of-life.pdf', { type: 'application/pdf' });
  }

  // The printed sheet is the same card drawn on the page
  const svg = node('svg', { viewBox: '36 28 540 691.2' });
  svg.append(photo);
  const layer = node('g', { 'font-family': 'Helvetica, Arial, sans-serif', stroke: '#000', fill: 'none' });
  svg.append(layer);
  sheet.append(svg);
  function draw(ops) {
    layer.replaceChildren(...ops.map(o => {
      if (o.k === 't') { const n = node('text', { x: o.x, y: o.y, 'font-size': o.size, 'font-weight': o.bold ? 700 : 400, stroke: 'none', fill: '#000' }); n.textContent = o.t; return n; }
      if (o.k === 'l') return node('line', { x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2, 'stroke-width': o.w, 'stroke-dasharray': o.dash ? '3 3' : 'none' });
      if (o.k === 'r') return node('rect', { x: o.x, y: o.y, width: o.s, height: o.s, 'stroke-width': 0.6 });
      return node('circle', { cx: o.x, cy: o.y, r: o.r, 'stroke-width': 0.6 });
    }));
  }
  window.addEventListener('beforeprint', () => draw(layout().ops));

  // Nothing comes out with an entry missing: list what needs fixing instead
  function ready() {
    const { ops, problems } = layout();
    if (!problems.length) { status.textContent = ''; return ops; }
    const list = document.createElement('ul');
    problems.forEach(p => { const li = document.createElement('li'); li.textContent = p; list.append(li); });
    status.replaceChildren('Fix these first, then try again:', list);
    return null;
  }

  let unsaved = false;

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
    try { await navigator.share(share); unsaved = false; } catch (e) {
      showLink(file, e.name === 'AbortError' ? 'Menu closed.' : 'The menu could not open.');
    }
  }
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    unsaved = true;
    if (e.target.name === 'heptype' && e.target.value.trim()) form.elements['m' + HEPATITIS].checked = true;
  });
  window.addEventListener('beforeunload', e => { if (unsaved) e.preventDefault(); });
  window.addEventListener('pageshow', e => { if (e.persisted) { form.reset(); unsaved = false; } });

  document.getElementById('fl-print').addEventListener('click', () => {
    const ops = ready();
    if (!ops) return;
    if (ios) { const file = pdf(); if (file) shareMenu(file); return; }
    draw(ops);
    if (matchMedia('(pointer: coarse)').matches) { const file = pdf(); if (file) showLink(file, 'If the print screen does not open, use this:'); }
    unsaved = false;
    window.print();
  });

  function download(file) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    unsaved = false;
  }
  function pdf() {
    const ops = ready();
    if (!ops) return null;
    try { return makePdf(ops); } catch (e) {
      console.error(e);
      status.textContent = 'The PDF could not be made. Use Print instead.';
      return null;
    }
  }
  document.getElementById('fl-save').addEventListener('click', () => {
    const file = pdf();
    if (!file) return;
    if (ios) { shareMenu(file); return; }
    download(file);
    status.textContent = 'Saved in your downloads as ' + file.name + '.';
  });

  // Computers: a web page cannot attach a file to an email, so save it and open a message to attach it to
  function downloadAndMail(file) {
    download(file);
    status.textContent = 'The PDF is saved in your downloads as ' + file.name + '. Attach it to the email, add who it goes to, then send it.';
    setTimeout(() => { window.location.href = 'mailto:?subject=' + encodeURIComponent('File of Life') + '&body=' + encodeURIComponent('The File of Life card is attached.'); }, 600);
  }
  document.getElementById('fl-email').addEventListener('click', async () => {
    const file = pdf();
    if (!file) return;
    // Phones and tablets: the share menu attaches the PDF for you
    const share = { files: [file], title: 'File of Life' };
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare(share)) {
      status.textContent = 'Choose your email app, add who it goes to, then send it. The PDF is already attached.';
      try { await navigator.share(share); unsaved = false; } catch (e) {
        if (e.name === 'AbortError') status.textContent = 'Not sent. Tap Email to try again.';
        else downloadAndMail(file);
      }
      return;
    }
    downloadAndMail(file);
  });

  // Clear needs a second tap, so one stray tap cannot wipe a card
  const clear = document.getElementById('fl-clear');
  let timer;
  const reset = () => { clearTimeout(timer); timer = 0; clear.textContent = 'Clear'; };
  clear.addEventListener('click', () => {
    if (!timer) { clear.textContent = 'Tap again to clear'; timer = setTimeout(reset, 4000); return; }
    reset();
    form.reset();
    layer.replaceChildren();
    status.textContent = '';
    unsaved = false;
    window.scrollTo({ top: 0 });
  });
})();
