// Detailschicht: organischer Pixelboden, Felsen, Oasen und Pflanzen je Planet
const ART = SETTINGS.rendering.decorationPixelSize;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tint = (c, f) => c.map(v => Math.max(0, Math.min(255, v * f)));
const height = (x, y, s) => terrainElevation(x, y, s) - earthSeaLevel(s) + (noise(x * 1.3, y * 1.3, s + 202) - .5) * .035;
const rockAt = (x, y, p, s) => p === "erde" ? height(x, y, s) > .225 : !!PLANETS[p].rockColor && noise(x / 3.2, y / 3.2, s + 201) * .75 + noise(x / .8, y / .8, s + 202) * .25 > .74;
// Wasser dort, wo es auch gezeichnet wird (gleiche Verzerrung)
function waterAt(x, y, p, s) {
  const k = PLANETS[p].gas ? .8 : 1.3, warp = n => (noise(x * .55, y * .55, s + n) - .5) * k + (noise(x * 2.2, y * 2.2, s + n + 20) - .5) * .35;
  return !!tileAt(Math.floor((x + warp(101)) * 12), Math.floor((y + warp(102)) * 12), p, s, 12).water;
}
// Felswand an dieser Stelle? (gleiche Verzerrung wie beim Zeichnen)
function cliffAt(x, y, p, s) {
  if (PLANETS[p].gas) return false;
  const warp = k => (noise(x * .55, y * .55, s + k) - .5) * 1.3 + (noise(x * 2.2, y * 2.2, s + k + 20) - .5) * .35, qx = x + warp(101), qy = y + warp(102);
  if (!rockAt(qx, qy, p, s)) return false;
  if (!rockAt(qx, qy + .34, p, s)) return true;
  if (p !== "erde") return false;
  const low = [.345, .315, .285, .255].find(l => height(qx, qy, s) > l);
  return !!low && height(qx, qy + .2, s) <= low;
}
function cliffBlocks(x, y, size) {
  let hit = 0;
  for (let j = 0; j < 3; j++)for (let i = 0; i < 3; i++)if (cliffAt((x + size * (i + .5) / 3) / BUILD_GRID_MAX, (y + size * (j + .5) / 3) / BUILD_GRID_MAX, S.planet, seed())) hit++;
  return hit / 9 >= SETTINGS.cliffs.blockShare;
}
const isDesert = t => t.mapColor === "#d8aa61";
// Höchstens eine Oase je 11x11 Felder, nur mitten in der Wüste
function oasisAt(x, y, s) {
  const X = Math.floor(x / 11), Y = Math.floor(y / 11), cx = X * 11 + 3 + hash(X, Y, s + 301) * 5, cy = Y * 11 + 3 + hash(X, Y, s + 302) * 5;
  if (!isDesert(tileAt(Math.floor(cx), Math.floor(cy), "erde", s))) return 9;
  return Math.hypot(x - cx, (y - cy) * 1.25) / 2.2 + (noise(x * 1.3, y * 1.3, s + 303) - .5) * .5;
}
function pixel(wx, wy, p, s) {
  // Verzerrte Abfrage: Ränder werden rund statt kästchenförmig
  const gas = PLANETS[p].gas, warp = k => (noise(wx * .55, wy * .55, s + k) - .5) * (gas ? .8 : 1.3) + (noise(wx * 2.2, wy * 2.2, s + k + 20) - .5) * .35, qx = wx + warp(101), qy = wy + warp(102);
  let t = tileAt(Math.floor(qx * 12), Math.floor(qy * 12), p, s, 12);
  if (!PLANETS[p].ring) { const R = PLANETS[p].radius; if (Math.hypot(wx, wy) > R) return null; if (t.space) t = tileAt(Math.floor(wx * 12 * .995), Math.floor(wy * 12 * .995), p, s, 12) }
  const hex = t.color || t.mapColor || (t.space ? null : (PLANETS[p].colors || EARTH_TERRAIN_COLORS)[Math.min(9, (t.sy || 0) / 16 | 0)]);
  if (!hex) return null;
  let c = rgb(hex);
  let f = 1 - (t.shade || 0) * .5;
  const ix = Math.floor(wx * ART), iy = Math.floor(wy * ART), h = hash(ix, iy, s + 103);
  if (p === "sonne") { // körnige Sonnenflecken statt Gasstreifen
    const n = noise(wx / 3, wy / 3, s + 104) * .5 + noise(wx * 1.5, wy * 1.5, s + 105) * .5;
    const glow = ["#d9480f", "#e8590c", "#f76707", "#fd7e14", "#ff922b", "#ffa94d", "#ffc034", "#ffd43b", "#ffe066", "#fff3a0"];
    return rgb(glow[Math.max(0, Math.min(9, (n - .25) * 20 | 0))]);
  }
  if (gas) {
    f *= 1 + (noise(wx / 2.5 + noise(wx, wy, s) * 1.5, wy * 3, s + 104) > .62 ? .1 : 0) - (noise(wx / 3, wy * 5, s + 105) > .7 ? .09 : 0);
    return tint(c, f);
  }
  if (p === "erde" && isDesert(t)) {
    const o = oasisAt(qx, qy, s);
    const R = SETTINGS.terrain.oasisRows, soil = (sy, c) => ({ t: { texture: "boden/erde", sx: 0, sy }, f: 1, c });
    if (o < .55) return o > .48 ? [190, 232, 240] : soil(R.water, [61, 135, 222]);
    if (o < .8) return soil(R.sand, [232, 210, 126]);
    if (o < 1.15) return soil(R.grass, [84, 164, 56]);
  }
  const rock = !t.water && rockAt(qx, qy, p, s);
  if (!rock && !t.water && (rockAt(qx - .18, qy - .3, p, s) || rockAt(qx - .35, qy - .55, p, s) && (ix + iy) % 2)) f *= .66;
  if (rock) {
    // Erde: Steintextur, nur im Schneebiom die Schneetextur
    const snow = t.mapColor === "#dcebf0", T = SETTINGS.terrain;
    const stone = p === "erde" && {
      texture: snow ? "boden/erde_biome" : "boden/erde", sx: 0,
      sy: snow ? 32 : height(qx, qy, s) > .3 ? T.mountainRowHigh : T.mountainRowLow
    };
    const paint = (col, k) => stone ? { t: stone, f: k, c: tint(col, k) } : tint(col, k);
    let r = p === "erde" ? (snow ? [228, 238, 244] : [138, 142, 150]) : rgb(PLANETS[p].rockColor);
    let level = 0;
    if (p === "erde") {
      const z = height(qx, qy, s), steps = [.225, .255, .285, .315, .345, .37];
      while (level < 5 && z > steps[level + 1]) level++;
      r = tint(r, .9 + level * .04);
      const low = steps[level];
      if (level && height(qx, qy + .2, s) <= low) return paint(r, hash(ix >> 1, 0, s + 110) > .5 ? .62 : .52);
      f = 1 + Math.max(-.28, Math.min(.3, (z - height(qx - .35, qy - .35, s)) * 7));
    } else f = 1;
    const line = SETTINGS.plateauLine;
    if (p === "erde" && level && height(qx, qy - line.width, s) <= [.225, .255, .285, .315, .345, .37][level] && height(qx, qy + .2, s) > [.225, .255, .285, .315, .345, .37][level]) return line.color;
    if (!rockAt(qx, qy + .34, p, s)) return paint(r, hash(ix >> 1, 0, s + 110) > .5 ? .58 : .47); // Felswand mit Rillen
    if (!rockAt(qx, qy + .4, p, s)) return paint(r, 1.35);
    if (!rockAt(qx, qy - .08, p, s)) return paint(r, 1.45);
    return paint(r, f * (noise(wx * 4, wy * 9, s + 107) > .66 ? .86 : h > .93 ? 1.14 : 1));
  }
  if (t.water && [[.13, 0], [-.13, 0], [0, .13], [0, -.13]].some(([a, b]) => !tileAt(Math.floor((qx + a) * 12), Math.floor((qy + b) * 12), p, s, 12).water)) return [178, 228, 240];
  if (t.texture && t.sx !== undefined) return { t, f, c: tint(c, f) };
  const patch = noise(qx * .9, qy * .9, s + 108) * .7 + noise(qx * 3, qy * 3, s + 109) * .3;
  f *= patch > .6 ? 1.09 : patch < .4 ? .91 : 1;
  if (h > .975) f *= .85; else if (h < .015) f *= 1.14;
  return tint(c, f);
}
const chunks = new Map();
function drawCell(o, v, x, y, s, i, j, part) {
  if (!Array.isArray(v)) {
    const image = img(v.t.texture);
    if (image && part > 1) {
      const sx = variant(Math.floor(x * 12 + (i + .5) / 4), Math.floor(y * 12 + (j + .5) / 4), s) * 16;
      o.drawImage(image, sx + i % 4 * 4, v.t.sy + j % 4 * 4, 4, 4, i * part, j * part, part, part);
      if (Math.abs(v.f - 1) > .03) {
        o.fillStyle = v.f < 1 ? `rgba(0,0,0,${1 - v.f})` : `rgba(255,255,255,${(v.f - 1) * .5})`;
        o.fillRect(i * part, j * part, part, part);
      }
      return true;
    }
    o.fillStyle = `rgb(${v.c.map(Math.round)})`; o.fillRect(i * part, j * part, part, part);
    return !!image;
  }
  o.fillStyle = `rgb(${v.map(Math.round)})`; o.fillRect(i * part, j * part, part, part);
  return true;
}
// res = 192: jedes Texturpixel 1:1 (16px je Unterfeld); res = 48: ruhige Fernansicht
// data = fertig berechnete Punkte aus dem Hintergrund (sonst wird hier gerechnet)
function chunk(x, y, p, s, res, data) {
  const c = document.createElement("canvas"); c.width = c.height = res;
  const o = c.getContext("2d"), part = res / ART;
  o.imageSmoothingEnabled = false;
  let complete = true;
  for (let j = 0; j < ART; j++)for (let i = 0; i < ART; i++) {
    const v = data ? unpackCell(data, j * ART + i) : pixel(x + (i + .5) / ART, y + (j + .5) / ART, p, s);
    if (v && !drawCell(o, v, x, y, s, i, j, part)) complete = false;
  }
  c.complete = complete;
  return c;
}

