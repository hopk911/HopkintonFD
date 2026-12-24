(function () {
  const box = document.getElementById('doc-search');
  const sections = Array.from(document.querySelectorAll('.doc-section'));
  box.addEventListener('input', () => {
    const words = box.value.toLowerCase().split(/\s+/).filter(Boolean);
    let total = 0;
    sections.forEach(section => {
      let found = 0;
      section.querySelectorAll('li').forEach(item => {
        const text = item.textContent.toLowerCase();
        item.hidden = !words.every(w => text.includes(w));
        if (!item.hidden) found++;
      });
      section.hidden = !found;
      section.open = words.length > 0 && found > 0;
      total += found;
    });
    document.getElementById('doc-empty').hidden = total > 0;
  });
  document.querySelector('.doc-jump').addEventListener('click', e => {
    const link = e.target.closest('a');
    if (link) document.querySelector(link.getAttribute('href')).open = true;
  });
})();
