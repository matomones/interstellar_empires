// Baut ein komplettes Werk. felder: [[x,y], ...] = alle zusammenhaengenden
// Felder derselben Fabrik und desselben Teams. team: 0 rot, 1 gruen, 2 blau.
const MASKEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 19, 23, 27, 31, 38, 39, 46, 47, 55, 63, 76, 77, 78, 79, 95, 110, 111, 127, 137, 139, 141, 143, 155, 159, 175, 191, 205, 207, 223, 239, 255];
const ATLAS = {"1x1": [0, 0], "2x1": [48, 0], "3x1": [144, 0], "4x1": [288, 0], "1x2": [0, 48], "2x2": [48, 48], "3x2": [144, 48], "2x3": [0, 144], "3x3": [96, 144]}; // Hausgroessen "BxH" -> Position in *_haeuser.png

function zeichneWerk(felder, team, frame) {
  if (felder.length < 2) return null; // einzelne Fabrik: normales Sprite
  const key = (x, y) => x + ',' + y;
  const da = new Set(felder.map(([x, y]) => key(x, y)));
  const sortiert = [...felder].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const x0 = Math.min(...felder.map(f => f[0])), y0 = Math.min(...felder.map(f => f[1]));
  const n = felder.length;

  // Groessere Werke duerfen groessere Haeuser bekommen
  const auswahl = n < 4 ? []
    : n < 9 ? [[2,1],[1,1]]
    : n < 16 ? [[2,2],[3,1],[2,1],[1,2],[1,1]]
    : [[3,3],[2,1],[3,2],[4,1],[2,2],[1,2],[2,3],[3,1],[1,1]];
  const maxDach = n < 4 ? 0 : n < 6 ? 1 : n < 9 ? 2 : Math.round(n * 0.5);
  const belegt = new Set(), haeuser = [];
  let dach = 0;
  for (const [x, y] of sortiert) {
    if (n < 9 && haeuser.length) break; // kleine Werke: hoechstens ein Haus
    for (let i = 0; i < auswahl.length; i++) {
      const [w, h] = auswahl[(i + haeuser.length) % auswahl.length];
      if (dach + w*h > maxDach) continue;
      let passt = true;
      for (let dy = -1; dy <= h && passt; dy++)
        for (let dx = -1; dx <= w && passt; dx++) {
          const innen = dx >= 0 && dx < w && dy >= 0 && dy < h;
          const ecke = (dx < 0 || dx === w) && (dy < 0 || dy === h);
          if (innen && !da.has(key(x+dx, y+dy))) passt = false;
          if (!ecke && belegt.has(key(x+dx, y+dy))) passt = false; // Abstand
        }
      if (!passt) continue;
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) belegt.add(key(x+dx, y+dy));
      haeuser.push({ x, y, w, h }); dach += w*h;
      break;
    }
  }

  const boden = [], oben = [];
  let offen = 0;
  for (const [x, y] of sortiert) {
    const hat = (dx, dy) => da.has(key(x+dx, y+dy));
    let m = (hat(0,-1)?1:0) | (hat(1,0)?2:0) | (hat(0,1)?4:0) | (hat(-1,0)?8:0);
    if ((m&1) && (m&2) && hat(1,-1)) m |= 16;
    if ((m&4) && (m&2) && hat(1,1)) m |= 32;
    if ((m&4) && (m&8) && hat(-1,1)) m |= 64;
    if ((m&1) && (m&8) && hat(-1,-1)) m |= 128;
    const i = MASKEN.indexOf(m);
    const feld = { x: x*48, y: y*48, sw: 48, sh: 48 };
    boden.push({ ...feld, datei: 'basis', sx: (i % 8)*48, sy: team*288 + Math.floor(i/8)*48 });
    if ((y - y0) % 4 === 0) {
      if (hat(-1,0)) boden.push({ ...feld, datei: 'band', sx: frame*48, sy: 0 });
      if (hat(1,0)) boden.push({ ...feld, datei: 'band', sx: frame*48, sy: 48 });
    }
    if (!belegt.has(key(x, y))) {
      const art = n < 4 ? 0 : [0,0,1,0,2][offen++ % 5]; // 0 Fabrik, 1 Lagerhof, 2 Stapler
      const f = (frame + (x - x0) + 3*(y - y0)) % 4;
      oben.push({ ...feld, datei: 'stationen', sx: f*48, sy: team*144 + art*48, reihe: y });
    }
  }
  for (const h of haeuser) {
    const [ax, ay] = ATLAS[h.w + 'x' + h.h];
    const f = (frame + h.x - x0) % 4;
    oben.push({ datei: 'haeuser', sx: f*480 + ax, sy: team*288 + ay, sw: h.w*48, sh: h.h*48,
                x: h.x*48, y: h.y*48, reihe: h.y + h.h - 1 });
  }
  oben.sort((a, b) => a.reihe - b.reihe);
  return [...boden, ...oben]; // genau in dieser Reihenfolge zeichnen
}
if (typeof module !== 'undefined') module.exports = { zeichneWerk };