// Deko je Landschaft: Namen = Dateien in textures/deko/ (mehrfach = häufiger)
const SPRITES = {
  wueste: ["palme", "palme", "kaktus", "gras", "gras", "fels_wueste"],
  wiese: ["laubbaum", "busch", "busch", "gras", "gras", "blumen"],
  wald: ["laubbaum", "laubbaum", "tanne", "tanne", "busch"],
  eis: ["tanne", "fels_eis", "kristall_eis"],
  oase: ["palme", "laubbaum", "busch", "blumen"],
  merkur: ["fels_merkur", "fels_merkur", "saeule_merkur"],
  venus: ["wolke_venus_hell", "wolke_venus_dunkel", "kristall_venus"],
  mars: ["fels_mars", "fels_mars", "saeule_mars", "kristall_mars"],
  pluto: ["fels_pluto", "fels_pluto", "saeule_pluto", "kristall_pluto", "kristall_pluto"],
};
function decorSet(x, y, p, s) {
  if (floating(p) || Math.hypot(x, y) > PLANETS[p].radius - .5) return null;
  const warp = k => (noise(x * .55, y * .55, s + k) - .5) * (PLANETS[p].gas ? .8 : 1.3) + (noise(x * 2.2, y * 2.2, s + k + 20) - .5) * .35;
  x += warp(101); y += warp(102);
  const t = tileAt(Math.floor(x * 12), Math.floor(y * 12), p, s, 12);
  if (t.space || t.water) return null;
  if (p !== "erde") {
    const sprites = PLANETS[p].deko || SPRITES[PLANETS[p].ground] || SPRITES[p];
    if (!sprites) return null;
    return [sprites, rockAt(x, y, p, s) ? 0 : PLANETS[p].gas ? .07 : .11];
  }
  if (rockAt(x, y, p, s)) return null;
  if (isDesert(t)) { const o = oasisAt(x, y, s); return o < .8 ? null : o < 1.3 ? [SPRITES.oase, .85] : [SPRITES.wueste, .2] }
  if (t.mapColor === "#dcebf0") return [SPRITES.eis, .2];
  const row = (t.sy || 0) / 16 | 0;
  return t.mapColor ? [SPRITES.wiese, .2] : row === 6 ? [SPRITES.wald, noise(x / 2.6, y / 2.6, s + 501) > .52 ? .8 : .08] : row === 5 ? [SPRITES.wiese, .35] : null;
}

