// Mass Pike and I-495 maps. Road lines and mile markers come from data/highway-maps.json.
(function () {
  const el = document.getElementById('map');
  const page = el.dataset.road;               // "pike" or "495"
  const PIKE = page === 'pike';
  const KEY = JSON.parse(document.getElementById('key-points').textContent);
  const esc = v => String(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  Promise.all([
    HFD.whenDOMReady().then(() => HFD.whenLeafletReady()),
    fetch('data/highway-maps.json?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  ]).then(([, d]) => draw(d)).catch(err => {
    console.error(err);
    el.innerHTML = '<p style="padding:20px">The map could not load. Check your connection and reload the page. The mile marker list below still works.</p>';
  });

  function draw(d) {
    const map = L.map(el, { zoomSnap: 0.5 });
    const popup = () => ({ maxWidth: Math.min(300, map.getSize().x - 64), minWidth: 50, maxHeight: map.getSize().y - 80 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, opacity: 0.6, attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
    const line = (pts, color, weight, more) => L.polyline(pts, Object.assign({ color, weight, lineJoin: 'round' }, more));
    const tip = (layer, html) => layer.bindPopup(html, popup());

    // ----- Roads -----
    Object.entries(d.main).forEach(([name, pts]) => {
      line(pts, '#fff', 7).addTo(map);
      tip(line(pts, '#475569', 4).addTo(map), '<b>' + esc(name) + '</b>');
    });
    d.ramps.forEach(r => line(r.line, '#fff', 6).addTo(map));
    d.ramps.forEach(r => tip(line(r.line, '#0f766e', 3.5).addTo(map),
      '<b>' + esc(r.name) + '</b><br>Exit ' + esc(r.exit) + ', leaves near mile ' + r.leaves.toFixed(1) + '<br>Open as of ' + esc(AS_OF)));
    d.construction.forEach(pts => tip(line(pts, '#b45309', 3.5, { dashArray: '3 7' }).addTo(map),
      '<b>New ramp under construction</b><br>Not open as of ' + esc(AS_OF)));

    const overlays = {};
    let bounds;
    if (PIKE) {
      // Crew routes that share a road are drawn wide under narrow so both show
      const wide = { red: 11, orange: 11, purple: 7, green: 5, blue: 5 };
      ['red', 'orange', 'purple', 'green', 'blue'].forEach(id => {
        const r = d.routes.find(x => x.id === id);
        overlays['<span class="hw-key" style="background:' + r.color + '"></span>' + esc(r.name)] =
          tip(line(r.line, r.color, wide[id], { opacity: 0.8 }), '<b>' + esc(r.name) + '</b>').addTo(map);
      });
      bounds = L.latLngBounds([[42.240, -71.598], [42.283, -71.512]]);
    } else {
      const split = 42.2141;                  // West Main Street
      const north = 42.2672;                  // the Pike
      const south = 42.1650;                  // Route 85
      const nb = d.main['I-495 NB'], sb = d.main['I-495 SB'];
      const at = (pts, lat) => {             // the point where a road crosses a latitude
        for (let i = 1; i < pts.length; i++) {
          const [p, q] = [pts[i - 1], pts[i]];
          if ((p[0] - lat) * (q[0] - lat) <= 0 && p[0] !== q[0]) return [lat, p[1] + (q[1] - p[1]) * (lat - p[0]) / (q[0] - p[0])];
        }
      };
      const cut = (pts, a, b) => {
        const inside = pts.filter(p => p[0] > a && p[0] < b), up = pts[0][0] < pts[pts.length - 1][0];
        return [at(pts, up ? a : b), ...inside, at(pts, up ? b : a)];
      };
      [[1, 'northbound, West Main Street to the Mass Pike', cut(nb, split, north), '#ef4136', 'right', 42.2335],
       [2, 'southbound, Mass Pike to West Main Street', cut(sb, split, north), '#3d53a4', 'left', 42.2335],
       [3, 'southbound, West Main Street to Route 85 in Milford', cut(sb, south, split), '#8e24aa', 'left', 42.1840],
       [4, 'northbound, Route 85 in Milford to West Main Street', cut(nb, south, split), '#3fae49', 'right', 42.1815]
      ].forEach(([n, text, pts, color, side, labelAt]) => {
        const s = line(pts, color, 6).addTo(map);
        tip(s, '<b>Section ' + n + '</b><br>I-495 ' + esc(text));
        L.tooltip({ permanent: true, direction: side, offset: [side === 'right' ? 12 : -12, 0], className: 'hw-section hw-s' + n })
          .setLatLng(at(pts, labelAt)).setContent('Section ' + n).addTo(map);
      });
      const badges = L.layerGroup();
      map.on('zoomend', () => map.getZoom() >= 14 ? badges.addTo(map) : badges.remove());
      d.exit50.forEach(pts => tip(line(pts, '#0f766e', 3.5).addTo(map), '<b>Exit 50 ramps</b><br>Route 85, Milford'));
      d.exit54.forEach(r => {
        tip(line(r.line, r.color, 5).addTo(map), '<b>Ramp ' + r.n + '</b><br>' + esc(r.name));
        const mid = r.line[Math.round((r.line.length - 1) * { 1: 0.5, 2: 0.6, 3: 0.35, 4: 0.9, 5: 0.25, 6: 0.55, 7: 0.3, 8: 0.85 }[r.n])];
        tip(L.marker(mid, { icon: L.divIcon({ className: 'hw-ramp', html: '<span style="background:' + r.color + '">' + r.n + '</span>', iconSize: [24, 24] }) }).addTo(badges),
          '<b>Ramp ' + r.n + '</b><br>' + esc(r.name));
      });
      bounds = L.latLngBounds([[42.163, -71.575], [42.270, -71.500]]);
    }

    // ----- Key points -----
    KEY.forEach((k, i) => {
      k.marker = tip(L.marker(k.at, { zIndexOffset: 1000, icon: L.divIcon({ className: 'hw-key-pin' + (k.side === 'left' ? ' hw-left' : ''), html: '<b>' + esc(k.mile) + '</b>', iconSize: [0, 0] }) }).addTo(map),
        '<b>Mile ' + esc(k.mile) + '</b><br>' + esc(k.name));
    });

    // ----- Mile markers: more of them appear as you zoom in -----
    const dirs = Object.entries(d.markers).filter(([r]) => r.startsWith(PIKE ? 'I90' : 'I495'));
    const miles = L.layerGroup().addTo(map);
    function showMiles() {
      const z = map.getZoom(), step = z >= 15 ? 1 : z >= 13.5 ? 5 : 10, box = map.getBounds().pad(0.2);
      miles.clearLayers();
      dirs.forEach(([road, list], side) => {
        if (step > 1 && side) return;         // one label for both directions until zoomed in
        list.forEach(([m, lat, lon, town]) => {
          if (Math.round(m * 10) % step || !box.contains([lat, lon])) return;
          const left = /WB|SB/.test(road), room = step === 10 ? 0.45 : step === 5 ? 0.3 : 0.05;
          if (KEY.some(k => Math.abs(parseFloat(k.mile) - m) < room && (step > 1 || (k.side === 'left') === left))) return;
          tip(L.marker([lat, lon], { icon: L.divIcon({ className: 'hw-mile' + (left ? ' hw-left' : ''), html: '<i></i><b>' + m.toFixed(1) + '</b>', iconSize: [0, 0] }) }).addTo(miles),
            '<b>' + esc(road.replace('I', 'I-')) + ', mile ' + m.toFixed(1) + '</b><br>' + esc(town) + '<br>' + lat.toFixed(5) + ', ' + lon.toFixed(5));
        });
      });
    }
    map.on('moveend zoomend', showMiles);

    if (PIKE) L.control.layers(null, overlays, { collapsed: true }).addTo(map);
    L.control.scale({ metric: false }).addTo(map);
    map.fitBounds(bounds, { paddingTopLeft: [46, 24], paddingBottomRight: [20, 24] });
    window.hfdHighwayMap = map;

    // ----- Find a mile marker -----
    let found = [];
    const note = document.getElementById('mile-note');
    document.getElementById('mile-form').addEventListener('submit', e => {
      e.preventDefault();
      const want = parseFloat(document.getElementById('mile-input').value);
      found.forEach(x => x.remove()); found = [];
      const hits = dirs.map(([road, list]) => [road, list.find(x => Math.abs(x[0] - want) < 0.051)]).filter(x => x[1]);
      const all = dirs[0][1];
      if (!hits.length) { note.textContent = 'No marker on this map for that mile. It covers mile ' + all[0][0].toFixed(1) + ' to ' + all[all.length - 1][0].toFixed(1) + '.'; return; }
      found = hits.map(([, x]) => L.circleMarker([x[1], x[2]], { radius: 13, color: '#dc2626', weight: 4, fill: false }).addTo(map));
      map.setView([hits[0][1][1], hits[0][1][2]], 16);
      note.textContent = hits.map(([road, x]) => road.replace('I', 'I-') + ' ' + x[0].toFixed(1) + ': ' + x[3] + ', ' + x[1].toFixed(5) + ', ' + x[2].toFixed(5)).join('  •  ');
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    document.querySelector('[data-whole]').addEventListener('click', () => map.fitBounds(bounds, { paddingTopLeft: [46, 24], paddingBottomRight: [20, 24] }));
    document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
      const [lat, lon, z] = b.dataset.zoom.split(',').map(Number);
      map.setView([lat, lon], z);
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }));
  }
  const AS_OF = el.dataset.asOf;

  // Dated notices drop off by themselves once they are over
  document.querySelectorAll('[data-until]').forEach(n => { if (Date.now() > Date.parse(n.dataset.until)) n.remove(); });
})();
