// Transportraketen: jede Station hat ihre eigene Rakete, einzeln oder automatisch
const launches = [];
// Erst steht die Rakete noch auf der Rampe (countdownSeconds), dann hebt sie ab
function startLaunch(planet, pad) {
  const b = S.b[planet][pad], start = performance.now() + SETTINGS.rocket.countdownSeconds * 1000;
  const away = b.k === "rocket" ? SETTINGS.rocket.awaySeconds : SETTINGS.transport.launchSeconds;
  launches.push({ planet, pad, k: b.k, start, end: start + Math.max(away, SETTINGS.transport.launchSeconds) * 1000 });
}
const launching = (planet, pad) => launches.find(l => l.planet === planet && l.pad === pad && performance.now() < l.end);
// Ist die Rakete dieser Station gerade unterwegs? Dann wird die leere Rampe gezeichnet.
function stationAway(planet, pad) {
  const k = S.b[planet][pad]?.k;
  if (k !== "rocket" && k !== "transport") return false;
  const l = launching(planet, pad);
  if (l) return performance.now() >= l.start;
  return k === "transport" && S.transports.some(t => t.from === planet && t.pad === pad);
}
function launchPad(pad) {
  if (launching(S.planet, pad)) return say("Die Rakete ist noch unterwegs.");
  startLaunch(S.planet, pad); say("Rakete startet");
}
// Normale Stationen fliegen nur im eigenen Sonnensystem
const reachable = (from, to) => !!PLANETS[to] && (!SETTINGS.transport.sameSystemOnly || PLANETS[from].system === PLANETS[to].system);
const cargoMax = () => Math.round(SETTINGS.transport.capacity * bonus("cargo"));
function sendRocket(from, pad, to, wanted) {
  if (!reachable(from, to)) return false;
  const cargo = {}; let room = cargoMax();
  for (const r in wanted) {
    const v = Math.floor(Math.min(wanted[r], room, S.cheats.res ? Infinity : S.res[from][r] || 0));
    if (v > 0) { cargo[r] = v; room -= v; if (!S.cheats.res) S.res[from][r] -= v }
  }
  if (!Object.keys(cargo).length) return false;
  S.transports.push({ from, pad, to, cargo, arrive: Date.now() + (S.cheats.instant ? 0 : (SETTINGS.transport.seconds / bonus("transport") + SETTINGS.rocket.countdownSeconds) * 1000) });
  if (playing && from === S.planet) startLaunch(from, pad);
  save(); return true;
}
const waitingForDelivery = (from, pad) => S.transports.some(t => t.from === from && t.pad === pad && Date.now() >= t.arrive);
const busy = (from, pad) => S.transports.some(t => t.from === from && t.pad === pad && Date.now() < t.arrive);
// Wartende Rakete zurückrufen: die Ladung kommt wieder ins Lager des Startplaneten (auch über das Limit, nichts geht verloren)
function recallRocket(from, pad) {
  const waiting = S.transports.filter(t => t.from === from && t.pad === pad && Date.now() >= t.arrive);
  for (const t of waiting) for (const r in t.cargo) S.res[from][r] = (S.res[from][r] || 0) + t.cargo[r];
  S.transports = S.transports.filter(t => !waiting.includes(t));
  if (waiting.length) save();
  return waiting.length > 0;
}
function autoTransport() {
  for (const from in PLANETS) for (const [pad, b] of Object.entries(S.b[from])) {
    const a = b.auto;
    if (!a || b.done || !reachable(from, a.to) || !powerOf(from, pad) || Date.now() < a.next || busy(from, pad) || waitingForDelivery(from, pad)) continue;
    if (sendRocket(from, pad, a.to, a.cargo)) a.next = Date.now() + a.every * 1000;
  }
}
// Ladung abliefern; was nicht ins Lager passt, wartet in der Rakete
function deliver() {
  S.transports = S.transports.filter(t => {
    if (!PLANETS[t.to]) return false;
    if (Date.now() < t.arrive) return true;
    const stock = S.res[t.to];
    for (const r in t.cargo) {
      const limit = SETTINGS.storage.limitDeliveries ? limitOf(t.to, r) - (stock[r] || 0) : Infinity;
      const n = Math.max(0, Math.min(t.cargo[r], capacity(t.to) - totalResources(stock), limit));
      stock[r] += n; t.cargo[r] -= n;
    }
    const left = Object.values(t.cargo).some(v => v > 0);
    if (!left && playing) say("Lieferung auf " + PLANETS[t.to].name + " angekommen");
    return left;
  });
}
// Startende Rakete: gleiches Bildraster wie die Station, darum hebt sie genau von der Rampe ab
function drawLaunch() {
  const R = SETTINGS.rocket, u = zoom / BUILD_GRID_MAX, now = performance.now();
  for (let i = launches.length - 1; i >= 0; i--) {
    const l = launches[i];
    if (now >= l.end) { launches.splice(i, 1); continue }
    if (now < l.start) continue;
    const b = S.b[l.planet]?.[l.pad];
    if (l.planet !== S.planet || !b) continue;
    const [x, y] = l.pad.split(",").map(Number), [w, h] = footprint(b);
    const px = W / 2 - camX * zoom + x * u, py = H / 2 - camY * zoom + y * u;
    const rect = spriteRect(BUILDINGS[l.k], px, py, w * u, h * u), t = (now - l.start) / 1000;
    const p = t / SETTINGS.transport.launchSeconds, smoke = img("effekte/startrauch"), rocket = img("effekte/" + textureOf(l.k) + "_flug");
    g.save();
    if (rocket && p < 1) {
      const row = hash(x, y, 8) * 3 | 0;
      g.globalAlpha = Math.min(1, (1 - p) * 4);
      g.filter = `brightness(${R.brightness})`;
      g.drawImage(rocket, (now / 80 | 0) % 4 * 96, row * 96, 96, 96, rect.x, rect.y - p * p * R.flightCells * u, rect.w, rect.h);
    }
    if (smoke && t < R.smokeSeconds) {
      g.globalAlpha = 1; g.filter = "none";
      g.drawImage(smoke, (t / R.smokeSeconds * 6 | 0) * 96, 0, 96, 96, rect.x, rect.y + rect.h * .08, rect.w, rect.h);
    }
    g.restore();
  }
}