const decorCache = new Map(), SMALL = new Set();
function decorOf(x, y, p, s) {
  const key = p + s + ":" + x + "," + y; let list = decorCache.get(key); if (list) return list;
  list = [];
  for (let j = 0; j < 3; j++)for (let i = 0; i < 3; i++) {
    const h = k => hash(x * 3 + i, y * 3 + j, s + k), wx = x + (i + .15 + h(401) * .7) / 3, wy = y + (j + .15 + h(402) * .7) / 3, set = decorSet(wx, wy, p, s);
    if (!set || h(403) > set[1] * .75) continue;
    const n = h(404) * set[0].length | 0, sp = set[0][n], low = set[0] === SPRITES.wueste && n > 2 || set[0] === SPRITES.wiese && n > 0;
    list.push({ x: wx, y: wy, sp, size: (low ? .14 : .24) + h(405) * .08 });
  }
  if (decorCache.size > 6000) decorCache.clear(); decorCache.set(key, list); return list;
}
// Zeichnet Boden und Deko; neue Stücke werden über mehrere Bilder verteilt gebaut
function scenery(x0, y0, x1, y1) {
  const p = S.planet, s = seed(), start = performance.now();
  const at = (x, y) => [W / 2 + (x - camX) * zoom, H / 2 + (y - camY) * zoom];
  const m = terrain(p);
  pool.clearChunks();
  for (let y = y0; y <= y1; y++)for (let x = x0; x <= x1; x++) {
    const [px, py] = at(x, y), res = zoom >= 96 ? 192 : 48, key = p + s + ":" + res + ":" + terrainVersionFor(p) + ":" + x + "," + y, t = tileAt(x, y, p, s);
    if (!PLANETS[p].ring && Math.hypot(x + .5, y + .5) > PLANETS[p].radius + 1) continue;
    let c = chunks.get(key);
    const data = !c && pool.active ? pool.chunkData(p, s, x, y) : undefined;
    if(!c&&data!==null&&performance.now()-start<SETTINGS.rendering.decorationBuildBudgetMs){
      c = chunk(x, y, p, s, res, data);
      if (c.complete) chunks.set(key, c);
      if (chunks.size > (res > 48 ? 400 : 1500)) chunks.delete(chunks.keys().next().value);
    }
    if (c) { g.imageSmoothingEnabled = zoom < c.width; g.drawImage(c, px, py, zoom + .5, zoom + .5); g.imageSmoothingEnabled = false }
    else {
      if (!t.space) { g.fillStyle = t.color || t.mapColor || (PLANETS[p].colors || EARTH_TERRAIN_COLORS)[Math.min(9, (t.sy || 0) / 16 | 0)]; g.fillRect(px, py, zoom + .5, zoom + .5) }
      g.drawImage(m.c, (x + m.E) * m.n, (y + m.E) * m.n, m.n, m.n, px, py, zoom + .5, zoom + .5);
    }
  }
  const taken = cellsOf(p);
  const free = (x, y) => {
    const cx = Math.floor(x * 9), cy = Math.floor(y * 9);
    for (let dy = -2; dy <= 1; dy++)for (let dx = -1; dx <= 1; dx++)if (taken.has((cx + dx) + "," + (cy + dy))) return false; return true
  };
  for (let y = y0 - 1; PERF.decor && y <= y1 + 1; y++) {
    const row = []; for (let x = x0 - 1; x <= x1 + 1; x++)row.push(...decorOf(x, y, p, s));
    for (const d of row.sort((a, b) => a.y - b.y)) {
      if (!free(d.x, d.y)) continue;
      const size = zoom * d.size, [px, py] = at(d.x, d.y);
      if (!PLANETS[p].gas) { g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(px + size * .18, py, size * .34, size * .1, 0, 0, 7); g.fill() }
      const sp = img("deko/" + d.sp); if (sp) g.drawImage(sp, px - size / 2, py - size * .94, size, size);
    }
  }
}
// Mehrere Sternen- und Nebelschichten bewegen sich mit unterschiedlicher Parallaxe.
let skies = null, skyZoom = 1;
function spaceBackground(systemZoom) {
  if(systemZoom!==undefined)skyZoom=Math.max(1,systemZoom);
  if (!skies) {
    const makeLayer = (depth, tile, nebulae, stars, seed) => {
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = 512;
      const o = canvas.getContext("2d");
      for (let i = 0; i < nebulae; i++) {
        const x = 30 + hash(i, 1, seed) * 452, y = 30 + hash(i, 2, seed) * 452;
        const r = 35 + hash(i, 3, seed) * 100, v = o.createRadialGradient(x, y, 0, x, y, r);
        v.addColorStop(0, ["#4a2a7a30", "#1c4a8030", "#7a2a5a24", "#245c5830"][i % 4]);
        v.addColorStop(1, "#0000"); o.fillStyle = v; o.fillRect(x-r,y-r,r*2,r*2);
      }
      for (let i = 0; i < stars; i++) {
        const x = hash(i, 4, seed) * 508 | 0, y = hash(i, 5, seed) * 508 | 0;
        const bright = hash(i, 6, seed), color = ["#ffffff", "#a8c8ff", "#ffe0b0", "#8890b8"][hash(i, 7, seed) * 4 | 0];
        o.globalAlpha = .25 + bright * .75; o.fillStyle = color;
        o.fillRect(x, y, bright > .97 ? 2 : 1, bright > .97 ? 2 : 1);
        if (bright > .992) { o.fillRect(x - 2, y, 6, 1); o.fillRect(x, y - 2, 1, 6) }
      }
      o.globalAlpha = 1;
      return { canvas, depth, tile };
    };
    skies = [
      makeLayer(.18, 1200, 18, 0, 71),
      makeLayer(.55, 850, 14, 150, 117),
      makeLayer(1.2, 600, 5, 420, 163)
    ];
  }
  g.fillStyle="#070a1a";g.fillRect(0,0,W,H);
  const parallax=Math.log2(skyZoom)*32;
  for(const layer of skies){
    const {tile,depth,canvas}=layer;
    const ox=(((-camX*zoom*.04-parallax)*depth)%tile+tile)%tile-tile;
    const oy=(((-camY*zoom*.04-parallax*.5)*depth)%tile+tile)%tile-tile;
    for(let y=oy;y<H;y+=tile)for(let x=ox;x<W;x+=tile)g.drawImage(canvas,x,y,tile,tile);
  }
}
// Richtung von der Sonne zum Planeten, wie in der Systemübersicht
function sunSide() {
  const o = planets.find(o => o.k === S.planet);
  if (!o.p.orbit) return null;
  const [x, y] = orbitPosition(o);
  return { a: Math.atan2(y, x), r: PLANETS[S.planet].radius * zoom, x: W / 2 - camX * zoom, y: H / 2 - camY * zoom };
}
function castShadow() {
  const s = sunSide(); if (!s) return;
  const V = SETTINGS.systemView, len = s.r * 2 * V.shadowLength;
  g.save(); g.translate(s.x, s.y); g.rotate(s.a);
  const v = g.createLinearGradient(0, 0, len, 0); v.addColorStop(0, `rgba(0,0,0,${V.shadowAlpha})`); v.addColorStop(1, "#0000");
  g.fillStyle = v; g.beginPath(); g.moveTo(0, -s.r * .84); g.lineTo(len, -s.r * .4); g.lineTo(len, s.r * .4); g.lineTo(0, s.r * .84); g.fill();
  g.restore();
}
function nightSide() {
  const s = sunSide(); if (!s) return;
  const V = SETTINGS.systemView, half = s.r * (Math.abs(Math.cos(s.a)) + Math.abs(Math.sin(s.a)));
  const dx = Math.cos(s.a) * half, dy = Math.sin(s.a) * half;
  // Beim Heranzoomen schwächer, damit man noch bauen kann
  const fade = Math.max(V.closeShadow, Math.min(1, Math.min(W, H) / (s.r * 2)));
  const v = g.createLinearGradient(s.x - dx, s.y - dy, s.x + dx, s.y + dy);
  v.addColorStop(.35, "rgba(0,0,12,0)"); v.addColorStop(.75, `rgba(0,0,12,${V.nightAlpha * fade})`);
  g.save(); g.fillStyle = v; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); g.restore();
}
function space() {
  spaceBackground();
  castShadow();
  if (S.planet !== "saturn") { // Atmosphäre: drei zarte Ringe
    const r = PLANETS[S.planet].radius * zoom, w = Math.min(60, r * .02);
    for (let i = 0; i < 3; i++) { g.strokeStyle = (S.planet === "sonne" ? ["#ffb02a88", "#ff8a1a50", "#ff6a0028"] : ["#7fc4ff55", "#7fc4ff30", "#7fc4ff16"])[i]; g.lineWidth = w; g.beginPath(); g.arc(W / 2 - camX * zoom, H / 2 - camY * zoom, r + w * (i + .5), 0, 7); g.stroke() }
  }
}
// Plattformen unter Gebäuden im All: erst alle Unterseiten, dann alle Decks, so verschmelzen Nachbarn
function platforms(o, cells) {
  const T = SETTINGS.station, reach = (T.platformSize - 1) / 2, parts = new Map();
  for (const [x, y, w] of cells) for (let j = -reach; j <= reach; j++)for (let i = -reach; i <= reach; i++)
    parts.set(Math.round((x - cells[0][0]) / w * 3 + i * 3) + "," + Math.round((y - cells[0][1]) / w * 3 + j * 3) + "," + Math.round(w), [x + i * w, y + j * w, w]);
  const list = [...parts.values()];
  for (const [x, y, w] of list) { const e = w * .2; o.fillStyle = "#252b3d"; o.fillRect(x - e, y + w, w + 2 * e, w * .45); o.fillStyle = "#5ad8ff"; o.fillRect(x + w * .4, y + w * 1.3, w * .2, w * .1) }
  for (const [x, y, w] of list) {
    const e = w * .2; o.fillStyle = "#6d7690"; o.fillRect(x - e, y - e, w + 2 * e, w + 2 * e); o.fillStyle = "#8b95b0"; o.fillRect(x, y, w, w);
    o.fillStyle = "#b9c3da"; for (const [a, b] of [[.08, .08], [.84, .08], [.08, .84], [.84, .84]]) o.fillRect(x + w * a, y + w * b, w * .08, w * .08)
  }
  // Wege: Kreuz durch jedes Feld, Nachbarn verbinden sich
  for (const [color, part] of [[T.pathColor, T.pathWidth], [T.lineColor, T.pathWidth * .12]]) {
    o.fillStyle = color;
    for (const [x, y, w] of list) {
      const t = w * part;
      o.fillRect(x, y + w / 2 - t / 2, w, t); o.fillRect(x + w / 2 - t / 2, y, t, w);
    }
  }
}
const offPlanet = (wx, wy, k) => k !== "saturn" && Math.hypot(wx, wy) > PLANETS[k].radius;
// Weicher dunkler Bildrand
function vignette() {
  nightSide();
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .6);
  v.addColorStop(0, "#0000"); v.addColorStop(1, "#1008005c"); g.fillStyle = v; g.fillRect(0, 0, W, H);
}

