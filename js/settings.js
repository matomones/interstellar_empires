// Hier kannst du wichtige Darstellungs- und Spielwerte anpassen.
const SETTINGS = {
  // CSS-Werte für Oberflächen und Beschriftungen.
  ui: {
    fontSize: "15px",
    buttonPadding: "8px 14px",
    menuTitleFontSize: "clamp(40px,8vw,120px)",
    menuButtonSize: "min(36vmin,260px)",
    resourceIconSize: "24px",
    toolbarButtonMinWidth: "148px",
    toolbarButtonPadding: "6px 8px",
    toolbarIconSize: "48px",
    toolbarFontSize: "13px",
    panelBackground: "#000c"
  },
  // Gebäude-Sprite-Größe und Position relativ zur Tile-Größe.
  buildings: {
    spriteScale3d: 1.05,
    shadowWidth: 0.38,
    shadowHeight: 0.18,
    shadowOffsetY: 0.88,
    bottomOffsetY: 1.02
  },
  // Zoom-Schwellen und Zoom-Schritt im Sonnensystem.
  camera: {
    initialPlanetZoom: 0.65,
    minPlanetZoom: 0.6,
    maxPlanetZoom: 512,
    detailZoom1: 16,
    detailZoom2: 108,
    systemWheelStep: 1.15
  },
  // Pixelauflösung und Zeitbudget für das schrittweise Rendern.
  rendering: {
    decorationPixelSize: 48,
    decorationBuildBudgetMs: 10,
    terrainTilesPerFrame: 24,
    terrainBuildBudgetMs: 3
  },
  // Boden: Anteil der Kacheln mit Details (Krebs, Seestern, Pilze ...), 0 bis 1.
  terrain: {
    detailChance: 0.15,
    // Bergtextur: Zeile im Blatt (Höhe in Pixeln) für tiefe / hohe Lagen.
    mountainRowLow: 128,
    mountainRowHigh: 144,
    // Oasen: Zeile im Erd-Bodenblatt für Wasser, Strand und Grünring.
    oasisRows: { water: 48, sand: 64, grass: 80 }
  },
  // Dächer auf fusionierten Fabriken. Farbzeile: 0 rot, 1 grün, 2 blau.
  roofs: {
    chance: 0.6,
    windowChance: 0.2,
    chimneyChance: 0.15,
    color: { stone: 2, iron: 2, steel: 2, crystal: 1 }
  },
  // Je Planet: Typ und Größe. Gasplaneten/Eisriesen: keine Deko, Plattform unter Gebäuden.
  noGroundTypes: ["Gasplanet", "Eisriese", "Stern"],
  // resources: Produktionsfaktor in Prozent (100 = normal). Rohstoffe (raw: true),
  // die hier fehlen, gelten als 0 %; alle anderen Waren als 100 %.
  planets: {
    sonne: { type: "Stern", size: "Stern", resources: {} },
    merkur: { type: "Gesteinsplanet", size: "Miniterran", resources: { stone: 80, iron: 150, gold: 60 } },
    venus: { type: "Gesteinsplanet", size: "Terran", resources: { stone: 100, iron: 70, gold: 120 } },
    erde: { type: "Gesteinsplanet", size: "Terran", resources: { wood: 100, stone: 100, iron: 100, gold: 100 } },
    mars: { type: "Gesteinsplanet", size: "Subterran", resources: { stone: 90, iron: 130, crystal: 100 } },
    jupiter: { type: "Gasplanet", size: "Jovian", resources: {} },
    saturn: { type: "Gasplanet", size: "Jovian", resources: {} },
    uranus: { type: "Eisriese", size: "Neptunian", resources: { crystal: 60 } },
    neptun: { type: "Eisriese", size: "Neptunian", resources: { crystal: 80 } },
    pluto: { type: "Zwergplanet", size: "Miniterran", resources: { stone: 50, crystal: 150 } }
  },
  // ROHSTOFFE: Neue Zeile = neue Ressource, erscheint automatisch in der Anzeige.
  // id: interner Name, icon: Bild unter textures/ ohne ".png".
  // raw: true = Rohstoff, produziert nur dort, wo der Planet unter "resources" einen Wert hat.
  resources: [
    { id: "wood", name: "Holz", icon: "icons/Wood", raw: true },
    { id: "stone", name: "Stein", icon: "icons/Stone", raw: true },
    { id: "iron", name: "Eisen", icon: "icons/Iron", raw: true },
    { id: "gold", name: "Gold", icon: "icons/Gold", raw: true },
    { id: "gear", name: "Zahnräder", icon: "icons/IronGear" },
    { id: "steel", name: "Stahl", icon: "icons/Steel" },
    { id: "crystal", name: "Kristall", icon: "icons/KristallGear", raw: true }
  ],
  // GEBÄUDE (Reihenfolge = Bauleiste).
  // cost: Baukosten, make/use: Erzeugung/Verbrauch je Sekunde, storage: zusätzliche Lagerkapazität.
  // texture: Bild in textures/gebaeude/einzeln/ (und Ordner in gebaeude/fusion/), auch wiederverwendbar.
  // color: Punkt auf der Karte, sparks: Partikelfarbe, smoke: Rauch, only: nur dieser Planet, single: nur einmal.
  factories: {
    wood: { name: "Holzwerk", texture: "wood", cost: { wood: 10 }, make: { wood: 1 }, color: "#c0643a", sparks: "#e2b577" },
    stone: { name: "Steinwerk", texture: "stone", cost: { wood: 25 }, make: { stone: 0.6 }, color: "#b4b7c2", sparks: "#d5d5dd" },
    iron: { name: "Eisenwerk", texture: "iron", cost: { wood: 30, stone: 20 }, make: { iron: 0.4 }, color: "#7d879c", smoke: true },
    gold: { name: "Goldwerk", texture: "gold", cost: { stone: 40, iron: 30 }, make: { gold: 0.2 }, color: "#ffc820", sparks: "#fff7a8" },
    gear: { name: "Zahnradfabrik", texture: "gear", cost: { stone: 60, iron: 40 }, use: { iron: 0.4 }, make: { gear: 0.2 }, color: "#9a6fd8" },
    steel: { name: "Stahlwerk", texture: "steel", cost: { stone: 80, gear: 10 }, use: { iron: 0.4, wood: 0.6 }, make: { steel: 0.2 }, color: "#4f86b0", smoke: true },
    storage: { name: "Lager", texture: "storage", cost: { wood: 40, stone: 20 }, storage: 300, color: "#d8a45a" },
    rocket: { name: "Raketenstartplatz", texture: "rocket", cost: { gear: 60, steel: 40, gold: 30 }, color: "#ffffff", only: "erde", single: true },
    crystal: { name: "Kristallbohrer", texture: "crystal", cost: { steel: 30, gear: 30 }, make: { crystal: 0.1 }, color: "#6ff0ff" }
  },
  // Gesamtlagerkapazität je Planet ohne Lagergebäude.
  baseStorage: 200,
  // Startvorrat je Planet (nur für neue Spielstände).
  startResources: { erde: { wood: 60, stone: 20 }},
  // Graue Kante am hinteren Rand eines Bergplateaus.
  plateauLine: { width: 0.07, color: [184, 188, 198] },
  // Raumstation: Plattform in Gebäudebreiten (3 = 3x3), Wegbreite als Anteil eines Gebäudes.
  station: { platformSize: 3, pathWidth: 0.24, pathColor: "#59617a", lineColor: "#d8c15a" },
  // Tiefe im Sonnensystem: Nachtseite, Schattenwurf, Umlaufbahnen, Größe vorne/hinten.
  systemView: { nightAlpha: 0.75, shadowAlpha: 0.55, shadowLength: 4, orbitAlpha: 0.16, depthScale: 0.22, sunGlow: 40, closeShadow: 0.35 },
  // Spieltimer; Produktionszeit wird bei Tab-Pausen begrenzt nachgeholt.
  gameplay: {
    notificationDurationMs: 2500,
    resourceTickMs: 250,
    maxProductionCatchUpSeconds: 2,
    saveEveryTicks: 20
  }
};