// Zusammenhängende gleiche Gebäude je Planet
const werkCache = new Map();
function werke(planet) {
  if (werkCache.has(planet)) return werkCache.get(planet);
  const all = S.b[planet], seen = new Set(), list = [], byKey = new Map();
  for (const key in all) {
    if (seen.has(key) || all[key].done) continue;
    seen.add(key);
    const k = all[key].k, size = buildingSize(all[key]), todo = [key], w = { k, size, felder: [], frames: [] };
    while (todo.length) {
      const c = todo.pop(), [x, y] = c.split(",").map(Number);
      w.felder.push([x / size, y / size]); byKey.set(c, w);
      for (const [a, b] of NEAR) {
        const n = (x + a * size) + "," + (y + b * size);
        if (!seen.has(n) && all[n] && !all[n].done && BUILDINGS[k].fusion !== false && all[n].k === k && buildingSize(all[n]) === size) { seen.add(n); todo.push(n) }
      }
    }
    list.push(w);
  }
  const result = { list, byKey }; werkCache.set(planet, result); return result;
}
// Werke werden in Blöcken von 8x8 Feldern fertig zusammengesetzt und dann nur noch kopiert
const BLOCK = 8, werkBlocks = new Map(), werkIds = new WeakMap();
let werkCount = 0;
function werkBlock(w, ebenen, frame, bx, by, px) {
  if (!werkIds.has(w)) werkIds.set(w, ++werkCount);
  const key = werkIds.get(w) + ":" + frame + ":" + px + ":" + bx + "," + by;
  let c = werkBlocks.get(key);
  if (c !== undefined) return c;
  if (!w.parts) w.parts = [];
  let parts = w.parts[frame];
  if (!parts) {
    // Jede Ebene in alle Blöcke einsortieren, die sie berührt (Reihenfolge bleibt)
    parts = w.parts[frame] = new Map();
    for (const e of ebenen) for (let j = Math.floor(e.y / 48 / BLOCK); j <= Math.floor((e.y + e.sh - 1) / 48 / BLOCK); j++)
      for (let i = Math.floor(e.x / 48 / BLOCK); i <= Math.floor((e.x + e.sw - 1) / 48 / BLOCK); i++) {
        const id = i + "," + j; if (!parts.has(id)) parts.set(id, []); parts.get(id).push(e);
      }
  }
  const list = parts.get(bx + "," + by);
  let complete = true;
  c = null;
  if (list) {
    c = document.createElement("canvas"); c.width = c.height = BLOCK * px;
    const o = c.getContext("2d"), k = px / 48; o.imageSmoothingEnabled = false;
    for (const e of list) {
      const i = img("gebaeude/fusion/" + (e.datei === "band" ? "band" : textureOf(w.k) + "/" + e.datei));
      if (i) o.drawImage(i, e.sx, e.sy, e.sw, e.sh, (e.x - bx * BLOCK * 48) * k, (e.y - by * BLOCK * 48) * k, e.sw * k, e.sh * k);
      else complete = false;
    }
  }
  if (complete) {
    werkBlocks.set(key, c);
    if (werkBlocks.size > 700) werkBlocks.delete(werkBlocks.keys().next().value);
  }
  return c;
}
function zeichneWerke(now) {
  for (const w of werke(S.planet).list) {
    if (w.felder.length < 2) continue;
    // Werke außerhalb des Bildschirms ganz überspringen
    if (!w.box) w.box = w.felder.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + 1), Math.max(b[3], y + 1)], [Infinity, Infinity, -Infinity, -Infinity]);
    const u = zoom * w.size / 9, ox = W / 2 - camX * zoom, oy = H / 2 - camY * zoom;
    if (ox + w.box[0] * u > W || oy + (w.box[1] - 1) * u > H || ox + w.box[2] * u < 0 || oy + (w.box[3] + 1) * u < 0) continue;
    const speed = outputFactor(S.planet, BUILDINGS[w.k]), frame = speed && PERF.animations ? Math.floor(now * speed / 180) % 4 : 0;
    const ebenen = w.frames[frame] ||= zeichneWerk(w.felder, SETTINGS.fusion.color[w.k] || 0, frame);
    const size = u * BLOCK, px = Math.max(4, Math.min(48, Math.ceil(u * pixelRatio())));
    const x0 = Math.max(Math.floor(w.box[0] / BLOCK), Math.floor(-ox / size)), x1 = Math.min(Math.floor(w.box[2] / BLOCK), Math.floor((W - ox) / size));
    const y0 = Math.max(Math.floor((w.box[1] - 1) / BLOCK), Math.floor(-oy / size)), y1 = Math.min(Math.floor((w.box[3] + 1) / BLOCK), Math.floor((H - oy) / size));
    for (let y = y0; y <= y1; y++)for (let x = x0; x <= x1; x++) {
      const c = werkBlock(w, ebenen, frame, x, y, px);
      if (c) g.drawImage(c, ox + x * size, oy + y * size, size + .5, size + .5);
    }
  }
}