const BDIR = "gebaeude/einzeln/";
// Wo das Bild eines Gebäudes liegt. size = Breite der Grundfläche in Pixeln, depth = ihre Höhe
function spriteRect(d, x, y, size, depth = size) {
  // Wasserräder: 72er-Bild mittig über dem 48er-Feld
  if (d?.directions) return { x: x - size * .25, y: y - depth * .25, w: size * 1.5, h: size * 1.5 };
  const B = SETTINGS.buildings, w = size * B.spriteScale3d, h = w * (d?.aspect || 1);
  return { x: x + size / 2 - w / 2, y: y + depth * B.bottomOffsetY - h, w, h };
}
const sheetDefs = new Map(), dimmed = new Map();
function defOfSheet(k) {
  if (!sheetDefs.has(k)) sheetDefs.set(k, Object.values(BUILDINGS).find(d => d.texture === k || d.directions && k.startsWith(d.texture + "_")));
  return sheetDefs.get(k);
}
// Der Helligkeitsfilter ist teuer: nur einmal je Texturblatt anwenden
function dimSheet(k, s) {
  let c = dimmed.get(k);
  if (!c) {
    c = document.createElement("canvas"); c.width = s.naturalWidth; c.height = s.naturalHeight;
    const o = c.getContext("2d"); o.filter = `brightness(${SETTINGS.rocket.brightness})`; o.drawImage(s, 0, 0);
    dimmed.set(k, c);
  }
  return c;
}
function drawBuilding(o, k, frame, row, x, y, size, depth = size) {
  const s = img(BDIR + k); if (!s) return false;
  const d = defOfSheet(k);
  const n = s.naturalWidth / 4, aspect = d?.aspect || 1, B = SETTINGS.buildings, r = spriteRect(d, x, y, size, depth);
  o.fillStyle = "#00000040"; o.beginPath(); o.ellipse(x + size * .5, y + depth * B.shadowOffsetY, size * B.spriteScale3d * B.shadowWidth, depth * B.shadowHeight, 0, 0, 7); o.fill();
  const dim = k === "rocket" || k === "transport"; // Stationen mit Rakete
  o.drawImage(dim ? dimSheet(k, s) : s, frame * n, row * n * aspect, n, n * aspect, r.x, r.y, r.w, r.h);
  return true;
}
// Übersicht beim Rauszoomen: derselbe Boden in klein, Zeile für Zeile aufgebaut
const overviews = new Map(), OV = 6;
function overview(k) {
  const s = seedOf(k), key = k + s + ":" + terrainVersionFor(k), E = planetExtent(k);
  let v = overviews.get(key);
  if (!v) {
    const c = document.createElement("canvas"); c.width = c.height = E * 2 * OV;
    overviews.set(key, v = { c, E, row: 0, done: false });
    if (overviews.size > 3) overviews.delete(overviews.keys().next().value);
  }
  const o = v.c.getContext("2d"), w = v.c.width, start = performance.now();
  if (pool.active) { if (!v.asked) { v.asked = true; pool.grid(v, o, k, s, E, OV, 1) } }
  else while (v.row < w && performance.now() - start < 9) {
    const d = o.createImageData(w, 1);
    for (let i = 0; i < w; i++) { const p = pixel(-E + (i + .5) / OV, -E + (v.row + .5) / OV, k, s); const q = p && (p.c || p); if (q) d.data.set([q[0], q[1], q[2], 255], i * 4) }
    o.putImageData(d, 0, v.row++);
  }
  if (v.row >= w && !v.done) {
    v.done = true;
    for (let y = -E; y < E; y++)for (let x = -E; x < E; x++) {
      const h = n => hash(x, y, s + n), wx = x + h(411), wy = y + h(412), set = decorSet(wx, wy, k, s);
      const sp = set && h(413) < set[1] && img("deko/" + set[0][h(414) * set[0].length | 0]); if (sp) o.drawImage(sp, (wx + E) * OV - 3, (wy + E) * OV - 5, 6, 6);
    }
  }
  return v;
}
