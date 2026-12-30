// Leistung: Einstellungsmenü und gespeicherte Gebäudebilder. Werte: SETTINGS.performance
const PERF_KEY = "interstellar-empires-leistung", PF = SETTINGS.performance;
const PERF = { ...PF.presets[PF.start] };
try { Object.assign(PERF, JSON.parse(localStorage.getItem(PERF_KEY))) } catch (e) {}
const pixelRatio = () => (devicePixelRatio || 1) * PERF.resolution;
const animStep = now => PERF.animations ? Math.floor(now / 180) : 0;

// Gebäude liegen in Blöcken (2x2 Weltfelder) als fertige Bilder vor, je Animationsschritt eines.
// So kostet ein Bild nur ein paar Kopien statt tausender Einzelzeichnungen. Nur sichtbare Blöcke werden erzeugt.
const LAYER = 2, MARGIN = 3, layers = new Map();
let layerVersion = 0, layerPixels = 0, layerStart = 0;
const dynamicBuilding = b => !!b.have.done || b.have.k === "rocket" || b.have.k === "transport";
const inWerk = b => werke(S.planet).byKey.get(b.gx + "," + b.gy)?.felder.length > 1;
function dropImages(l) { for (const c of l.images) if (c) layerPixels -= c.width * c.height; l.images = [] }
function clearLayers() { layers.clear(); layerPixels = 0 }
function layerContent(l, bx, by, groups) {
  const items = [], emitters = [];
  let sig = "";
  for (let y = by * LAYER; y < (by + 1) * LAYER; y++)for (let x = bx * LAYER; x < (bx + 1) * LAYER; x++) {
    const list = groups.get(x + "," + y); if (!list) continue;
    for (const item of merged(S.planet, x + "," + y, list, 1)) {
      const b = item.b;
      if (!b || dynamicBuilding(b) || inWerk(b)) continue;
      const d = BUILDINGS[item.k], speed = outputFactor(S.planet, d) * powerOf(S.planet, b.gx + "," + b.gy);
      const it = { item, x: x + item.ox, y: y + item.oy, running: speed > 0, phase: hash(b.gx, b.gy, 4) * 4000 / 180 | 0 };
      items.push(it); if (speed && (d.sparks || d.smoke)) emitters.push(it);
      sig += b.gx + "," + b.gy + item.k + (speed > 0 ? 1 : 0) + ";";
    }
  }
  items.sort((a, b) => a.y - b.y);
  if (sig !== l.sig) { dropImages(l); l.sig = sig; l.items = items }
  l.emitters = emitters;
}
function renderLayer(l, bx, by, step, px) {
  const c = document.createElement("canvas"), cells = LAYER * BUILD_GRID_MAX + 2 * MARGIN;
  c.width = c.height = cells * px;
  const o = c.getContext("2d"), tile = px * BUILD_GRID_MAX, off = MARGIN * px;
  o.imageSmoothingEnabled = false;
  let complete = true;
  for (const it of l.items) {
    const { item } = it, d = BUILDINGS[item.k], size = tile * item.pw, tall = tile * item.ph;
    const row = hash(item.b.gx, item.b.gy, 8) * 3 | 0;
    let x = off + (it.x - bx * LAYER) * tile, y = off + (it.y - by * LAYER) * tile;
    if (d.needsWater) { x += DIRS[row][0] * size * SETTINGS.energy.wheelOverhang; y += DIRS[row][1] * size * SETTINGS.energy.wheelOverhang }
    if (!drawBuilding(o, sheetName(item.k, item.b.have.dir), it.running ? (step + it.phase) % 4 : 0, row, x, y, size, tall)) complete = false;
  }
  c.complete = complete;
  return c;
}
// Zeichnet alle sichtbaren Blöcke und liefert die Gebäude mit Funken oder Rauch zurück
function drawLayers(now, x0, y0, x1, y1) {
  const groups = groupBuildings(S.planet), need = zoom / BUILD_GRID_MAX * pixelRatio();
  const px = [6, 8, 12, 16, 24, 32, 48].find(p => p >= need) || 48, step = animStep(now) % 4, net = energy(S.planet);
  const emitters = [], start = performance.now(), u = zoom / BUILD_GRID_MAX;
  const size = (LAYER * BUILD_GRID_MAX + 2 * MARGIN) * u;
  for (let by = Math.floor((y0 - 1) / LAYER); by <= Math.floor((y1 + 1) / LAYER); by++)
    for (let bx = Math.floor((x0 - 1) / LAYER); bx <= Math.floor((x1 + 1) / LAYER); bx++) {
      const key = S.planet + ":" + bx + "," + by;
      let l = layers.get(key);
      if (!l) l = { images: [], sig: null };
      else layers.delete(key);
      layers.set(key, l); // zuletzt benutzt ans Ende
      if (l.version !== layerVersion || l.net !== net) { layerContent(l, bx, by, groups); l.version = layerVersion; l.net = net }
      if (!l.items.length) continue;
      if (l.px !== px) { dropImages(l); l.px = px }
      let image = l.images[step];
      if (!image) {
        const other = l.images.find(Boolean);
        // Neue Bilder über mehrere Frames verteilen; bis dahin einen anderen Schritt zeigen
        if (other && performance.now() - start > PF.buildBudgetMs) image = other;
        else {
          image = renderLayer(l, bx, by, step, px);
          if (image.complete) { l.images[step] = image; layerPixels += image.width * image.height }
        }
      }
      g.drawImage(image, W / 2 + (bx * LAYER - camX) * zoom - MARGIN * u, H / 2 + (by * LAYER - camY) * zoom - MARGIN * u, size, size);
      for (const e of l.emitters) emitters.push(e);
    }
  // Speicher begrenzen: die am längsten nicht gesehenen Blöcke zuerst verwerfen
  for (const [key, l] of layers) {
    if (layerPixels <= PF.cacheMegapixels * 1e6) break;
    dropImages(l); layers.delete(key);
  }
  return emitters;
}

