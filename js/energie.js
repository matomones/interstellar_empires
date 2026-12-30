// Stromnetz: Masten bilden Netze, Panels speisen ein, Gebäude im Mastbereich verbrauchen
const energyCache = new Map();
const centerOf = (key, b) => {
  const [x, y] = key.split(",").map(Number), [w, h] = footprint(b);
  return { key, b, d: BUILDINGS[b.k], x: x + w / 2, y: y + h / 2, cx: x, cy: y, w, h };
};
const reach = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
// Liegt ein Teil von o im Bereich r um m?
const covers = (m, o, r) => Math.abs(m.x - o.x) <= r + (o.w - 1) / 2 && Math.abs(m.y - o.y) <= r + (o.h - 1) / 2;
const unionFind = n => { const root = [...Array(n).keys()], find = i => root[i] === i ? i : root[i] = find(root[i]); return { find, join: (a, b) => { a = find(a); b = find(b); if (a === b) return false; root[a] = b; return true } } };
// Raster zum schnellen Finden von Nachbarn: liefert Indizes im Umkreis r (aufsteigend)
function spatial(items, size = 24) {
  const buckets = new Map(), id = (a, b) => (a + 4096) * 8192 + b + 4096;
  items.forEach((o, i) => { const k = id(Math.floor(o.x / size), Math.floor(o.y / size)); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(i) });
  return (x, y, r) => {
    const out = [];
    for (let a = Math.floor((x - r) / size); a <= Math.floor((x + r) / size); a++)
      for (let b = Math.floor((y - r) / size); b <= Math.floor((y + r) / size); b++) {
        const list = buckets.get(id(a, b)); if (list) for (const i of list) out.push(i);
      }
    return out.sort((a, b) => a - b);
  };
}
// Nebeneinander stehende Panels bilden eine Kette: erst Reihen, dann so wenig Querkabel wie möglich
function chains(panels) {
  const at = new Map(panels.map((o, i) => [o.cx + "," + o.cy, i])), set = unionFind(panels.length), links = [];
  const sorted = [...panels.keys()].sort((a, b) => panels[a].cx - panels[b].cx || panels[a].cy - panels[b].cy);
  for (const [dx, dy] of [[1, 0], [0, 1]]) for (const i of sorted) {
    const o = panels[i], j = at.get((o.cx + dx * o.w) + "," + (o.cy + dy * o.h));
    if (j !== undefined && set.join(i, j)) links.push([o, panels[j]]);
  }
  const groups = new Map();
  panels.forEach((o, i) => { const r = set.find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(o) });
  return { groups: [...groups.values()], links };
}
function energy(planet) {
  let e = energyCache.get(planet);
  if (e) return e;
  const list = Object.entries(S.b[planet]).filter(([, b]) => !b.done).map(([k, b]) => centerOf(k, b));
  const masts = list.filter(o => o.d.mast), set = unionFind(masts.length);
  // Kabel: kürzeste Verbindungen zuerst, ohne Ringe (übersichtlich)
  const pairs = [];
  const mastsNear = spatial(masts), maxLink = masts.reduce((a, m) => Math.max(a, m.d.mast.link), 0), maxSupply = masts.reduce((a, m) => Math.max(a, m.d.mast.supply), 0);
  for (let i = 0; i < masts.length; i++)for (const j of mastsNear(masts[i].x, masts[i].y, maxLink)) {
    if (j <= i) continue;
    const a = masts[i], b = masts[j];
    if (reach(a, b) <= Math.max(a.d.mast.link, b.d.mast.link)) pairs.push([Math.hypot(a.x - b.x, a.y - b.y), i, j]);
  }
  const cables = [];
  for (const [, i, j] of pairs.sort((a, b) => a[0] - b[0])) if (set.join(i, j)) cables.push([masts[i], masts[j]]);
  const nets = new Map(), of = new Map();
  masts.forEach((m, i) => {
    let n = nets.get(set.find(i));
    if (!n) nets.set(set.find(i), n = { make: 0, use: 0 });
    of.set(m.key, n); m.net = n;
  });
  const dist = (m, o) => Math.hypot(m.x - o.x, m.y - o.y);
  // Nächster Mast, in dessen Bereich das Gebäude liegt
  const nearest = o => {
    let best, low = Infinity;
    for (const i of mastsNear(o.x, o.y, maxSupply + (Math.max(o.w, o.h) - 1) / 2)) {
      const m = masts[i], d = dist(m, o);
      if (d < low && covers(m, o, m.d.mast.supply)) { best = m; low = d }
    }
    return best;
  };
  const output = o => powerMade(planet, o.b.k);
  for (const o of list) {
    if (o.d.chain || !o.d.power && !o.d.energy) continue;
    const m = nearest(o);
    if (!m) continue;
    of.set(o.key, m.net);
    if (o.d.power) { m.net.make += output(o); cables.push([o, m]) }
    else m.net.use += o.d.energy * bonus("energyUse");
  }
  // Stromrichtung zwischen Masten: von den Masten mit Erzeugern nach außen
  const flow = (edges, starts) => {
    const seen = new Set(starts), todo = [...starts], next_ = new Map();
    for (const edge of edges) for (const node of edge) { if (!next_.has(node)) next_.set(node, []); next_.get(node).push(edge) }
    for (let i = 0; i < todo.length; i++) for (const edge of next_.get(todo[i]) || []) {
      const [a, b] = edge, next = a === todo[i] ? b : b === todo[i] ? a : null;
      if (!next || seen.has(next)) continue;
      edge[0] = todo[i]; edge[1] = next; seen.add(next); todo.push(next);
    }
  };
  // Panelketten: ein Panel der Kette geht an den Mast
  const { groups, links } = chains(list.filter(o => o.d.chain));
  for (const link of links) cables.push(link);
  const linksOf = new Map();
  for (const link of links) { if (!linksOf.has(link[0])) linksOf.set(link[0], []); linksOf.get(link[0]).push(link) }
  for (const group of groups) {
    let best = null;
    for (const o of group) { const m = nearest(o); if (m && (!best || dist(m, o) < dist(best.m, best.o))) best = { o, m } }
    if (!best) continue;
    const own = group.flatMap(o => linksOf.get(o) || []);
    flow(own, [best.o]);
    // In der Kette fließt der Strom zum angeschlossenen Panel
    for (const link of own) link.reverse();
    cables.push([best.o, best.m]);
    for (const o of group) { of.set(o.key, best.m.net); best.m.net.make += output(o) }
  }
  flow(cables.filter(([a, b]) => a.d.mast && b.d.mast), cables.filter(([a, b]) => !a.d.mast && b.d.mast).map(c => c[1]));
  e = { of, cables, list };
  energyCache.set(planet, e); return e;
}
// Anteil der Leistung, mit dem ein Gebäude läuft (0 bis 1)
function powerOf(planet, key) {
  const b = S.b[planet][key];
  if (!b || !BUILDINGS[b.k].energy) return 1;
  const n = energy(planet).of.get(key);
  if (!n || !n.make) return 0;
  if (n.make >= n.use) return 1;
  return SETTINGS.energy.allowPartial ? n.make / n.use : 0;
}
// Summe für die Anzeige oben links
function energyTotals(planet) {
  let make = 0, use = 0, off = 0;
  for (const [key, b] of Object.entries(S.b[planet])) {
    if (b.done) continue;
    const d = BUILDINGS[b.k];
    if (energy(planet).of.has(key)) make += powerMade(planet, b.k);
    use += (d.energy || 0) * bonus("energyUse");
    if (d.energy && !powerOf(planet, key)) off++;
  }
  return { make, use: +use.toFixed(1), off };
}
// Kabel werden je Animationsschritt auf eine Fläche gezeichnet, die etwas größer als der Bildschirm ist.
// Beim Scrollen wird sie nur verschoben und erst am Rand neu erzeugt.
let cableKey = "", cableNet = null, cableView = null, cableLayers = [];
// Kabel aus textures/effekte/kabel.png: Spalten = Stromfluss, Zeilen = Holz/Beton/Stahl/Energie
function drawCables() {
  const E = SETTINGS.energy, u = zoom / BUILD_GRID_MAX, px = u / 48, image = img("effekte/kabel");
  if (!image) return;
  const net = energy(S.planet), r = pixelRatio(), mx = Math.ceil(W * .2), my = Math.ceil(H * .2);
  const key = [S.planet, zoom, W, H, r].join();
  if (key !== cableKey || net !== cableNet || Math.abs(camX - cableView.x) * zoom > mx || Math.abs(camY - cableView.y) * zoom > my) {
    cableKey = key; cableNet = net; cableView = { x: camX, y: camY }; cableLayers = [];
  }
  const frame = PERF.animations ? Math.floor(performance.now() / E.cableFrameMs) % 4 : 0;
  let layer = cableLayers[frame];
  if (!layer) {
    layer = cableLayers[frame] = document.createElement("canvas");
    layer.width = Math.ceil((W + 2 * mx) * r); layer.height = Math.ceil((H + 2 * my) * r);
    paintCables(layer.getContext("2d"), image, net, frame, r, mx, my);
  }
  g.drawImage(layer, (cableView.x - camX) * zoom - mx, (cableView.y - camY) * zoom - my, layer.width / r, layer.height / r);
}
function paintCables(o, image, net, frame, r, mx, my) {
  const E = SETTINGS.energy, u = zoom / BUILD_GRID_MAX, px = u / 48, view = cableView;
  o.imageSmoothingEnabled = false;
  // Anschlusspunkt: Texturpixel relativ zum 48er-Feld, umgerechnet auf das gezeichnete Bild
  const point = c => {
    const x = mx + W / 2 - view.x * zoom + c.cx * u, y = my + H / 2 - view.y * zoom + c.cy * u, d = c.d;
    const [ax, ay] = d.anchors?.[c.b.dir || 0] || d.anchor, rect = spriteRect(d, x, y, c.w * u, c.h * u);
    const [dx, dy, fw] = d.directions ? [-12, -12, 72] : [0, 48 - 48 * (d.aspect || 1), 48];
    return [rect.x + (ax - dx) / fw * rect.w, rect.y + (ay - dy) / fw * rect.w];
  };
  const height = Math.max(1.5, 6 * px * E.cableScale);
  const left = (view.x - (W / 2 + mx) / zoom) * BUILD_GRID_MAX - 4, right = (view.x + (W / 2 + mx) / zoom) * BUILD_GRID_MAX + 4;
  const top = (view.y - (H / 2 + my) / zoom) * BUILD_GRID_MAX - 4, bottom = (view.y + (H / 2 + my) / zoom) * BUILD_GRID_MAX + 4;
  for (const [a, b] of net.cables) {
    if (Math.max(a.x, b.x) < left || Math.min(a.x, b.x) > right || Math.max(a.y, b.y) < top || Math.min(a.y, b.y) > bottom) continue;
    const [x1, y1] = point(a), [x2, y2] = point(b);
    const tiers = [a, b].filter(c => c.d.mast).map(c => c.d.mast.cable), tier = tiers.length ? Math.min(...tiers) : 0;
    const length = Math.hypot(x2 - x1, y2 - y1), sag = Math.min(E.cableMaxSag * px, length * E.cableSag);
    const parts = Math.max(1, Math.ceil(length / Math.max(8, 16 * px))), at = t => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + 4 * sag * t * (1 - t)];
    const live = (net.of.get(b.key) || net.of.get(a.key))?.make > 0;
    for (let i = 0; i < parts; i++) {
      const [sx, sy] = at(i / parts), [ex, ey] = at((i + 1) / parts);
      const long = Math.hypot(ex - sx, ey - sy), cos = long ? (ex - sx) / long : 1, sin = long ? (ey - sy) / long : 0;
      o.setTransform(r * cos, r * sin, -r * sin, r * cos, r * sx, r * sy);
      o.drawImage(image, (live ? frame : 0) * 16, tier * 6, 16, 6, 0, -height / 2, long + .5, height);
    }
  }
}
