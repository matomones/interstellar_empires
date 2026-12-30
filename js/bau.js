// Bauzeit, Lager-Reichweite und gerenderte Planetenbilder
function finishBuildings() {
  const now = Date.now();
  for (const k in PLANETS) {
    let done = false;
    for (const b of Object.values(S.b[k])) if (b.done && now >= b.done) { delete b.done; done = true }
    if (done) { invalidateBuildingMap(k); if (k === S.planet) save() }
  }
}
function drawSite(have, x, y, w, h) {
  const p = Math.max(0, Math.min(.999, 1 - (have.done - Date.now()) / (have.dur || SETTINGS.build.seconds * 1000)));
  const i = img("gebaeude/einzeln/baustelle");
  if (i) g.drawImage(i, (p * 4 | 0) * 48, 0, 48, 48, x, y, w, h);
  g.fillStyle = "#000a"; g.fillRect(x + w * .1, y + h * .9, w * .8, h * .09);
  g.fillStyle = "#ffc400"; g.fillRect(x + w * .1, y + h * .9, w * .8 * p, h * .09);
}
// Fabriken, in deren Nähe ein fertiges Lager steht
const supplyCache = new Map();
function supplied(planet) {
  let set = supplyCache.get(planet);
  if (set) return set;
  const list = Object.entries(S.b[planet]).map(([key, b]) => centerOf(key, b));
  const stores = list.filter(o => !o.b.done && o.d.storage && powerOf(planet, o.key)), r = SETTINGS.storage.range;
  const near = spatial(stores);
  set = new Set(list.filter(o => near(o.x, o.y, r + (Math.max(o.w, o.h) - 1) / 2).some(i => covers(stores[i], o, r))).map(o => o.key));
  supplyCache.set(planet, set); return set;
}
// Reichweite von Lagern und Masten (beim Bauen und im Info-Tab) und Warnzeichen
function drawRanges() {
  const info = tool === "info", d = BUILDINGS[tool], ghost = ghostCell();
  const near = supplied(S.planet), r = SETTINGS.storage.range, u = zoom / BUILD_GRID_MAX;
  if (info || d && (d.storage || d.make)) drawCoverage(b => BUILDINGS[b.k].storage ? r : null, u, "#5ad8ff", d?.storage ? ghost : null);
  if (info || d && (d.mast || d.power || d.energy)) drawCoverage(b => BUILDINGS[b.k].mast?.supply ?? null, u, SETTINGS.energy.rangeColor, d?.mast ? ghost : null);
  for (const [key, b] of Object.entries(S.b[S.planet])) {
    const [x, y] = key.split(",").map(Number), px = W / 2 - camX * zoom + x * u, py = H / 2 - camY * zoom + y * u, def = BUILDINGS[b.k];
    if (b.done || u <= 14 || px > W || py > H || px < -u * 18 || py < -u * 18) continue;
    const badge = (name, at) => { const i = img("icons/" + name); if (i) g.drawImage(i, px + at, py, u * .36, u * .36) };
    if (def.make && !near.has(key)) badge("WarnLager", footprint(b)[0] * u - u * .36);
    // Blitz: kein Strom (bei Erzeugern: an keinem Mast)
    if (def.energy && !powerOf(S.planet, key) || def.power && !energy(S.planet).of.has(key)) badge("WarnStrom", 0);
  }
}
// Alle Bereiche einer Art als eine Fläche: jedes Feld zählt einmal, Rand nur außen
// Die Fläche wird nur neu berechnet, wenn gebaut wird oder die Vorschau wandert
const coverageCache = new Map();
function drawCoverage(rangeOf, u, color, ghost) {
  const id = S.planet + color, at = ghost ? ghost.x + "," + ghost.y + "," + ghost.w + "," + tool : "";
  let c = coverageCache.get(id);
  if (!c || c.at !== at) coverageCache.set(id, c = { at, ...coverage(rangeOf, ghost) });
  g.save();
  g.translate(W / 2 - camX * zoom, H / 2 - camY * zoom); g.scale(u, u);
  g.fillStyle = color + "24"; g.fill(c.area);
  g.strokeStyle = color; g.lineWidth = 2 / u; g.stroke(c.edge);
  g.restore();
}
function coverage(rangeOf, ghost) {
  const cells = new Set();
  const add = (x, y, [w, h], r) => { for (let j = -r; j < h + r; j++)for (let i = -r; i < w + r; i++)cells.add((x + i) + "," + (y + j)) };
  for (const [key, b] of Object.entries(S.b[S.planet])) {
    const r = rangeOf(b);
    if (b.done || r === null) continue;
    const [x, y] = key.split(",").map(Number);
    add(x, y, footprint(b), r);
  }
  if (ghost) add(ghost.x, ghost.y, [ghost.w, ghost.h], rangeOf({ k: tool }));
  const area = new Path2D(), edge = new Path2D(), line = (a, b, c, d) => { edge.moveTo(a, b); edge.lineTo(c, d) };
  for (const key of cells) {
    const [x, y] = key.split(",").map(Number), has = (a, b) => cells.has((x + a) + "," + (y + b));
    area.rect(x, y, 1, 1);
    if (!has(0, -1)) line(x, y, x + 1, y);
    if (!has(0, 1)) line(x, y + 1, x + 1, y + 1);
    if (!has(-1, 0)) line(x, y, x, y + 1);
    if (!has(1, 0)) line(x + 1, y, x + 1, y + 1);
  }
  return { area, edge };
}
// Planetenbild für Menüs
const planetSrc = k => `textures/planeten_hd/${PLANETS[k].img}.png`;
function planetImage(k) {
  const i = document.createElement("img"); i.src = planetSrc(k); i.alt = ""; i.className = "planet";
  return i;
}