const resourceFactor = (planet, r) => (SETTINGS.planets[planet].resources[r] ?? (SETTINGS.resources.find(x => x.id === r)?.raw ? 0 : 100)) / 100;
// Tempo eines Gebäudes: bester Faktor seiner Erzeugnisse (ohne Erzeugnis 100 %)
const outputFactor = (planet, d) => d.make ? Math.max(...Object.keys(d.make).map(r => resourceFactor(planet, r))) : 1;

const floating = k => SETTINGS.noGroundTypes.includes(SETTINGS.planets[k].type);

const uiSettings = document.documentElement.style;
uiSettings.setProperty("--ui-font-size", SETTINGS.ui.fontSize);
uiSettings.setProperty("--button-padding", SETTINGS.ui.buttonPadding);
uiSettings.setProperty("--menu-title-font-size", SETTINGS.ui.menuTitleFontSize);
uiSettings.setProperty("--menu-button-size", SETTINGS.ui.menuButtonSize);
uiSettings.setProperty("--resource-icon-size", SETTINGS.ui.resourceIconSize);
uiSettings.setProperty("--toolbar-button-min-width", SETTINGS.ui.toolbarButtonMinWidth);
uiSettings.setProperty("--toolbar-button-padding", SETTINGS.ui.toolbarButtonPadding);
uiSettings.setProperty("--toolbar-icon-size", SETTINGS.ui.toolbarIconSize);
uiSettings.setProperty("--toolbar-font-size", SETTINGS.ui.toolbarFontSize);
uiSettings.setProperty("--panel-background", SETTINGS.ui.panelBackground);
