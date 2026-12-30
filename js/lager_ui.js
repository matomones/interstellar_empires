// Lager-Menü: Bestand, Raten, Limits und Entsorgen für den aktuellen Planeten. Werte: SETTINGS.storageMenu
let storeTimer = 0;
const RES_COLORS = { wood: "#b5713c", stone: "#9a9ca8", iron: "#c9d2e0", gold: "#ffc820", copper: "#d9773f", circuit: "#39b878", gear: "#9a6fd8", steel: "#4f86b0", crystal: "#6ff0ff" };
function openStorage() {
  const box = $("store"), planet = S.planet, M = SETTINGS.storageMenu, T = SETTINGS.transportMenu;
  const stock = r => S.res[planet][r] || 0, limits = S.limits[planet];
  let selected = SETTINGS.resources[0].id, group = "all";
  const color = r => RES_COLORS[r] || "#8fa4e0", amount = v => Math.floor(v).toLocaleString("de-DE");
  const tab = (id, name, image) => `<button data-g="${id}">${image}<span>${name}</span></button>`;
  $("trans").hidden = true; $("tip").hidden = true; keys.clear();
  box.className = "dlg"; box.style.setProperty("--transport-width", M.width);
  box.innerHTML = `<div class="head">${art("storage", "52px")}<div><h3>Lager</h3><p>Verwalte die Ressourcen auf ${PLANETS[planet].name}.</p></div>
      <span class="online">Online</span><button class="x" aria-label="Schließen">✕</button></div>
    <div class="body">
      <div class="right">
        <div class="panel overview"><div class="load"><span>Lagerplatz</span><b></b></div><div class="stack"></div><small class="space"></small></div>
        <div class="panel detail"></div>
      </div>
      <div class="right">
        <div class="search"><strong>Ressourcen</strong><input type="search" placeholder="Suchen …" aria-label="Ressource suchen"></div>
        <div class="groups">${tab("all", "Alle", art("storage", "22px"))}${Object.entries(T.groups).map(([id, x]) => tab(id, x.name, `<img src="textures/${x.icon}.png" alt="">`)).join("")}</div>
        <div class="panel list">${SETTINGS.resources.map(r => `<div class="res-row" data-r="${r.id}" tabindex="0" role="button"><img src="textures/${r.icon}.png" alt=""><div>${r.name}<small></small></div><b></b><span class="rate"></span></div>`).join("")}</div>
      </div>
    </div>
    <div class="foot">
      <div class="panel limit">Limit für <strong class="name"></strong>
        <div class="controls"><button data-d="-1" aria-label="Limit senken">−</button><input type="number" min="0" placeholder="kein Limit" aria-label="Limit"><button data-d="1" aria-label="Limit erhöhen">+</button><button class="none">Kein Limit</button></div></div>
      <div class="panel trash">Entsorgen: <strong class="name"></strong>
        <div class="controls"><input type="number" min="0" placeholder="Menge" aria-label="Menge zum Löschen"><button class="all">Alles</button><button class="danger">Löschen</button></div></div>
    </div>
    <div class="status"><span></span></div>`;
  const q = s => box.querySelector(s), all = s => box.querySelectorAll(s), say2 = t => q(".status span").textContent = t;
  const limitInput = q(".limit input"), trashInput = q(".trash input");
  // Netto je Sekunde und Aufschlüsselung nach Gebäudeart
  const flow = (flows, r) => {
    const parts = Object.entries(flows[r] || {});
    return { parts, plus: parts.reduce((a, [, v]) => a + Math.max(v, 0), 0), minus: parts.reduce((a, [, v]) => a + Math.min(v, 0), 0) };
  };
  const clock = s => s >= 3600 ? Math.floor(s / 3600) + " h " + Math.floor(s % 3600 / 60) + " min" : s >= 60 ? Math.floor(s / 60) + " min " + Math.floor(s % 60) + " s" : Math.ceil(s) + " s";
  // Prognose: wann ist die Ressource am Limit, das Lager voll oder der Vorrat leer?
  function forecast(r, net) {
    const free = capacity(planet) - totalResources(S.res[planet]), limit = limitOf(planet, r);
    if (stock(r) >= limit) return "Limit erreicht";
    if (net < -.001) return "leer in " + clock(stock(r) / -net);
    if (net > .001) {
      if (free <= 0) return "Lager voll";
      const toLimit = limit - stock(r);
      return toLimit < free ? "Limit in " + clock(toLimit / net) : isFinite(free) ? "Lager voll in ca. " + clock(free / net) : "wächst";
    }
    return "keine Änderung";
  }
  function refresh() {
    const flows = allFlows(), total = totalResources(S.res[planet]), cap = capacity(planet);
    q(".load b").textContent = amount(total) + " / " + (isFinite(cap) ? amount(cap) : "∞");
    // Balken: Anteil jeder Ressource am Lagerplatz
    const scale = isFinite(cap) ? Math.max(cap, total) : Math.max(total, 1);
    q(".stack").innerHTML = Object.keys(RES).filter(r => stock(r) >= 1).map(r => `<i style="width:${stock(r) / scale * 100}%;background:${color(r)}" title="${RES[r][0]}"></i>`).join("");
    const stores = Object.values(S.b[planet]).filter(b => !b.done && BUILDINGS[b.k].storage).length;
    q(".space").textContent = `Grundplatz ${SETTINGS.baseStorage} + ${stores} Lagergebäude`;
    for (const row of all(".res-row")) {
      const r = row.dataset.r, f = flow(flows, r), net = f.plus + f.minus, limit = limits[r];
      row.querySelector("b").textContent = amount(stock(r));
      row.querySelector("small").textContent = limit === undefined ? "kein Limit" : "Limit: " + amount(limit);
      const rate = row.querySelector(".rate");
      rate.innerHTML = net ? tag(net) + "/s" : "±0/s";
      row.classList.toggle("on", r === selected);
    }
    const f = flow(flows, selected), net = f.plus + f.minus;
    q(".detail").innerHTML = `<h4>${icon(selected)} ${RES[selected][0]}</h4>
      <p><span>Produktion</span><span class="plus">+${f.plus.toFixed(2)}/s</span></p>
      <p><span>Verbrauch</span><span class="minus">−${Math.abs(f.minus).toFixed(2)}/s</span></p>
      ${f.parts.map(([k, v]) => `<p><small>${BUILDINGS[k].name}</small><small>${tag(v)}/s</small></p>`).join("")}
      <p><span>Prognose</span><span>${forecast(selected, net)}</span></p>`;
    for (const e of all(".name")) e.textContent = RES[selected][0];
    if (document.activeElement !== limitInput) limitInput.value = limits[selected] ?? "";
    const power = energyTotals(planet), online = q(".online");
    online.textContent = `Strom ${power.use}/${+power.make.toFixed(1)}`; online.classList.toggle("off", power.use > power.make || !!power.off);
  }
  function filter() {
    const text = q(".search input").value.trim().toLowerCase();
    for (const b of all(".groups button")) b.classList.toggle("on", b.dataset.g === group);
    for (const row of all(".res-row")) {
      const r = SETTINGS.resources.find(x => x.id === row.dataset.r);
      row.hidden = group !== "all" && r.group !== group || !r.name.toLowerCase().includes(text);
    }
  }
  const setLimit = v => {
    if (v === null) delete limits[selected]; else limits[selected] = Math.max(0, Math.floor(v));
    save(); refresh();
  };
  for (const row of all(".res-row")) {
    const pick = () => { selected = row.dataset.r; trashInput.value = ""; say2(""); limitInput.blur(); refresh() };
    row.onclick = pick; row.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick() } };
  }
  limitInput.oninput = () => setLimit(limitInput.value === "" ? null : +limitInput.value);
  for (const b of all(".limit [data-d]")) b.onclick = e => setLimit((limits[selected] ?? M.defaultLimit) + b.dataset.d * (e.shiftKey ? M.stepShift : M.step));
  q(".none").onclick = () => setLimit(null);
  q(".all").onclick = () => trashInput.value = Math.floor(stock(selected));
  q(".danger").onclick = () => {
    const wanted = Math.floor(+trashInput.value || 0);
    if (wanted <= 0) return say2("Gib zuerst eine Menge ein.");
    if (S.cheats.res) return say2("Bei unendlichen Ressourcen gibt es nichts zu löschen.");
    // "Alles" nimmt auch den Rest hinter dem Komma mit
    const gone = wanted >= Math.floor(stock(selected)) ? stock(selected) : wanted;
    S.res[planet][selected] -= gone; trashInput.value = ""; save(); ui(); refresh();
    say2(`${amount(gone)} ${RES[selected][0]} gelöscht`);
  };
  for (const b of all(".groups button")) b.onclick = () => { group = b.dataset.g; filter() };
  q(".search input").oninput = filter;
  q(".x").onclick = () => box.hidden = true;
  filter(); refresh(); box.hidden = false;
  clearInterval(storeTimer);
  storeTimer = setInterval(() => box.hidden || S.planet !== planet ? clearInterval(storeTimer) : refresh(), 500);
}
