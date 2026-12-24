// Foam run time estimate: concentrate used per minute = flow (GPM) x percentage
(function () {
  const flow = document.getElementById('foam-flow');
  const pct = document.getElementById('foam-pct');
  const out = document.getElementById('foam-out');
  const water = document.getElementById('foam-water');
  if (!flow || !pct || !out) return;
  const FOAM = 20, WATER = 730;
  const minutes = m => m < 10 ? m.toFixed(1) : Math.floor(m);
  function update() {
    const gpm = Number(flow.value), p = Number(pct.value);
    water.textContent = 'about ' + minutes(WATER / gpm) + ' minutes';
    if (!(p > 0 && p <= 10)) {
      out.textContent = 'Enter a percentage to see how long the foam lasts.';
      return;
    }
    const used = gpm * p / 100;
    out.textContent = 'About ' + minutes(FOAM / used) + ' minutes of foam, using ' + used.toFixed(1) + ' gallons a minute.';
  }
  flow.addEventListener('change', update);
  pct.addEventListener('input', update);
  update();
})();
