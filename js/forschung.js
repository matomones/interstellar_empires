// Forschung: Labore verbrauchen nach und nach die Kosten aus dem Lager ihres Planeten
const TECHS = SETTINGS.research.techs, BRANCHES = SETTINGS.research.branches || {};
// Zweig einer Forschung (Name und Farbe aus settings.js), mit Ersatz bei fehlendem Eintrag
const branchOf = t => BRANCHES[t.branch] || { name: "", color: "#8d97c4" };
const needs = t => t.requires || [];
const researched = id => S.cheats.research || S.research.done.includes(id);
// Gemerkt, bis sich der Forschungsstand ändert (wird sehr oft abgefragt)
let bonusDone = null, bonusState = "", bonusMemo = new Map();
function bonus(key) {
  const state = S.research.done.length + ":" + !!S.cheats.research;
  if (S.research.done !== bonusDone || state !== bonusState) { bonusDone = S.research.done; bonusState = state; bonusMemo = new Map() }
  let f = bonusMemo.get(key);
  if (f === undefined) bonusMemo.set(key, f = Object.entries(TECHS).reduce((f, [id, t]) => f * (researched(id) && t.effect?.[key] || 1), 1));
  return f;
}
const lockedBuilding = k => SETTINGS.research.locks && Object.entries(TECHS).some(([id, t]) => t.unlock?.includes(k) && !researched(id));
// Anzahl Labore mit Strom (bei Strommangel anteilig)
const labPower = planet => Object.entries(S.b[planet]).reduce((a, [key, b]) => a + (b.k === "lab" && !b.done ? powerOf(planet, key) : 0), 0);
let researchState = "";
function researchStep(dt) {
  const id = S.research.active, t = TECHS[id];
  if (!t) return;
  let labs = 0, worked = false;
  for (const planet in PLANETS) {
    const power = labPower(planet), done = S.research.progress[id] || 0;
    if (!power || done >= 1) continue;
    labs += power;
    const part = Math.min(1 - done, dt * power / t.seconds), stock = S.res[planet], cost = Object.entries(t.cost || {});
    if (!S.cheats.res && cost.some(([r, v]) => stock[r] < v * part)) continue;
    if (!S.cheats.res) for (const [r, v] of cost) stock[r] -= v * part;
    S.research.progress[id] = done + part; worked = true;
  }
  researchState = worked ? "" : labs ? "Material fehlt" : "Kein Labor mit Strom";
  if ((S.research.progress[id] || 0) >= .99999) finishResearch(id);
}
function finishResearch(id) {
  S.research.done.push(id); delete S.research.progress[id]; S.research.active = null;
  energyCache.clear(); supplyCache.clear(); save();
  if (playing) { const keep = tool; fillBar(); tool = keep; syncToolButtons(); say("Erforscht: " + TECHS[id].name) }
}
const techIcon = t => t.unlock ? art(t.unlock[0], "40px") : `<img src="textures/icons/Forschung.png" alt="">`;
const percent = id => Math.floor((S.research.progress[id] || 0) * 100);
const available = id => !researched(id) && needs(TECHS[id]).every(researched);
const stateOf = id => researched(id) ? "Erforscht" : S.research.active === id ? "Läuft: " + percent(id) + " %" :
  !available(id) ? "Gesperrt" : percent(id) ? "Pausiert: " + percent(id) + " %" : "Verfügbar";
