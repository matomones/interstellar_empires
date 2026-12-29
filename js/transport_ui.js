// Menü der Transportstation: links Sonnensystem-Karte, rechts Ziel und Ladung. Werte: SETTINGS.transportMenu
let transTimer = 0;
function openTransport(pad) {
  $("store").hidden = true;
  const box = $("trans"), from = S.planet, station = S.b[from][pad], M = SETTINGS.transportMenu;
  if (station.done) return say("Die Station wird noch gebaut.");
  const targets = Object.keys(PLANETS).filter(k => k !== from && reachable(from, k) && !PLANETS[k].noBuild && !locked(PLANETS[k]));
  if (!targets.length) return say("Kein Ziel in diesem System frei.");
  const auto = station.auto;
  let to = targets.includes(auto?.to) ? auto.to : targets[0], group = "all";
  const system = PLANETS[from].system;
  const cargo = { ...auto?.cargo }, stock = r => Math.floor(S.res[from][r] || 0);
  const tab = (id, name, icon) => `<button data-g="${id}">${icon}<span>${name}</span></button>`;
  box.style.setProperty("--transport-width", M.width);
  box.style.setProperty("--map-planet", M.planetSize + "px");
  box.className = "dlg"; box.innerHTML = `<div class="head">${art("transport", "52px")}<div><h3>Transport-Station</h3><p>Wähle einen Zielplaneten und die zu transportierenden Ressourcen.</p></div>
      <span class="online">Online</span><button class="x" aria-label="Schließen">✕</button></div>
    <div class="body">
      <div class="panel mapbox"><div class="maphead"><strong>${SYSTEMS[system].name}</strong><span class="count"></span></div><div class="map"></div></div>
      <div class="right"><div class="panel target"></div>
        <div class="search"><strong>Ressourcen auswählen</strong><input type="search" placeholder="Suchen …" aria-label="Ressource suchen"></div>
        <div class="groups">${tab("all", "Alle", art("storage", "22px"))}${Object.entries(M.groups).map(([id, x]) => tab(id, x.name, `<img src="textures/${x.icon}.png" alt="">`)).join("")}</div>
        <div class="panel list">${SETTINGS.resources.map(r => `<div class="res-row" data-r="${r.id}"><img src="textures/${r.icon}.png" alt=""><div>${r.name}<small></small></div><span></span>
          <div class="stepper"><button data-d="-1" aria-label="${r.name} weniger">−</button><input type="number" min="0" aria-label="${r.name} Menge"><button data-d="1" aria-label="${r.name} mehr">+</button></div></div>`).join("")}</div>
      </div>
    </div>
    <div class="foot">
      <div class="panel"><div class="load"><span>Frachtkapazität</span><b></b></div><div class="bar"><i></i></div></div>
      <div class="panel mode">Transportmodus<select><option value="once">Einzeln</option><option value="auto">Automatisch</option></select>
        <label class="every">alle … Sekunden<input type="number" min="${SETTINGS.transport.autoMinSeconds}" value="${auto?.every || SETTINGS.transport.autoSeconds}"></label></div>
      <button class="go"><i></i>Transport starten</button>
    </div>
    <div class="status"><span></span><button class="stop">Automatik stoppen</button></div>`;
  const q = s => box.querySelector(s), all = s => box.querySelectorAll(s);
  const mode = q(".mode select"), seconds = q(".every input"), say2 = t => q(".status span").textContent = t;
  const sum = () => Object.values(cargo).reduce((a, v) => a + v, 0);
  // Menge setzen: nie über die Frachtkapazität, bei Einzelfahrten auch nie über den Vorrat
  const set = (r, v) => {
    const room = cargoMax() - (sum() - (cargo[r] || 0));
    const have = mode.value === "auto" || S.cheats.res ? Infinity : stock(r);
    v = Math.max(0, Math.floor(Math.min(v || 0, room, have)));
    if (v) cargo[r] = v; else delete cargo[r];
    refresh();
  };
  // Zahlen aktualisieren, ohne das Menü neu aufzubauen
  function refresh() {
    for (const row of all(".res-row")) {
      const r = row.dataset.r, input = row.querySelector("input");
      row.querySelector("small").textContent = "Verfügbar: " + (S.cheats.res ? "∞" : stock(r).toLocaleString("de-DE"));
      if (document.activeElement !== input) input.value = cargo[r] || 0;
    }
    q(".load b").textContent = sum() + " / " + cargoMax();
    q(".bar i").style.width = Math.min(100, sum() / cargoMax() * 100) + "%";
    const power = powerOf(from, pad), online = q(".online");
    online.textContent = power ? "Online" : "Kein Strom"; online.classList.toggle("off", !power);
    q(".every").hidden = mode.value !== "auto";
    q(".stop").hidden = !station.auto;
  }
  function filter() {
    const text = q(".search input").value.trim().toLowerCase();
    for (const b of all(".groups button")) b.classList.toggle("on", b.dataset.g === group);
    for (const row of all(".res-row")) {
      const r = SETTINGS.resources.find(x => x.id === row.dataset.r);
      row.hidden = group !== "all" && r.group !== group || !r.name.toLowerCase().includes(text);
    }
  }
  function drawTarget() {
    const p = PLANETS[to], values = Object.entries(p.resources).filter(([r, v]) => v > 0 && RES[r]);
    q(".target").innerHTML = `<img class="planet" src="${planetSrc(to)}" alt=""><div><h4>${p.name}</h4><small>${p.type} • ${p.sizeClass || "?"}${p.data?.Temperatur ? " • " + p.data.Temperatur : ""}</small><small>${auText(to)}</small>
      <div class="vals">${values.map(([r, v]) => `<span>${icon(r)} ${v} %</span>`).join("") || "<span>Keine Vorkommen</span>"}</div></div>`;
  }
  function drawMap() {
    const planetsHere = Object.keys(PLANETS).filter(k => PLANETS[k].system === system && PLANETS[k].orbit).sort((a, b) => PLANETS[a].orbit - PLANETS[b].orbit);
    const at = {}, step = (M.outerOrbit - M.innerOrbit) / Math.max(1, planetsHere.length - 1);
    planetsHere.forEach((k, i) => {
      const radius = M.innerOrbit + i * step, angle = (M.startAngle + i * M.angleStep) * Math.PI / 180;
      at[k] = { radius, x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius };
    });
    const a = at[from], b = at[to];
    const route = a && b ? `<path d="M${a.x} ${a.y}Q${(a.x + b.x) / 2 + (a.y - b.y) * .2} ${(a.y + b.y) / 2 + (b.x - a.x) * .2} ${b.x} ${b.y}"/>` : "";
    const map = q(".map");
    map.innerHTML = `<svg viewBox="0 0 100 100">${planetsHere.map(k => `<circle cx="50" cy="50" r="${at[k].radius}"/>`).join("")}${route}</svg>
      <img class="sun" src="textures/planeten_hd/Sonne.png" alt="Sonne" style="width:${M.sunSize}px">` +
      M.rocks.map(([name, x, y]) => `<img class="rock" src="textures/deko/${name}.png" alt="" style="left:${x}%;top:${y}%">`).join("");
    for (const k of planetsHere) {
      const btn = document.createElement("button"), home = k === from;
      btn.style.left = at[k].x + "%"; btn.style.top = at[k].y + "%";
      btn.disabled = !targets.includes(k); btn.classList.toggle("home", home); btn.classList.toggle("on", k === to);
      btn.innerHTML = `<img src="${planetSrc(k)}" alt=""><span>${PLANETS[k].name}${home ? " · Start" : ""}</span>`;
      btn.onclick = () => { to = k; drawMap(); drawTarget() };
      map.append(btn);
    }
    q(".count").textContent = planetsHere.length + (planetsHere.length === 1 ? " Planet" : " Planeten");
  }
  mode.value = auto ? "auto" : "once";
  mode.onchange = () => { if (mode.value === "once") for (const r in { ...cargo }) set(r, cargo[r]); refresh() };
  for (const row of all(".res-row")) {
    const r = row.dataset.r, input = row.querySelector("input");
    input.oninput = () => set(r, +input.value);
    input.onblur = refresh;
    for (const b of row.querySelectorAll("button")) b.onclick = e => set(r, (cargo[r] || 0) + b.dataset.d * (e.shiftKey ? M.stepShift : M.step));
  }
  for (const b of all(".groups button")) b.onclick = () => { group = b.dataset.g; filter() };
  q(".search input").oninput = filter;
  q(".x").onclick = () => box.hidden = true;
  q(".stop").onclick = () => {
    delete station.auto; mode.value = "once"; save();
    say2(recallRocket(from, pad) ? "Automatik gestoppt, Ladung ist zurück" : "Automatik gestoppt"); refresh();
  };
  q(".go").onclick = () => {
    if (S.b[from][pad] !== station) return box.hidden = true;
    if (!sum()) return say2("Wähle zuerst Ressourcen aus.");
    if (sum() > cargoMax()) return say2(`Zu schwer: ${sum()}/${cargoMax()}`);
    // Eine wartende Lieferung blockiert die Rakete: erst zurückholen, dann neu starten
    const back = recallRocket(from, pad);
    if (mode.value === "auto") {
      station.auto = { to, cargo: { ...cargo }, every: Math.max(SETTINGS.transport.autoMinSeconds, +seconds.value || SETTINGS.transport.autoSeconds), next: 0 };
      save(); refresh(); return say2(back ? "Alte Ladung ist zurück, Automatik läuft" : "Automatik läuft");
    }
    delete station.auto; refresh();
    if (!powerOf(from, pad)) return say2("Kein Strom an der Station.");
    if (busy(from, pad)) return say2("Die Rakete ist noch unterwegs.");
    if (!sendRocket(from, pad, to, cargo)) return say2("Nicht genug Ressourcen.");
    box.hidden = true; say("Rakete nach " + PLANETS[to].name + " gestartet");
  };
  drawMap(); drawTarget(); filter(); refresh();
  say2(waitingForDelivery(from, pad) ? "Lieferung wartet auf Lagerplatz" : auto ? "Automatik läuft" : "");
  clearInterval(transTimer);
  transTimer = setInterval(() => box.hidden ? clearInterval(transTimer) : refresh(), 500);
  box.hidden = false;
}
