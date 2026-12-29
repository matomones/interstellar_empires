// Dev-Menü: Cheats werden im Spielstand gespeichert
function devMenu() {
  const box = $("cheats"); box.innerHTML = "";
  const add = (name, on, run) => {
    const b = document.createElement("button");
    b.textContent = name; b.classList.toggle("on", !!on);
    b.onclick = () => { run(); save(); devMenu() };
    box.appendChild(b);
  };
  const toggle = (id, name) => add(name + (S.cheats[id] ? ": an" : ": aus"), S.cheats[id], () => S.cheats[id] = !S.cheats[id]);
  for (const b of $("testChoices").children) if (!b.querySelector("img")) b.prepend(planetImage(b.dataset.k));
  toggle("build", "Sofort bauen");
  toggle("res", "Unendlich Ressourcen");
  toggle("storage", "Unendlich Lager");
  toggle("planets", "Alle Planeten frei");
  toggle("research", "Alles erforscht");
  toggle("instant", "Sofort-Transport");
  const speeds = SETTINGS.dev.speeds, speed = S.cheats.speed || 1;
  add("Produktion ×" + speed, speed > 1, () => S.cheats.speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length]);
  const all = f => { for (const k in PLANETS) for (const r in RES) S.res[k][r] = f(S.res[k][r]) };
  add("+" + SETTINGS.dev.addAmount + " überall", false, () => all(v => v + SETTINGS.dev.addAmount));
  add("Lager leeren", false, () => all(() => 0));
}
