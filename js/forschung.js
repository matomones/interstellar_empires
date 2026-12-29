// Forschung: Labore verbrauchen nach und nach die Kosten aus dem Lager ihres Planeten
const TECHS = SETTINGS.research.techs, BRANCHES = SETTINGS.research.branches || {};
// Zweig einer Forschung (Name und Farbe aus settings.js), mit Ersatz bei fehlendem Eintrag
const branchOf = t => BRANCHES[t.branch] || { name: "", color: "#8d97c4" };
const needs = t => t.requires || [];
const researched = id => S.cheats.research || S.research.done.includes(id);
const bonus = key => Object.entries(TECHS).reduce((f, [id, t]) => f * (researched(id) && t.effect?.[key] || 1), 1);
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
const techIcon = t => t.unlock ? art(t.unlock[0], "40px") : `<img class="tech-img" src="textures/icons/Forschung.png" alt="">`;
const percent = id => Math.floor((S.research.progress[id] || 0) * 100);
let lastBox = "", lastTree = "";
function researchUi() {
  const id = S.research.active, t = TECHS[id];
  const box = `<img src="textures/icons/Forschung.png" alt=""><span><b>${t ? t.name + " " + percent(id) + " %" : "Forschung"}</b><small>${t ? researchState || "läuft" : "T: Forschung wählen"}</small></span>` +
    `<i class="meter"><i style="width:${t ? percent(id) : 0}%"></i></i>`;
  if (box !== lastBox) $("labbox").innerHTML = lastBox = box;
  if (!$("research").hidden) renderTree();
}
const NODE = { w: 210, h: 156, gapX: 50, gapY: 18 };
function renderTree() {
  const x = t => t.col * (NODE.w + NODE.gapX), y = t => t.row * (NODE.h + NODE.gapY);
  const width = Math.max(...Object.values(TECHS).map(x)) + NODE.w, height = Math.max(...Object.values(TECHS).map(y)) + NODE.h;
  let lines = "", nodes = "";
  for (const [id, t] of Object.entries(TECHS)) {
    for (const r of needs(t)) {
      const from = TECHS[r];
      const fx = x(from), tx = x(t), fy = y(from) + NODE.h / 2, ty = y(t) + NODE.h / 2;
      let path;
      if (tx > fx) {
        const start = fx + NODE.w, end = tx, rail = fx + NODE.w + NODE.gapX / 2;
        path = `M${start} ${fy}H${rail}V${ty}H${end}`;
      } else if (tx < fx) {
        const start = fx, end = tx + NODE.w, rail = tx + NODE.w + NODE.gapX / 2;
        path = `M${start} ${fy}H${rail}V${ty}H${end}`;
      } else {
        const rail = fx === 0 ? fx + NODE.w + NODE.gapX / 2 : fx - NODE.gapX / 2;
        const port = fx === 0 ? fx + NODE.w : fx;
        path = `M${port} ${fy}H${rail}V${ty}H${port}`;
      }
      lines += `<path d="${path}" class="${researched(r) ? "done" : ""}" style="stroke:${branchOf(t).color}"/>`;
    }
    const done = researched(id), open = !done && needs(t).every(researched), active = S.research.active === id;
    const cost = Object.entries(t.cost || {}).map(([r, v]) => `<span>${v}${icon(r)}</span>`).join("");
    const state = done ? "Erforscht" : active ? "Läuft: " + percent(id) + " %" : open ? (percent(id) ? "Pausiert: " + percent(id) + " %" : "Verfügbar") : "Gesperrt";
    nodes += `<button data-t="${id}" class="${done ? "done" : active ? "on" : open ? "" : "locked"}" style="--branch:${branchOf(t).color};left:${x(t)}px;top:${y(t)}px;width:${NODE.w}px;height:${NODE.h}px">
      <span class="branch">${branchOf(t).name}</span>${techIcon(t)}<strong>${t.name}</strong><small>${t.text}</small><span class="cost">${cost}<span>${t.seconds} s</span></span><em>${state}</em></button>`;
  }
  const html = `<div class="tree-canvas" style="position:relative;width:${width}px;height:${height}px;margin:auto"><svg width="${width}" height="${height}">${lines}</svg>${nodes}</div>`;
  if (html !== lastTree) $("tree").innerHTML = lastTree = html;
  const labs = Object.keys(PLANETS).reduce((a, p) => a + labPower(p), 0);
  $("labs").textContent = (labs ? "Aktive Labore: " + +labs.toFixed(1) : "Baue ein Laboratorium (Struktur) und versorge es mit Strom.") + (researchState && S.research.active ? " – " + researchState : "");
}
function openResearch() { $("research").hidden = false; $("trans").hidden = true; $("store").hidden = true; $("tip").hidden = true; keys.clear(); renderTree() }
function closeResearch() { $("research").hidden = true }
// Legende der Zweige über dem Baum
$("tree").insertAdjacentHTML("beforebegin", `<ul id="branches">${Object.values(BRANCHES).map(b => `<li style="--branch:${b.color}">${b.name}</li>`).join("")}</ul>`);
$("labbox").onclick = openResearch;
$("researchClose").onclick = closeResearch;
let treeDrag = null, treeClickSuppressedUntil = 0;
const tree = $("tree");
tree.onpointerdown = e => {
  if (e.button !== 0) return;
  treeDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: tree.scrollLeft, top: tree.scrollTop, dragged: false };
  tree.setPointerCapture(e.pointerId);
};
tree.onpointermove = e => {
  if (!treeDrag || treeDrag.id !== e.pointerId) return;
  const dx = e.clientX - treeDrag.x, dy = e.clientY - treeDrag.y;
  if (Math.abs(dx) > 4 || Math.abs(dy) > 4) treeDrag.dragged = true;
  if (treeDrag.dragged) {
    tree.scrollLeft = treeDrag.left - dx;
    tree.scrollTop = treeDrag.top - dy;
  }
};
tree.onpointerup = tree.onpointercancel = e => {
  if (!treeDrag || treeDrag.id !== e.pointerId) return;
  if (treeDrag.dragged) treeClickSuppressedUntil = performance.now() + 250;
  treeDrag = null;
  if (tree.hasPointerCapture(e.pointerId)) tree.releasePointerCapture(e.pointerId);
};
tree.onclick = e => {
  if (performance.now() < treeClickSuppressedUntil) return;
  const id = e.target.closest("button[data-t]")?.dataset.t, t = TECHS[id];
  if (!t || researched(id) || !needs(t).every(researched)) return;
  S.research.active = S.research.active === id ? null : id; researchState = ""; save(); ui();
};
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
