// Vorschaubild eines Gebäudes: erstes Bild aus dem Texturblatt
function art(k, size) {
  const d = BUILDINGS[k], a = d.aspect || 1;
  return `<i class="art" style="background-image:url(textures/gebaeude/einzeln/${sheetName(k)}.png);background-size:400% 300%;width:calc(${size} / ${a});height:${size}"></i>`;
}
// Baumenü: Tabs links (Tasten 1, 2, 3 ...), Gebäude rechts, Info-Werkzeug
let activeTab = Object.keys(SETTINGS.buildMenu.categories)[0], infoAt = null;
function buildBar() {
  tool = null; infoAt = null; $("tip").hidden = true;
  const tabs = [...Object.entries(SETTINGS.buildMenu.categories), ["info", "Info"], ["remove", "Abreißen"]];
  $("tabs").innerHTML = "";
  tabs.forEach(([id, name], i) => {
    const b = document.createElement("button");
    b.dataset.tab = id; b.innerHTML = `<span>${name}</span><kbd>${i + 1}</kbd>`;
    b.onclick = () => openTab(id);
    $("tabs").appendChild(b);
  });
  $("bar").style.setProperty("--rows", SETTINGS.buildMenu.rows);
  $("trans").hidden = true; $("store").hidden = true; $("research").hidden = true;
  fillBar(); syncToolButtons();
}
function fillBar() {
  $("bar").innerHTML = ""; $("bar").scrollLeft = 0;
  for (const [k, d] of Object.entries(BUILDINGS)) {
    if (d.category !== activeTab || d.only && d.only !== S.planet) continue;
    const b = document.createElement("button");
    b.dataset.tool = k;
    b.classList.toggle("locked", lockedBuilding(k));
    b.innerHTML = `${art(k, "var(--toolbar-icon-size)")}<strong>${d.name}</strong>
      <span class="line">${d.energy ? `<span class="power"><img class="mini" src="textures/icons/Energie.png" alt="Strom">${d.energy}</span>` : d.power ? `<span class="plus"><img class="mini" src="textures/icons/Energie.png" alt="Strom">+${+powerMade(S.planet, k).toFixed(1)}</span>` : ""}${price(k, 1).map(([r, v]) => `<span data-r="${r}" data-v="${v}">${v}${icon(r)}</span>`).join("")}</span>`;
    b.onclick = () => { tool = tool === k ? null : k; msgUntil = 0; syncToolButtons(); ui() };
    $("bar").appendChild(b);
  }
}
function openTab(id) {
  msgUntil = 0; infoAt = null; $("tip").hidden = true;
  if (id === "info" || id === "remove") tool = tool === id ? null : id;
  else { activeTab = id; tool = null; fillBar() }
  syncToolButtons(); ui();
}
function syncToolButtons() {
  // Bei Info und Abreißen gibt es nichts zu bauen: Gebäudeleiste ausblenden
  $("bar").hidden = tool === "info" || tool === "remove";
  for (const b of $("bar").children) b.classList.toggle("on", b.dataset.tool === tool);
  for (const b of $("tabs").children) b.classList.toggle("on", b.dataset.tab === (tool === "info" || tool === "remove" ? tool : activeTab));
}
function selectToolByKey(e) {
  if (!playing || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.code === "KeyT" && !e.ctrlKey && !e.metaKey && !e.altKey) return $("research").hidden ? openResearch() : closeResearch();
  if (!$("research").hidden) { if (e.code === "Escape") closeResearch(); return }
  if (e.code === "Escape") { $("trans").hidden = true; $("store").hidden = true; tool = null; infoAt = null; $("tip").hidden = true; msgUntil = 0; syncToolButtons(); ui(); return }
  if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), b = m && $("tabs").children[m[1] - 1];
  if (b) { e.preventDefault(); openTab(b.dataset.tab) }
}
$("bar").addEventListener("wheel", e => { e.preventDefault(); $("bar").scrollLeft += e.deltaY || e.deltaX }, { passive: false });
// Werte des gesamten Komplexes unter dem Mauszeiger
function showInfo(p) { infoAt = p; renderInfo() }
function renderInfo() {
  const tip = $("tip");
  if (!playing || tool !== "info" || !infoAt) { tip.hidden = true; return }
  const x = Math.floor((camX + (infoAt.x - W / 2) / zoom) * BUILD_GRID_MAX), y = Math.floor((camY + (infoAt.y - H / 2) / zoom) * BUILD_GRID_MAX);
  const key = cellsOf(S.planet).get(x + "," + y), w = key && werke(S.planet).byKey.get(key);
  if (!w) { tip.hidden = true; return }
  const d = BUILDINGS[w.k], total = w.felder.length, speed = outputFactor(S.planet, d);
  const near = supplied(S.planet), keys = w.felder.map(([a, c]) => a * w.size + "," + c * w.size);
  const stored = d.make ? keys.filter(k => near.has(k)) : keys, powers = stored.map(k => powerOf(S.planet, k));
  // n = Gebäude, die arbeiten können, gewichtet mit ihrem Stromanteil
  const n = powers.reduce((a, p) => a + p, 0);
  const list = (o, f) => Object.entries(o || {}).map(([r, v]) => `<span>${+(v * n * f(r)).toFixed(2)}${icon(r)}/s</span>`).join("") || "<span>–</span>";
  const stop = !d.make ? "" : !stored.length ? "kein Lager in Reichweite" : !n ? "kein Strom" : !speed ? "kein Vorkommen" : totalResources(inv()) >= capacity(S.planet) ? "Lager voll" : atLimit(S.planet, d) ? "Limit erreicht" :
    !S.cheats.res && Object.keys(d.use || {}).some(r => inv()[r] <= 0.05) ? "Material fehlt" : "";
  const eff = stop ? 0 : Math.round(speed * 100 * n / total), row = (name, value) => `<p><em>${name}</em>${value}</p>`;
  tip.innerHTML = `<header>${art(w.k, "48px")}<strong>${d.name} × ${total}</strong></header>` +
    (d.make ? row("Verbraucht", list(d.use, () => speed)) + row("Produziert", list(d.make, r => resourceFactor(S.planet, r))) +
      row("Effizienz", `<span>${eff} %</span>`) + `<div class="meter"><div style="width:${Math.min(100, eff)}%"></div></div>` + (!stop && stored.length < total ? `<p class="minus">${total - stored.length} ohne Lager in Reichweite</p>` : "") + (!stop && n < stored.length ? `<p class="minus">Zu wenig Strom</p>` : "") + (stop ? `<p class="minus">${stop}</p>` : "") :
      d.storage ? row("Lagerplatz", `<span>+${d.storage * total}</span>`) + "<p>Linksklick: Lager verwalten</p>" : w.k === "rocket" && SETTINGS.rocket.padLaunch ? "<p>Linksklick: Rakete starten</p>" : w.k === "transport" ? "<p>Linksklick: Transport öffnen</p>" : w.k === "lab" ? "<p>Linksklick: Forschung öffnen</p>" : d.mast || d.power ? "" : "<p>Keine Produktion</p>");
  const net = energy(S.planet).of.get(keys[0]);
  if (d.energy) tip.innerHTML += row("Strombedarf", `<span>${d.energy * total}</span>`);
  if (d.mast || d.power) tip.innerHTML += (d.power ? row("Erzeugt", `<span>${+powerMade(S.planet, w.k).toFixed(1)} Strom</span>`) : "") +
    (net ? row("Netz", `<span>${+net.use.toFixed(1)}/${+net.make.toFixed(1)} Strom</span>`) : '<p class="minus">An keinem Mast</p>');
  tip.hidden = false;
  tip.style.left = Math.min(infoAt.x + 14, W - tip.offsetWidth - 6) + "px";
  tip.style.top = Math.max(6, infoAt.y - tip.offsetHeight - 10) + "px";
}
setInterval(renderInfo, 300);