// Einstellungsfenster
const perfOptions = [
  ["animations", "Animationen", "Gebäude, Werke, Kabel und Wasser bewegen sich", [[true, "An"], [false, "Aus"]]],
  ["effects", "Effekte", "Rauch, Funken, Wellen und fliegende Baukosten", [[true, "An"], [false, "Aus"]]],
  ["cables", "Stromkabel", "Ausblenden hilft bei sehr vielen Solarpanels", [[true, "Zeigen"], [false, "Aus"]]],
  ["decor", "Deko", "Bäume, Kakteen, Felsen und Kristalle", [[true, "Zeigen"], [false, "Aus"]]],
  ["resolution", "Auflösung", "Niedriger ist unschärfer, aber schneller", [[1, "100 %"], [.75, "75 %"], [.5, "50 %"]]],
  ["fps", "Bildrate", "Höchstzahl Bilder pro Sekunde", [[0, "Unbegrenzt"], [60, "60"], [30, "30"]]]
];
function openPerformance() {
  const box = $("perf"), presets = Object.keys(PF.presets);
  const button = (id, value, name, on) => `<button data-o="${id}" data-v="${value}" class="${on ? "on" : ""}">${name}</button>`;
  const active = presets.find(p => Object.entries(PF.presets[p]).every(([k, v]) => PERF[k] === v));
  box.innerHTML = `<div class="head"><div><h3>Leistung</h3><p>Änderungen gelten sofort und werden gespeichert.</p></div><button class="x" aria-label="Schließen">✕</button></div>
    <div class="perf-row"><div>Voreinstellung</div><span>${presets.map(p => button("preset", p, p, p === active)).join("")}</span></div>` +
    perfOptions.map(([id, name, hint, values]) => `<div class="perf-row"><div>${name}<small>${hint}</small></div><span>${values.map(([v, label]) => button(id, v, label, PERF[id] === v)).join("")}</span></div>`).join("");
  box.querySelector(".x").onclick = () => box.hidden = true;
  for (const b of box.querySelectorAll("[data-o]")) b.onclick = () => {
    const { o, v } = b.dataset;
    if (o === "preset") Object.assign(PERF, PF.presets[v]); else PERF[o] = JSON.parse(v);
    try { localStorage.setItem(PERF_KEY, JSON.stringify(PERF)) } catch (e) {}
    clearLayers(); werkBlocks.clear(); cableKey = ""; openPerformance();
  };
  box.hidden = false;
}
$("perfOpen").onclick = $("perfbtn").onclick = openPerformance;
addEventListener("keydown", e => { if (e.code === "Escape") $("perf").hidden = true });