let lastBox = "", picked = null, branchFilter = "all", treeZoom = 1;
function researchUi() {
  const id = S.research.active, t = TECHS[id];
  const box = `<img src="textures/icons/Forschung.png" alt=""><span><b>${t ? t.name + " " + percent(id) + " %" : "Forschung"}</b><small>${t ? researchState || "läuft" : "T: Forschung wählen"}</small></span>` +
    `<i class="meter"><i style="width:${t ? percent(id) : 0}%"></i></i>`;
  if (box !== lastBox) $("labbox").innerHTML = lastBox = box;
  if (!$("research").hidden) refreshResearch();
}
// Anordnung: Spalte = Tiefe im Baum, jeder Zweig bekommt eigene Zeilen
let treeLayout = null;
function layoutTree() {
  if (treeLayout) return treeLayout;
  const depth = {}, deep = id => depth[id] ??= needs(TECHS[id]).reduce((a, r) => Math.max(a, deep(r) + 1), 0);
  const ids = Object.keys(TECHS).sort((a, b) => deep(a) - deep(b)), pos = {};
  let top = 0;
  for (const branch of new Set([...Object.keys(BRANCHES), ...ids.map(i => TECHS[i].branch)])) {
    const used = new Set();
    let rows = 0;
    for (const id of ids.filter(i => TECHS[i].branch === branch)) {
      // Möglichst in der Zeile der Voraussetzung aus demselben Zweig bleiben
      const parent = needs(TECHS[id]).find(r => TECHS[r].branch === branch);
      const want = parent ? pos[parent].row - top : 0;
      let row = used.has(want + "," + depth[id]) ? 0 : want;
      while (used.has(row + "," + depth[id])) row++;
      used.add(row + "," + depth[id]); rows = Math.max(rows, row + 1);
      pos[id] = { col: depth[id], row: top + row };
    }
    top += rows;
  }
  return treeLayout = pos;
}
// Linien laufen nur durch die Lücken zwischen den Kästen
function drawTree() {
  const box = $("research"), N = SETTINGS.research.node, pos = layoutTree(), pad = 14;
  const x = id => pad + pos[id].col * (N.w + N.gapX), y = id => pad + pos[id].row * (N.h + N.gapY);
  const width = Math.max(...Object.keys(TECHS).map(x)) + N.w + pad, height = Math.max(...Object.keys(TECHS).map(y)) + N.h + pad;
  const lines = [];
  let nodes = "";
  for (const [id, t] of Object.entries(TECHS)) {
    for (const r of needs(t)) {
      const x0 = x(r) + N.w, y0 = y(r) + N.h / 2, x3 = x(id), y3 = y(id) + N.h / 2;
      const path = pos[id].col === pos[r].col + 1 ? `M${x0} ${y0}h${N.gapX / 2}V${y3}H${x3}` :
        `M${x0} ${y0}h${N.gapX / 2}V${y(id) - N.gapY / 2}H${x3 - N.gapX / 2}V${y3}H${x3}`;
      const hot = id === picked, color = hot ? "#ffc400" : researched(r) ? branchOf(t).color : "#39457a";
      lines.push([hot ? 2 : researched(r) ? 1 : 0, `<path d="${path}" stroke="${color}"/>`]);
    }
    const cls = [researched(id) ? "done" : S.research.active === id ? "on" : available(id) ? "" : "locked",
      id === picked ? "sel" : "", branchFilter !== "all" && t.branch !== branchFilter ? "dim" : ""].join(" ");
    nodes += `<button class="node ${cls}" data-t="${id}" style="--branch:${branchOf(t).color};left:${x(id)}px;top:${y(id)}px;width:${N.w}px;height:${N.h}px">${techIcon(t)}<strong>${t.name}</strong><em>${stateOf(id)}</em></button>`;
  }
  setHtml(box.querySelector(".tree"), `<div class="canvas"><div class="zoomer" data-w="${width}" data-h="${height}" style="width:${width}px;height:${height}px"><svg width="${width}" height="${height}">${lines.sort((a, b) => a[0] - b[0]).map(l => l[1]).join("")}</svg>${nodes}</div></div>`);
  scaleTree();
}
function scaleTree() {
  const canvas = $("research").querySelector(".canvas"), inner = canvas.firstElementChild;
  inner.style.transform = `scale(${treeZoom})`;
  canvas.style.width = inner.dataset.w * treeZoom + "px"; canvas.style.height = inner.dataset.h * treeZoom + "px";
}
// Zoomen um einen Bildschirmpunkt: die Stelle unter Maus oder Fingern bleibt stehen
function zoomTree(factor, px, py) {
  const view = $("research").querySelector(".tree"), canvas = view.firstElementChild, Z = SETTINGS.research.zoom;
  const box = view.getBoundingClientRect(), before = canvas.getBoundingClientRect(), old = treeZoom;
  px ??= box.left + box.width / 2; py ??= box.top + box.height / 2;
  treeZoom = Math.max(Z.min, Math.min(Z.max, treeZoom * factor));
  const x = (px - before.left) / old, y = (py - before.top) / old;
  scaleTree();
  const after = canvas.getBoundingClientRect();
  view.scrollLeft += after.left + x * treeZoom - px; view.scrollTop += after.top + y * treeZoom - py;
}
// Nur neu schreiben, wenn sich etwas geändert hat (Klicks und Scrollposition bleiben erhalten)
const setHtml = (el, html) => { if (el.lastHtml !== html) el.innerHTML = el.lastHtml = html };
function drawDetail() {
  const box = $("research"), t = TECHS[picked], stock = S.res[S.planet];
  const effects = t.unlock ? t.unlock.map(k => `<p><span>Schaltet frei</span><span>${BUILDINGS[k].name}</span></p>`).join("") : "";
  const cost = Object.entries(t.cost || {}).map(([r, v]) => `<p><span>${icon(r)} ${RES[r][0]}</span><span class="${researched(picked) || S.cheats.res || stock[r] >= v ? "plus" : "minus"}">${S.cheats.res ? "∞" : Math.floor(stock[r])} / ${v}</span></p>`).join("") || "<p>Keine Materialkosten</p>";
  const pre = needs(t).map(r => `<p class="link" data-go="${r}"><span>${TECHS[r].name}</span><span class="${researched(r) ? "plus" : "minus"}">${researched(r) ? "✔" : "fehlt"}</span></p>`).join("") || "<p>Keine</p>";
  setHtml(box.querySelector(".detail"), `<header>${techIcon(t)}<div style="--branch:${branchOf(t).color}"><h4>${t.name}</h4><small>${branchOf(t).name}</small></div></header>
    <p>${t.text}</p>${effects}<h5>Material (Vorrat ${PLANETS[S.planet].name})</h5>${cost}<p><span>Dauer mit 1 Labor</span><span>${t.seconds} s</span></p><h5>Voraussetzungen</h5>${pre}`);
}
function refreshResearch() {
  const box = $("research"), q = s => box.querySelector(s);
  drawTree(); drawDetail();
  const labs = Object.keys(PLANETS).reduce((a, p) => a + labPower(p), 0), online = q(".online");
  online.textContent = labs ? "Labore: " + +labs.toFixed(1) : "Kein Labor"; online.classList.toggle("off", !labs);
  const id = S.research.active;
  q(".load span").textContent = id ? "Aktuell: " + TECHS[id].name : "Keine Forschung aktiv";
  q(".load b").textContent = Object.keys(TECHS).filter(researched).length + " / " + Object.keys(TECHS).length + " erforscht";
  q(".bar i").style.width = (id ? percent(id) : 0) + "%";
  const go = q(".go");
  go.disabled = !available(picked);
  go.textContent = researched(picked) ? "Erforscht" : !available(picked) ? "Gesperrt" : id === picked ? "Pausieren" : "Erforschen";
  q(".status span").textContent = !labs ? "Baue ein Laboratorium (Struktur) und versorge es mit Strom." : id ? researchState : "";
  for (const b of box.querySelectorAll(".groups button")) b.classList.toggle("on", b.dataset.g === branchFilter);
}
// Ausgewählten Kasten in die Mitte scrollen
function focusTech(id) {
  const view = $("research").querySelector(".tree"), node = view.querySelector(`[data-t="${id}"]`);
  if (!node) return;
  const a = node.getBoundingClientRect(), b = view.getBoundingClientRect();
  view.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
  view.scrollTop += a.top + a.height / 2 - b.top - b.height / 2;
}
function openResearch() {
  const box = $("research"), ids = Object.keys(TECHS);
  $("trans").hidden = true; $("store").hidden = true; $("tip").hidden = true; keys.clear();
  picked = S.research.active || ids.find(available) || ids[0];
  branchFilter = "all";
  const tab = (id, name, color) => `<button data-g="${id}" style="--branch:${color}"><span>${name}</span></button>`;
  box.className = "dlg"; box.style.setProperty("--transport-width", SETTINGS.research.width);
  box.innerHTML = `<div class="head">${art("lab", "52px")}<div><h3>Forschung</h3><p>Wähle eine Technologie und starte die Forschung.</p></div>
      <span class="online">Online</span><button class="x" aria-label="Schließen">✕</button></div>
    <div class="body">
      <div class="panel mapbox"><div class="maphead"><div class="groups">${tab("all", "Alle", "#fff")}${Object.entries(BRANCHES).map(([id, b]) => tab(id, b.name, b.color)).join("")}</div><div class="zoombtns"><button data-z="-1" aria-label="Herauszoomen">−</button><button data-z="1" aria-label="Hineinzoomen">+</button></div></div><div class="tree"></div></div>
      <div class="panel detail"></div>
    </div>
    <div class="foot">
      <div class="panel"><div class="load"><span></span><b></b></div><div class="bar"><i></i></div></div>
      <button class="go"></button>
    </div>
    <div class="status"><span></span></div>`;
  const q = s => box.querySelector(s), view = q(".tree");
  const pick = id => { picked = id; refreshResearch() };
  q(".x").onclick = closeResearch;
  q(".go").onclick = () => {
    if (!available(picked)) return;
    S.research.active = S.research.active === picked ? null : picked; researchState = ""; save(); ui();
  };
  q(".detail").onclick = e => { const id = e.target.closest("[data-go]")?.dataset.go; if (id) { pick(id); focusTech(id) } };
  for (const b of box.querySelectorAll(".groups button")) b.onclick = () => {
    branchFilter = b.dataset.g; refreshResearch();
    const first = Object.keys(TECHS).find(id => TECHS[id].branch === branchFilter);
    if (first) focusTech(first);
  };
  // Ziehen verschiebt den Baum, ein Klick ohne Ziehen wählt aus, zwei Finger zoomen
  const fingers = new Map();
  let dragged = false;
  view.onpointerdown = e => {
    if (e.button !== 0) return;
    if (!fingers.size) dragged = false;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY });
  };
  view.onpointermove = e => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const now = { ...old, x: e.clientX, y: e.clientY }, other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    if (!dragged && (other || Math.hypot(now.x - old.startX, now.y - old.startY) > 5)) { dragged = true; view.setPointerCapture(e.pointerId) }
    if (!dragged) return;
    fingers.set(e.pointerId, now);
    const share = other ? 2 : 1;
    view.scrollLeft -= (now.x - old.x) / share; view.scrollTop -= (now.y - old.y) / share;
    const gap = other && Math.hypot(old.x - other.x, old.y - other.y);
    if (gap) zoomTree(Math.hypot(now.x - other.x, now.y - other.y) / gap, (now.x + other.x) / 2, (now.y + other.y) / 2);
  };
  view.onpointerup = view.onpointercancel = view.onpointerleave = e => fingers.delete(e.pointerId);
  view.addEventListener("wheel", e => {
    e.preventDefault();
    zoomTree(e.deltaY < 0 ? SETTINGS.research.zoom.step : 1 / SETTINGS.research.zoom.step, e.clientX, e.clientY);
  }, { passive: false });
  for (const b of box.querySelectorAll(".zoombtns button")) b.onclick = () => zoomTree(SETTINGS.research.zoom.step ** b.dataset.z);
  view.onclick = e => { const id = e.target.closest("[data-t]")?.dataset.t; if (id && !dragged) pick(id) };
  box.hidden = false; refreshResearch(); focusTech(picked);
}
function closeResearch() { $("research").hidden = true }
$("labbox").onclick = openResearch;
// Alte 1x1-Raketengebäude auf 2x2 vergrößern, wenn daneben Platz ist
function growOldBuildings() {
  const current = S.planet;
  for (const planet in PLANETS) {
    S.planet = planet;
    const all = S.b[planet];
    for (const [key, b] of Object.entries(all)) {
      const size = BUILDINGS[b.k].size;
      if (!size || b.level !== 2 || b.w === size[0] && b.h === size[1]) continue;
      const [w, h] = size, [x, y] = key.split(",").map(Number);
      delete all[key]; gridIndex.delete(planet);
      const spot = [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([a, c]) => [x + a, y + c])
        .find(([px, py]) => !overlapsBuilding(px, py, w, h) && !groundProblem(px, py, w, h, 1));
      const at = spot ? spot.join(",") : key;
      all[at] = spot ? { ...b, w, h } : b;
      for (const t of S.transports) if (t.from === planet && t.pad === key) t.pad = at;
      gridIndex.delete(planet);
    }
  }
  S.planet = current; save();
}
growOldBuildings();
