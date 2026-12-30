// Bauvorschau unter dem Mauszeiger und fliegende Baukosten
let hover = null;
function ghostCell() {
  if (!playing || !hover || !BUILDINGS[tool] || !$("research").hidden) return null;
  const [x, y] = cell(hover), [w, h] = sizeOf(tool, buildLevel());
  return { x, y, w, h, d: BUILDINGS[tool] };
}
const ghostCanvas = document.createElement("canvas");
function drawGhost() {
  const c = ghostCell();
  if (!c) return;
  const { x, y, d } = c, u = zoom / BUILD_GRID_MAX, w = c.w * u, h = c.h * u, aspect = d.aspect || 1;
  const bad = buildLevel() < 2 || !!blocker(x, y);
  // Sprite auf eine eigene Fläche zeichnen, damit nur das Gebäude rot wird
  const bw = Math.ceil(w * 1.5), bh = Math.ceil(w * aspect * 1.2 + h), r = devicePixelRatio || 1;
  ghostCanvas.width = bw * r; ghostCanvas.height = bh * r;
  const o = ghostCanvas.getContext("2d"), ox = (bw - w) / 2, oy = bh - h * 1.3;
  o.scale(r, r); o.imageSmoothingEnabled = false;
  const dir = d.needsWater ? Math.max(0, waterDir(x, y, c.w)) : 0;
  drawBuilding(o, sheetName(tool, dir), 0, 0, ox, oy, w, h);
  if (bad) { o.globalCompositeOperation = "source-atop"; o.fillStyle = SETTINGS.preview.blockedColor; o.fillRect(0, 0, bw, bh) }
  const px = W / 2 - camX * zoom + x * u, py = H / 2 - camY * zoom + y * u;
  const shift = d.needsWater && waterDir(x, y, c.w) >= 0 ? DIRS[dir].map(v => v * w * SETTINGS.energy.wheelOverhang) : [0, 0];
  g.save();
  g.globalAlpha = SETTINGS.preview.alpha;
  g.drawImage(ghostCanvas, px - ox + shift[0], py - oy + shift[1], bw, bh);
  g.strokeStyle = bad ? SETTINGS.preview.blockedColor : "#fff"; g.lineWidth = 2; g.strokeRect(px, py, w, h);
  g.restore();
}
const effects = [];
function spendEffect(x, y, w, h, cost) {
  const now = performance.now();
  if (effects.length > 40) effects.splice(0, effects.length - 40);
  cost.forEach(([r, v], i) => effects.push({
    planet: S.planet, x: (x + w / 2) / BUILD_GRID_MAX, y: (y + h / 2) / BUILD_GRID_MAX,
    r, v, start: now + i * 120, side: (i % 2 ? -1 : 1) * (30 + i * 14)
  }));
}
function drawEffects() {
  const E = SETTINGS.costEffect, now = performance.now(), size = E.fontSize;
  for (let i = effects.length - 1; i >= 0; i--) {
    const f = effects[i], p = (now - f.start) / (E.seconds * 1000);
    if (p >= 1) { effects.splice(i, 1); continue }
    if (p < 0 || f.planet !== S.planet) continue;
    const x = W / 2 + (f.x - camX) * zoom, y = H / 2 + (f.y - camY) * zoom, out = 1 - (1 - p) ** 2;
    const icon = img(RES[f.r][1]);
    g.save();
    g.globalAlpha = Math.min(1, (1 - p) * 2.5);
    for (let k = 0; k < E.sparks; k++) {
      const a = k / E.sparks * Math.PI * 2 + f.side, far = out * 34;
      if (icon) g.drawImage(icon, x + Math.cos(a) * far - 4, y + Math.sin(a) * far * .6 + p * p * 30 - 4, 8, 8);
    }
    g.font = `700 ${size}px "Pixelify Sans", monospace`; g.textAlign = "left"; g.textBaseline = "middle";
    const label = "-" + f.v, tw = g.measureText(label).width, bw = tw + size + 18, bh = size + 10;
    const bx = x + f.side * out - bw / 2, by = y - 16 - E.rise * out - bh / 2;
    g.fillStyle = "#1c1a10cc"; g.fillRect(bx, by, bw, bh);
    g.fillStyle = E.color; g.fillText(label, bx + 6, by + bh / 2 + 1);
    if (icon) g.drawImage(icon, bx + tw + 12, by + 5, size, size);
    g.restore();
  }
}
