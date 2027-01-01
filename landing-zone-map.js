
/* === HFD Leaflet guard: run page script only after Leaflet + DOM are ready (mobile-safe) === */
;(function(){
  function whenLeafletReady(fn){
    var tries = 0;
    (function tick(){
      if (window.L && typeof L.map === 'function'){
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, {once:true});
        else fn();
        return;
      }
      if (++tries > 400){ console.warn('[HFD] Leaflet not ready'); return; }
      setTimeout(tick, 25);
    })();
  }
  whenLeafletReady(function(){
// === HFD mobile-safe Leaflet guard (JS-only, no layout changes) ===
(function(){
  function domReady(cb){
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cb, {once:true});
    else cb();
  }
  function afterLeaflet(run){
    var tries = 0;
    function tick(){
      if (window.L && typeof L.map === 'function'){ domReady(run); return; }
      if (++tries > 400){ console.warn('[HFD] Leaflet not ready'); return; }
      setTimeout(tick, 25);
    }
    tick();
  }
  afterLeaflet(function(){

// === HFD: Leaflet-ready page-local guard (JS-only) ===
(function(){
  function waitForLeaflet(run){
    if (window.L && typeof L.map === 'function'){ run(); return; }
    var tries = 0, t = setInterval(function(){
      if (window.L && typeof L.map === 'function'){ clearInterval(t); run(); }
      else if (++tries > 400){ clearInterval(t); console.warn('[HFD] Leaflet not ready'); }
    }, 25);
  }
  waitForLeaflet(function(){
    // Expose created Leaflet map as window.map (safe shim)
    if (window.L && typeof L.map === 'function' && !L.map.__hfd_shimmed){
      var _orig = L.map;
      L.map = function(){
        var m = _orig.apply(this, arguments);
        try { window.map = m; } catch(e){}
        return m;
      };
      L.map.__hfd_shimmed = true;
    }

// HFD: Shim L.map to expose the created map as window.map (for search + tooling)
(function(){
  if (window.L && typeof L.map === 'function' && !L.map.__hfd_shimmed){
    var _orig = L.map;
    L.map = function(){
      var m = _orig.apply(this, arguments);
      try { window.map = m; } catch(e){}
      return m;
    };
    L.map.__hfd_shimmed = true;
  }
})();


// === HFD safe query helper ===
function HFD_getSearchQuery(){
  var s = document.getElementById('mapSearchStreet');
  var c = document.getElementById('mapSearchCity');
  var x = document.getElementById('mapSearchInput');
  var street = s && typeof s.value === 'string' ? s.value.trim() : '';
  var city   = c && typeof c.value === 'string' ? c.value.trim() : 'Hopkinton';
  if (street) return (street + ', ' + (city||'Hopkinton')).trim();
  return x && typeof x.value === 'string' ? x.value.trim() : '';
}

// landing-zone-map.js — STRICT LZ filter by default, robust & minimal
(function(){
  const center = [42.2289, -71.5223]; let map;
  const qs = new URLSearchParams(location.search);
  const nofilter = qs.get("nofilter") === "1";  // set ?nofilter=1 to disable filtering

  const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

  function parseDescriptionBlob(txt){
    if (!txt) return {};
    const lines = String(txt).split(/\r?\n/);
    const obj = {};
    for (let ln of lines){
      const m = ln.match(/^\s*([^:]+)\s*:\s*(.*)\s*$/);
      if (m){ obj[m[1].trim()] = m[2].trim(); }
    }
    return obj;
  }

  // ---------- Loading (multi-path + sanitizing)
  function sanitizeJSONText(s){
    let out="",inStr=false,escaped=false;
    for (let i=0;i<s.length;i++){
      const ch=s[i];
      if (inStr){
        if (escaped){ out+=ch; escaped=false; continue; }
        if (ch==="\\"){ out+=ch; escaped=true; continue; }
        if (ch==='"'){ out+=ch; inStr=false; continue; }
        if (ch==="\n"){ out+="\\n"; continue; }
        if (ch==="\r"){ out+="\\r"; continue; }
        if (ch==="\t"){ out+="\\t"; continue; }
        out+=ch;
      } else {
        out+=ch; if (ch==='"'){ inStr=true; escaped=false; }
      }
    }
    return out;
  }

  async function fetchAny(paths){
    for (let path of paths){
      try{
        const absolute = new URL(path, location.href).toString();
        const r = await fetch(absolute, {cache:'no-cache'});
        if (!r.ok){ console.warn("[LZ] Not found:", absolute, r.status); continue; }
        const text = await r.text();
        try{ console.log("[LZ] Loaded:", absolute); return JSON.parse(text); }
        catch(e){ console.warn("[LZ] Parse failed; sanitizing:", absolute, e.message);
          return JSON.parse(sanitizeJSONText(text)); }
      }catch(e){ console.warn("[LZ] Fetch failed:", path, e); }
    }
    throw new Error("No Landing Zone GeoJSON found.");
  }

  function lzSources(){
    const urlParam = new URLSearchParams(location.search).get("lz");
    const c = []; if (urlParam) c.push(urlParam);
    c.push(
      "data/landing_zones.geojson",
      "landing_zones.geojson",
      "data/hopkinton_fire_department.geojson",
      "../data/landing_zones.geojson",
      "../landing_zones.geojson",
      "../data/hopkinton_fire_department.geojson",
      "/data/landing_zones.geojson",
      "/landing_zones.geojson",
      "/data/hopkinton_fire_department.geojson"
    );
    return [...new Set(c)];
  }

  // ---------- Feature handling
  function flattenFeatures(data){
    function collect(d, bag){
      if (!d) return;
      if (Array.isArray(d)) { d.forEach(x=>collect(x, bag)); return; }
      if (d.type === "FeatureCollection" && Array.isArray(d.features)){
        d.features.forEach(f=> bag.push(f));
      } else if (d.type === "Feature"){
        bag.push(d);
      } else if (typeof d === "object"){
        for (const v of Object.values(d)) collect(v, bag);
      }
    }
    const out=[]; collect(data, out); return out;
  }

  function looksLikeLZ(props){
    const p = props || {};
    const text = JSON.stringify(p).toLowerCase();
    if (/landing\s*zone|landing\s*z|\blz\b|lz\d+/.test(text)) return true;

    // Also accept explicit ID/Name patterns
    const id = (p.lz || p.LZ || p.LZ_ID || p.lz_id || p.LZId || p.id || "").toString();
    const name = (p.name || p.Name || p.title || p.Title || "").toString();
    if (/^lz\s*\d+/i.test(id) || /^lz\s*\d+/i.test(name)) return true;

    return false;
  }

  function centroid(ds){
    const flat = [];
    (function walk(c){
      if (!Array.isArray(c)) return;
      if (typeof c[0] === "number"){ flat.push(c); return; }
      for (const x of c) walk(x);
    })(coords);
    let sx=0, sy=0, n=0;
    for (const pair of flat){
      const x = +pair[0], y = +pair[1];
      if (isFinite(x) && isFinite(y)){ sx+=x; sy+=y; n++; }
    }
    if (!n) return null;
    return [sx/n, sy/n];
  }

  function getCoords(feature){
    try{
      if (feature.geometry){
        if (feature.geometry.type === "Point"){
          const [lon, lat] = feature.geometry.coordinates || [];
          if (isFinite(lat) && isFinite(lon)) return {lat:+lat, lon:+lon};
        } else {
          const c = centroid(feature.geometry.coordinates);
          if (c){ const [lon, lat] = c; if (isFinite(lat)&&isFinite(lon)) return {lat:+lat, lon:+lon}; }
        }
      }
    }catch{}
    const p = feature.properties || {};
    const lat = parseFloat(p.Latitude || p.latitude || p.lat || p.Y || p.y || "");
    const lon = parseFloat(p.Longitude || p.longitude || p.lon || p.X || p.x || "");
    return (isFinite(lat) && isFinite(lon)) ? {lat, lon} : null;
  }

  function extractCautions(props){
    if (!props) return "";
    let best = "";
    for (const [k,v] of Object.entries(props)){
      if (v == null) continue;
      const keyLc = String(k).toLowerCase();
      if (keyLc.includes("caution") || keyLc.includes("hazard")){
        const val = String(v).trim();
        if (val) best = best ? (best + "; " + val) : val;
      }
    }
    if (best) return best;
    const notes = props.notes || props.Notes || props.note || props.Note || "";
    if (notes && /caution|hazard/i.test(String(notes))) return String(notes).trim();
    const desc = props.description || props.Description || "";
    if (desc){
      const m = String(desc).match(/cautions?\s*:\s*(.+)/i);
      if (m && m[1]) return m[1].split(/\r?\n/)[0].trim();
    }
    return "";
  }

  // Notes on file that say a landing zone is out of service or cannot be reached
  function lzWarning(p){
    const name = String(p.name || p.Name || "");
    if (/\boos\b|out of service/i.test(name)) return `“${esc(name)}”<br>Current status not confirmed.`;
    const d = String(p.Description || "");
    if (/no access/i.test(d)) return `“${esc(d)}”`;
    return "";
  }

  function buildPopup(feature){
    const p = feature.properties || {};
    const parsed = parseDescriptionBlob(p.description || p.Description || "");
    for (const [k,v] of Object.entries(parsed)){
      if (v && (p[k] == null || p[k] === "")) p[k] = v;
    }
    const idRaw   = p.lz || p.LZ || p.LZ_ID || p.lz_id || p.LZId || p.id || "";
    const nameRaw = p.name || p.Name || p.title || p.Title || "";
    const descr   = p.Description || p.description || "";
    const title   = (idRaw ? `LZ ${esc(idRaw)}` : (nameRaw ? esc(nameRaw) : "Landing Zone"));
    const cautions = extractCautions(p);
    const coords = getCoords(feature);
    const coordHtml = coords ? `${coords.lat.toFixed(6)}, ${coords.lon.toFixed(6)}` : "–";
    const warning = lzWarning(p);
    // Skip the details row when the warning already quotes the same text
    const text = p.Description ? esc(p.Description) : "";
    const details = warning.includes(text) ? "" : text;

    return `<div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;">
      <h3 style="margin:0 0 6px; font-size:1.1rem; color:#1e3a8a;">${title}</h3>
      ${warning ? `<div class="map-warning"><b>⚠ Warning note on file:</b> ${warning}</div>` : ""}
      <table style="width:100%; border-collapse: collapse; font-size:0.92rem;">
        <tr><td style="padding:4px 6px; color:#374151;"><strong>Coordinates</strong></td><td style="padding:4px 6px;">${coordHtml}</td></tr>
        <tr><td style="padding:4px 6px; color:#374151;"><strong>Cautions</strong></td><td style="padding:4px 6px;">${cautions ? esc(cautions) : "–"}</td></tr>
        ${details ? `<tr><td style="padding:4px 6px; color:#374151;"><strong>Details</strong></td><td style="padding:4px 6px;">${details}</td></tr>` : ""}
        ${idRaw ? `<tr><td style="padding:4px 6px; color:#374151;"><strong>ID</strong></td><td style="padding:4px 6px;">${esc(idRaw)}</td></tr>` : ""}
      </table></div>`;
  }

  // ---------- Init
  function init(){
    const el = document.getElementById("map"); if(!el){ console.error("#map missing"); return; }
    map = L.map(el).setView(center, 13);
    
  try{ window.HFD_bindToolbarSearch && window.HFD_bindToolbarSearch(map, { zoom: 16, defaultCity: 'Hopkinton' }); }catch(e){ console.warn('bind search failed', e); }
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19, attribution:'&copy; OpenStreetMap contributors'}).addTo(map);

    // Mobile sizing fix
    function fixSizeSoon(d=0){ setTimeout(()=> map.invalidateSize(true), d); }
    map.once('load', ()=> fixSizeSoon(0));
    map.on('popupopen', ()=> fixSizeSoon(0));
    window.addEventListener('resize', ()=> fixSizeSoon(150));
    window.addEventListener('orientationchange', ()=> fixSizeSoon(300));

    const icon = L.divIcon({
      className:"lz-pin",
      html:`<svg viewBox="0 0 64 64" width="22" height="22" stroke="#1e40af" stroke-width="3" fill="#3b82f6" stroke-linecap="round" stroke-linejoin="round">
  <!-- rotor -->
  <line x1="18" y1="14" x2="46" y2="14"/>
  <line x1="32" y1="14" x2="32" y2="20"/>
  <!-- body -->
  <rect x="18" y="24" width="26" height="14" rx="7"/>
  <!-- tail boom -->
  <rect x="40" y="28" width="14" height="6" rx="3"/>
  <!-- tail rotor -->
  <circle cx="56" cy="31" r="3"/>
  <!-- skids -->
  <line x1="22" y1="44" x2="42" y2="44"/>
  <line x1="26" y1="38" x2="22" y2="44"/>
  <line x1="38" y1="38" x2="42" y2="44"/>
</svg>`
    });

    const warnIcon = L.divIcon({
      className:"lz-pin lz-pin--warn", iconSize:[30,30], iconAnchor:[15,15], popupAnchor:[0,-10],
      html:`<svg viewBox="0 0 32 32" width="30" height="30"><path d="M16 3 30.5 28.5h-29z" fill="#facc15" stroke="#111827" stroke-width="2.5" stroke-linejoin="round"/><rect x="14.4" y="11" width="3.2" height="9" rx="1" fill="#111827"/><circle cx="16" cy="24" r="2" fill="#111827"/></svg>`
    });

    fetchAny(lzSources()).then(data => {
      const all = flattenFeatures(data);
      console.log(`[LZ] total features found (flattened): ${all.length}`);

      let feats = all;
      if (!nofilter){
        feats = all.filter(f => looksLikeLZ(f.properties||{}));
        console.log(`[LZ] after STRICT LZ filter: ${feats.length}`);
      } else {
        console.log("[LZ] filter disabled via ?nofilter=1 (showing all features).");
      }

      if (feats.length === 0){
        console.warn("[LZ] No features after filter. If your LZs use a specific key, tell me and I'll match it precisely.");
      }

      const markers = [];
      for (const f of feats){
        const c = getCoords(f);
        if (!c) continue;
        markers.push({ type:"Feature", geometry:{type:"Point", coordinates:[c.lon, c.lat]}, properties: f.properties });
      }

      const layer = L.geoJSON({type:"FeatureCollection", features:markers}, {
        pointToLayer: (feature, latlng) => lzWarning(feature.properties || {})
          ? L.marker(latlng, {icon: warnIcon, zIndexOffset: 1000})
          : L.marker(latlng, {icon}),
        onEachFeature: (feature, lyr)=> lyr.bindPopup(buildPopup(feature), {maxWidth: Math.min(300, map.getSize().x - 64), minWidth: 50, maxHeight: map.getSize().y - 80})
      }).addTo(map);
      try{ map.fitBounds(layer.getBounds(), {padding:[20,20]}); }catch{}
      console.log("[LZ] rendered markers:", layer.getLayers().length);
    }).catch(err => {
      console.error("Failed to load Landing Zones:", err);
      L.marker(center).addTo(map).bindPopup("Landing Zone data not found.");
    });
  }

  if (document.readyState === "loading"){ document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();

// === HFD: late binder to ensure toolbar search is wired ===
(function(){
  function tryBind(){
    if (typeof window.HFD_bindToolbarSearch !== 'function') return false;
    var m = window.map;
    if (!m || typeof m.setView !== 'function') return false;
    try {
      window.HFD_bindToolbarSearch(m, { zoom: 16, defaultCity: 'Hopkinton' });
      return true;
    } catch(e){ console.warn('HFD_bindToolbarSearch failed', e); return false; }
  }
  if (!tryBind()){
    var attempts = 0;
    var t = setInterval(function(){
      attempts++;
      if (tryBind() || attempts > 200){ clearInterval(t); }
    }, 50);
  }
})();

// === HFD late binder call (guards missing function) ===
(function(){
  function attempt(){
    if (window.map && typeof window.map.setView === 'function' && typeof window.HFD_bindToolbarSearch === 'function'){
      try { window.HFD_bindToolbarSearch(window.map, { zoom: 16, defaultCity: 'Hopkinton' }); } catch(e){ console.warn('bind search failed', e); }
      return true;
    }
    return false;
  }
  if (!attempt()){
    var tries = 0, t = setInterval(function(){ if (attempt() || ++tries > 200) clearInterval(t); }, 50);
  }
})();

// === HFD: robust late binder to avoid race with maps-boot.js ===
(function(){
  function attempt(){
    if (window.map && typeof window.map.setView === 'function' &&
        typeof window.HFD_bindToolbarSearch === 'function'){
      try { window.HFD_bindToolbarSearch(window.map, { zoom: 16, defaultCity: 'Hopkinton' }); }
      catch(e){ console.warn('[HFD] bind search failed', e); }
      return true;
    }
    return false;
  }
  if (!attempt()){
    var tries = 0, t = setInterval(function(){ if (attempt() || ++tries > 200) clearInterval(t); }, 50);
  }
})();

// === HFD: local search fallback (works without maps-boot.js) ===
(function(){
  function pickForm(){
    return document.getElementById('mapSearchForm') ||
           document.querySelector('.map-search') ||
           document.querySelector('.map-toolbar form') ||
           null;
  }
  function ensureMarker(m, lat, lon){
    if (!m.__hfd_search_marker){ m.__hfd_search_marker = L.marker([lat, lon]).addTo(m); }
    else { m.__hfd_search_marker.setLatLng([lat, lon]); }
  }
  function doSearch(m, query){
    if (!query) return;
    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&addressdetails=0&namedetails=0&email=' +
              encodeURIComponent('webmaster@hopkintonfd.org') + '&q=' + encodeURIComponent(query);
    fetch(url, { headers: {Accept:'application/json'}, referrerPolicy:'no-referrer' })
      .then(function(r){ return r.json(); })
      .then(function(rows){
        if (!rows || !rows.length) return;
        var r0 = rows[0], lat = parseFloat(r0.lat), lon = parseFloat(r0.lon);
        if (!isFinite(lat) || !isFinite(lon)) return;
        m.setView([lat, lon], 16);
        ensureMarker(m, lat, lon);
      })
      .catch(function(err){ console.warn('[HFD] local search failed', err); });
  }
  function attach(){
    var form = pickForm();
    if (!form || !window.map) return false;
    if (form.__hfd_local_bound) return true;
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var q = (typeof HFD_getSearchQuery === 'function') ? HFD_getSearchQuery() : '';
      doSearch(window.map, q);
    });
    var btn = form.querySelector('button[type="submit"], button');
    if (btn){
      btn.addEventListener('click', function(e){
        e.preventDefault();
        var q = (typeof HFD_getSearchQuery === 'function') ? HFD_getSearchQuery() : '';
        doSearch(window.map, q);
      });
    }
    form.__hfd_local_bound = true;
    return true;
  }
  // If the global binder exists, it will also bind; we bind locally as a safety net.
  if (!attach()){
    var tries = 0, t = setInterval(function(){ if (attach() || ++tries > 200) clearInterval(t); }, 50);
  }
})();


    // Post-init: nudge Leaflet to paint on small screens
    try {
      if (window.map && typeof window.map.invalidateSize === 'function'){
        setTimeout(function(){ window.map.invalidateSize(); }, 120);
        setTimeout(function(){ window.map.invalidateSize(); }, 400);
      }
      window.addEventListener('orientationchange', function(){
        if (window.map && window.map.invalidateSize){
          setTimeout(function(){ window.map.invalidateSize(); }, 180);
        }
      });
    } catch(e){}
  });
})();
// === HFD end guard ===

    try {
      if (window.map && typeof window.map.invalidateSize === 'function'){
        setTimeout(function(){ window.map.invalidateSize(); }, 120);
        setTimeout(function(){ window.map.invalidateSize(); }, 400);
        window.addEventListener('orientationchange', function(){ setTimeout(function(){ window.map.invalidateSize(); }, 180); });
      }
    } catch(e){}
  });
})();
// === end HFD guard ===

  });
})();
/* === end HFD Leaflet guard === */

/* HFD bootstrap: DOM then Leaflet, then init() (desktop-safe) */
HFD.whenDOMReady().then(() => HFD.whenLeafletReady()).then(() => {
  try { init(); } catch(e) { console.error('[HFD] init() failed:', e); }
  if (window.map && window.map.invalidateSize) {
    setTimeout(() => window.map.invalidateSize(), 200);
    setTimeout(() => window.map.invalidateSize(), 500);
    window.addEventListener('orientationchange', () => setTimeout(() => window.map.invalidateSize(), 180));
  }
});
