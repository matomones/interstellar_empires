// Hier kannst du wichtige Darstellungs- und Spielwerte anpassen.
const SETTINGS = {
  // CSS-Werte für Oberflächen und Beschriftungen.
  ui: {
    infoIconSize: "22px",
    fontSize: "15px",
    buttonPadding: "8px 14px",
    menuTitleFontSize: "clamp(40px,8vw,120px)",
    menuButtonSize: "min(36vmin,260px)",
    resourceIconSize: "24px",
    toolbarButtonMinWidth: "148px",
    toolbarButtonPadding: "6px 8px",
    toolbarIconSize: "48px",
    toolbarFontSize: "13px",
    panelBackground: "#000c",
    // Feste Breite der Ressourcen- und Forschungsanzeige.
    resourceWidth: "260px"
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
    // Kartenpunkte je Feld in Sonnensystem- und Fernansicht (höher = schärfer, lädt länger).
    mapSamples: 1,
    // Rechenzeit je Bild für den Kartenaufbau (Millisekunden).
    mapBuildBudgetMs: 20,
    decorationBuildBudgetMs: 10,
    // Höchstzahl Prozessorkerne für das Berechnen der Welten im Hintergrund (0 = aus).
    workers: 6,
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
  // Zusammengefügte Werke: Farbe je Gebäude (0 rot, 1 grün, 2 blau).
  fusion: { color: { copper: 0, elektronik: 1, stone: 2, iron: 2, steel: 2, crystal: 1 } },
  // Klippen: ab diesem Anteil Felswand (0 bis 1) ist ein Bauplatz gesperrt.
  cliffs: { blockShare: 0.2 },
  // Baumenü: Tabs (Reihenfolge = Tasten 1, 2, 3 ...), rows = Gebäudezeilen.
  buildMenu: { rows: 1, categories: { produktion: "Produktion", verarbeitung: "Verarbeitung", struktur: "Struktur", energie: "Energie" } },
  // Je Planet: Typ und Größe. Gasplaneten/Eisriesen: keine Deko, Plattform unter Gebäuden.
  noGroundTypes: ["Gasplanet", "Eisriese", "Stern"],
  // Planeten stehen in settings_systeme.js
  // Transport: Ladung je Rakete, Lieferzeit und Dauer der Startanimation in Sekunden.
  transport: {
    capacity: 200, seconds: 5, launchSeconds: 2.5, autoSeconds: 30, autoMinSeconds: 5,
    // true: normale Transportstationen fliegen nur im eigenen Sonnensystem.
    sameSystemOnly: true
  },
  // Bauzeit je Gebäude in Sekunden.
  build: { seconds: 10 },
  // Lager nehmen Waren im Umkreis an: 2 Felder in jede Richtung = 5x5.
  storage: {
    range: 2,
    // false: Limits gelten nur für die Produktion, Lieferungen kommen trotzdem an.
    limitDeliveries: false
  },
  // Lager-Menü. step: Menge je Klick auf + / − (mit Umschalttaste: stepShift).
  storageMenu: { width: "900px", step: 50, stepShift: 500, defaultLimit: 100 },
  // Sonnenlicht für Solarpanels: Faktor = 1 / Abstand^falloff (Abstand in AE, steht beim Planeten).
  // falloff 1: 2 AE = 50 %, 0,5 AE = 200 %. falloff 2 wäre physikalisch echt (2 AE = 25 %).
  sunlight: { falloff: 1.5 },
  // STROM: Verbrauch steht bei jedem Gebäude unter "energy", Erzeugung unter "power",
  // Masten unter "mast" (supply/link in Feldern je Richtung: supply 3 = 7x7, 1 = 3x3).
  energy: {
    // true: bei zu wenig Strom laufen alle im Netz langsamer. false: sie stehen ganz.
    allowPartial: true,
    // Kabel aus textures/effekte/kabel.png: Dicke (1 = Originalgröße), Durchhang (Anteil der Länge),
    // größter Durchhang in Texturpixeln und Dauer eines Stromfluss-Bildes in Millisekunden.
    cableScale: 1, cableSag: 0.08, cableMaxSag: 14, cableFrameMs: 140,
    rangeColor: "#ffd83d",
    // Wie viele Felder Abstand zum Wasser das Wasserrad haben darf (1 = direkt daneben)
    // und wie weit sein Rad optisch zum Wasser hinüberragt.
    waterReach: 1, wheelOverhang: 0
  },
  // Startende Rakete: Flughöhe in Gebäudefeldern und Dauer der Rauchwolke (Sekunden).
  // padLaunch: true = Linksklick auf den Raketenstartplatz startet die Rakete,
  // nach awaySeconds steht sie wieder auf der Rampe.
  rocket: {
    flightCells: 30, smokeSeconds: 1.6,
    // Helligkeit der Raketen (1 = Originaltextur) und Wartezeit auf der Rampe vor dem Start.
    brightness: 0.82, countdownSeconds: 1, padLaunch: true, awaySeconds: 8
  },
  // Menü der Transportstation.
  // step: Menge je Klick auf + / − (mit Umschalttaste: stepShift).
  // groups: Reiter über der Liste (icon = Bild unter textures/), Zuordnung über "group" bei resources.
  transportMenu: {
    width: "900px", step: 10, stepShift: 100,
    // Sonnensystem-Karte: kleinste/größte Bahn (% der Kartenbreite), Winkel des ersten
    // Planeten und Winkel zwischen zwei Planeten (Grad), Größe der Symbole (px).
    innerOrbit: 13, outerOrbit: 44, startAngle: 200, angleStep: 137.5, planetSize: 34, sunSize: 52,
    // Felsen auf der Karte: [Datei in textures/deko, x %, y %]
    rocks: [["fels_merkur", 8, 14], ["fels_pluto", 90, 10], ["fels_merkur", 6, 88], ["fels_pluto", 93, 82]],
    groups: {
      basic: { name: "Grundstoffe", icon: "icons/Wood" },
      metal: { name: "Metalle", icon: "icons/Iron" },
      rare: { name: "Selten", icon: "icons/KristallGear" },
      tech: { name: "Technik", icon: "icons/IronGear" }
    }
  },
  // FORSCHUNG: cost = Gesamtkosten, seconds = Dauer mit einem Labor (mehr Labore = schneller),
  // unlock = Gebäude, die freigeschaltet werden, effect = Multiplikatoren.
  // Der Baum ordnet sich selbst an: Spalte = Tiefe über "requires", Zeile = Zweig.
  // Wichtig: Kosten dürfen nur Waren sein, die man über die Voraussetzungen schon herstellen kann.

  research: {
    locks: true,
    // Breite des Forschungsfensters und Maße der Kästen im Baum (px).
    width: "1180px",
    // Zoom im Baum: kleinste/größte Stufe und Faktor je Mausrad-Schritt.
    zoom: { min: 0.35, max: 1.6, step: 1.15 },
    node: { w: 196, h: 92, gapX: 44, gapY: 22 },

    branches: {
      industry: {
        name: "Industrie",
        color: "#e5a15b"
      },
      energy: {
        name: "Energie",
        color: "#55b9ee"
      },
      logistics: {
        name: "Logistik",
        color: "#61d69a",
        text: "Transportraketen liefern 25 % schneller."
      },
      science: {
        name: "Wissenschaft",
        color: "#b98cff"
      },
      space: {
        name: "Raumfahrt",
        color: "#ed83bd"
      }
    },

    techs: {

      // ==================================
      // GRUNDLAGEN
      // ==================================

      science: {
        name: "Grundlagenforschung",
        branch: "science",
        text: "Ermöglicht die Erforschung neuer Technologien.",
        requires: [],
        cost: {},
        seconds: 30
      },


      // ==================================
      // INDUSTRIE
      // ==================================

      mining: {
        name: "Effiziente Werke",
        branch: "industry",
        text: "Alle Produktionsgebäude arbeiten 20 % schneller.",
        requires: ["science"],
        cost: { wood: 80, iron: 30 },
        seconds: 60,
        effect: { production: 1.2 }
      },

      automation: {
        name: "Automatisierung",
        branch: "industry",
        text: "Produktionsgeschwindigkeit +25 %.",
        requires: ["mining"],
        cost: { iron: 100, stone: 80 },
        seconds: 120,
        effect: { production: 1.25 }
      },

      automation2: {
        name: "Industrielle Maschinen",
        branch: "industry",
        text: "Produktionsgeschwindigkeit +25 %.",
        requires: ["automation", "electronics"],
        cost: { iron: 180, circuit: 30 },
        seconds: 180,
        effect: { production: 1.25 }
      },

      ironworks: {
        name: "Metallurgie",
        branch: "industry",
        text: "Eisenproduktion +25 %.",
        requires: ["automation"],
        cost: { iron: 150, gold: 20 },
        seconds: 150,
        effect: { ironProduction: 1.25 }
      },

      geartech: {
        name: "Mechanische Fertigung",
        branch: "industry",
        text: "Schaltet die Zahnradfabrik frei.",
        requires: ["ironworks", "electronics"],
        cost: { iron: 180, stone: 100 },
        seconds: 180,
        unlock: ["gear"]
      },

      electronics: {
        name: "Elektronik",
        branch: "industry",
        text: "Schaltet die Elektronikfabrik frei (Kupfer + Eisen).",
        requires: ["science"],
        cost: { wood: 80, copper: 40 },
        seconds: 60,
        unlock: ["elektronik"]
      },

      wiring: {
        name: "Kupferverhüttung",
        branch: "industry",
        text: "Kupferproduktion +25 %.",
        requires: ["electronics"],
        cost: { copper: 100, stone: 60 },
        seconds: 90,
        effect: { copperProduction: 1.25 }
      },

      chips: {
        name: "Mikrochips",
        branch: "industry",
        text: "Elektronikproduktion +25 %.",
        requires: ["wiring", "steeltech"],
        cost: { circuit: 60, gold: 30 },
        seconds: 180,
        effect: { elektronikProduction: 1.25 }
      },

      steeltech: {
        name: "Stahlverarbeitung",
        branch: "industry",
        text: "Schaltet das Stahlwerk frei.",
        requires: ["geartech"],
        cost: { iron: 200, gear: 40 },
        seconds: 240,
        unlock: ["steel"]
      },

      advancedindustry: {
        name: "Industrielle Optimierung",
        branch: "industry",
        text: "Alle Produktionsgebäude arbeiten 30 % schneller.",
        requires: ["automation2", "steeltech"],
        cost: { steel: 80, gold: 40, circuit: 30 },
        seconds: 300,
        effect: { production: 1.3 }
      },


      // ==================================
      // ENERGIE
      // ==================================

      wind: {
        name: "Windkraft",
        branch: "energy",
        text: "Schaltet das Windkraftwerk frei.",
        requires: ["science"],
        cost: { wood: 60, stone: 30 },
        seconds: 40,
        unlock: ["windmill"]
      },

      water: {
        name: "Wasserkraft",
        branch: "energy",
        text: "Schaltet das Wasserrad frei.",
        requires: ["wind"],
        cost: { wood: 80, stone: 60 },
        seconds: 60,
        unlock: ["waterwheel"]
      },

      panels: {
        name: "Verbesserte Solarzellen",
        branch: "energy",
        text: "Solarleistung +25 %.",
        requires: ["wind"],
        cost: { stone: 60, iron: 40 },
        seconds: 60,
        effect: { solar: 1.25 }
      },

      grid: {
        name: "Stromnetztechnik",
        branch: "energy",
        text: "Schaltet den Betonmast frei.",
        requires: ["wind"],
        cost: { wood: 80, stone: 100 },
        seconds: 90,
        unlock: ["concretemast"]
      },

      longgrid: {
        name: "Fernleitungstechnik",
        branch: "energy",
        text: "Schaltet den Stahlmast frei.",
        requires: ["grid", "steeltech"],
        cost: { iron: 100, steel: 20 },
        seconds: 120,
        unlock: ["farmast"]
      },

      energygrid: {
        name: "Hochleistungsnetze",
        branch: "energy",
        text: "Schaltet den Energiemast frei.",
        requires: ["longgrid", "steeltech"],
        cost: { steel: 60, gear: 30 },
        seconds: 180,
        unlock: ["energymast"]
      },

      efficiency: {
        name: "Energieeffizienz",
        branch: "energy",
        text: "Gebäude verbrauchen 15 % weniger Energie.",
        requires: ["energygrid", "panels"],
        cost: { steel: 100, gold: 30 },
        seconds: 240,
        effect: { energyUse: 0.85 }
      },


      // ==================================
      // LOGISTIK
      // ==================================

      stores: {
        name: "Lageroptimierung",
        branch: "logistics",
        text: "Lagerkapazität +50 %.",
        requires: ["science"],
        cost: { stone: 120, iron: 60 },
        seconds: 90,
        effect: { storage: 1.5 }
      },

      largeStorage: {
        name: "Großlager",
        branch: "logistics",
        text: "Lagerkapazität +100 %.",
        requires: ["stores"],
        cost: { stone: 200, iron: 100 },
        seconds: 150,
        effect: { storage: 2 }
      },

      building: {
        name: "Schnellbau",
        branch: "logistics",
        text: "Bauzeit -30 %.",
        requires: ["stores", "geartech"],
        cost: { wood: 150, gear: 20 },
        seconds: 90,
        effect: { buildTime: 0.7 }
      },

      modular: {
        name: "Modulare Konstruktion",
        branch: "logistics",
        text: "Baukosten -10 %.",
        requires: ["building", "largeStorage", "steeltech"],
        cost: { steel: 40, gear: 50 },
        seconds: 180,
        effect: { buildCost: 0.9 }
      },

      cargo: {
        name: "Raketenfracht",
        branch: "logistics",
        text: "Raketenladung +50 %.",
        requires: ["largeStorage", "steeltech"],
        cost: { gear: 60, steel: 30 },
        seconds: 120,
        effect: { cargo: 1.5 }
      },

      transportTech: {
        name: "Transporttechnik",
        branch: "logistics",
        text: "Schaltet die Transportstation frei.",
        requires: ["cargo"],
        cost: { steel: 80, gear: 60, circuit: 40 },
        seconds: 180,
        unlock: ["transport"]
      },

      logistics: {
        name: "Automatisierte Logistik",
        branch: "logistics",
        text: "Transporteffizienz +25 %.",
        requires: ["transportTech"],
        cost: { steel: 120, gold: 50 },
        seconds: 240,
        effect: { transport: 1.25 }
      },


      // ==================================
      // WISSENSCHAFT
      // ==================================

      materials: {
        name: "Materialforschung",
        branch: "science",
        text: "Grundlage für Kristall- und Raumfahrtforschung.",
        requires: ["science"],
        cost: { wood: 100, stone: 100 },
        seconds: 90
      },

      steel: {
        name: "Stahlveredelung",
        branch: "science",
        text: "Stahlproduktion +25 %.",
        requires: ["materials", "steeltech"],
        cost: { steel: 50, gear: 30 },
        seconds: 150,
        effect: { steelProduction: 1.25 }
      },

      crystal: {
        name: "Kristallforschung",
        branch: "science",
        text: "Schaltet den Kristallbohrer frei.",
        requires: ["materials", "steeltech", "electronics"],
        cost: { iron: 100, gold: 30 },
        seconds: 180,
        unlock: ["crystal"]
      },

      crystal2: {
        name: "Kristallverarbeitung",
        branch: "science",
        text: "Kristallproduktion +25 %.",
        requires: ["crystal"],
        cost: { crystal: 20, steel: 50 },
        seconds: 240,
        effect: { crystalProduction: 1.25 }
      },

      quantum: {
        name: "Quantenforschung",
        branch: "science",
        text: "Ermöglicht fortgeschrittene Technologien.",
        requires: ["crystal2", "steel"],
        cost: { crystal: 40, gold: 80 },
        seconds: 300
      },


      // ==================================
      // RAUMFAHRT
      // ==================================

      rockets: {
        name: "Raketentechnik",
        branch: "space",
        text: "Schaltet den Raketenstartplatz frei.",
        requires: ["materials", "steeltech"],
        cost: { gear: 60, steel: 40, circuit: 40 },
        seconds: 240,
        unlock: ["rocket"]
      },

      orbital: {
        name: "Orbitaltechnik",
        branch: "space",
        text: "Ermöglicht fortgeschrittene Raumfahrt.",
        requires: ["rockets"],
        cost: { steel: 100, gold: 60 },
        seconds: 300
      },

      interplanetary: {
        name: "Interplanetare Logistik",
        branch: "space",
        text: "Ermöglicht den Transport zwischen Planeten.",
        requires: ["orbital", "logistics"],
        cost: { steel: 120, gear: 80, gold: 60 },
        seconds: 360
      },

      colonization: {
        name: "Kolonisierung",
        branch: "space",
        text: "Ermöglicht die Besiedlung neuer Planeten.",
        requires: ["interplanetary", "crystal"],
        cost: { steel: 200, gold: 100, crystal: 30 },
        seconds: 480
      },

      navigation: {
        name: "Interstellare Navigation",
        branch: "space",
        text: "Ermöglicht die Erschließung neuer Sonnensysteme.",
        requires: ["colonization", "quantum"],
        cost: { steel: 300, gold: 150, crystal: 80 },
        seconds: 600
      }

    }
  },

  // Bauvorschau unter dem Mauszeiger.
  preview: { alpha: 0.5, blockedColor: "#ff2a1a" },
  // Fliegende Baukosten: Dauer (s), Flughöhe und Schriftgröße (px), Anzahl Splitter.
  costEffect: { seconds: 1.4, rise: 70, fontSize: 18, sparks: 8, color: "#ff3b30" },
  // ROHSTOFFE: Neue Zeile = neue Ressource, erscheint automatisch in der Anzeige.
  // id: interner Name, icon: Bild unter textures/ ohne ".png".
  // raw: true = Rohstoff, produziert nur dort, wo der Planet unter "resources" einen Wert hat.
  resources: [
    { id: "wood", name: "Holz", icon: "icons/Wood", group: "basic", raw: true },
    { id: "stone", name: "Stein", icon: "icons/Stone", group: "basic", raw: true },
    { id: "iron", name: "Eisen", icon: "icons/Iron", group: "metal", raw: true },
    { id: "copper", name: "Kupfer", icon: "icons/Copper", group: "metal", raw: true },
    { id: "circuit", name: "Elektronik", icon: "icons/Elektronik", group: "tech" },
    { id: "gold", name: "Gold", icon: "icons/Gold", group: "metal", raw: true },
    { id: "gear", name: "Zahnräder", icon: "icons/IronGear", group: "tech" },
    { id: "steel", name: "Stahl", icon: "icons/Steel", group: "metal" },
    { id: "crystal", name: "Kristall", icon: "icons/KristallGear", group: "rare", raw: true }
  ],
  // GEBÄUDE (Reihenfolge = Bauleiste).
  // cost: Baukosten, make/use: Erzeugung/Verbrauch je Sekunde, storage: zusätzliche Lagerkapazität.
  // texture: Bild in textures/gebaeude/einzeln/ (und Ordner in gebaeude/fusion/), auch wiederverwendbar.
  // color: Punkt auf der Karte, sparks: Partikelfarbe, smoke: Rauch, only: nur dieser Planet, single: nur einmal.
  factories: {
    wood: { name: "Holzwerk", category: "produktion", texture: "wood", cost: { wood: 10 }, make: { wood: 1 }, color: "#c0643a", sparks: "#e2b577", energy: 2 },
    stone: { name: "Steinwerk", category: "produktion", texture: "stone", cost: { wood: 25 }, make: { stone: 0.6 }, color: "#b4b7c2", sparks: "#d5d5dd", energy: 2 },
    iron: { name: "Eisenwerk", category: "produktion", texture: "iron", cost: { wood: 30, stone: 20 }, make: { iron: 0.4 }, color: "#7d879c", smoke: true, energy: 3 },
    copper: { name: "Kupferwerk", category: "produktion", texture: "copper", cost: { wood: 30, stone: 15 }, make: { copper: 0.4 }, color: "#d9773f", smoke: true, energy: 3 },
    gold: { name: "Goldwerk", category: "produktion", texture: "gold", cost: { stone: 40, iron: 30 }, make: { gold: 0.2 }, color: "#ffc820", sparks: "#fff7a8", energy: 4 },
    elektronik: { name: "Elektronikfabrik", category: "verarbeitung", texture: "elektronik", cost: { stone: 50, iron: 30, copper: 20 }, use: { copper: 0.4, iron: 0.2 }, make: { circuit: 0.2 }, color: "#39b878", sparks: "#8ff0ff", energy: 5 },
    gear: { name: "Zahnradfabrik", category: "verarbeitung", texture: "gear", cost: { stone: 60, iron: 40, circuit: 10 }, use: { iron: 0.4 }, make: { gear: 0.2 }, color: "#9a6fd8", energy: 4 },
    steel: { name: "Stahlwerk", category: "verarbeitung", texture: "steel", cost: { stone: 80, gear: 10, circuit: 15 }, use: { iron: 0.4, wood: 0.6 }, make: { steel: 0.2 }, color: "#4f86b0", smoke: true, energy: 6 },
    storage: { name: "Lager", category: "struktur", texture: "lager", cost: { wood: 40, stone: 20 }, storage: 300, color: "#d8a45a" },
    rocket: { name: "Raketenstartplatz", category: "struktur", texture: "rocket", cost: { gear: 50, steel: 40, gold: 30, circuit: 40 }, color: "#ffffff", only: "erde", size: [2, 2], fusion: false },
    transport: { name: "Transportstation", category: "struktur", texture: "transport", cost: { stone: 60, iron: 40, circuit: 20 }, color: "#5ad8ff", fusion: false, energy: 3, size: [2, 2] },
    crystal: { name: "Kristallbohrer", category: "produktion", texture: "crystal", cost: { steel: 30, gear: 30, circuit: 20 }, make: { crystal: 0.1 }, color: "#6ff0ff", energy: 6 },
    // size: [Breite, Höhe] in Feldern. aspect: Höhe / Breite eines Texturbilds (2 = 48x96).
    // chain: verbindet sich mit Nachbarn zu einer Kette. rows: Zeilen im Texturblatt.
    solar: { name: "Solarpanel", category: "energie", texture: "solar", cost: { wood: 20 }, power: 10, solar: true, chain: true, anchor: [23, 37], color: "#3f7be0", fusion: false },
    mast: { name: "Holzmast", category: "energie", texture: "mast_holz", aspect: 2, cost: { wood: 10 }, mast: { supply: 3, link: 6, cable: 0 }, anchor: [24, -20], color: "#ffd83d", fusion: false },
    concretemast: { name: "Betonmast", category: "energie", texture: "mast_beton", aspect: 2, cost: { wood: 5, stone: 20 }, mast: { supply: 3, link: 10, cable: 1 }, anchor: [24, -25], color: "#d0d4dc", fusion: false },
    farmast: { name: "Stahlmast (Fern)", category: "energie", texture: "mast_stahl", aspect: 2, cost: { wood: 15, stone: 10 }, mast: { supply: 1, link: 16, cable: 2 }, anchor: [24, -22], color: "#ff9d3d", fusion: false },
    energymast: { name: "Energiemast", category: "energie", texture: "mast_energie", aspect: 2, cost: { steel: 10, gear: 5, circuit: 5 }, mast: { supply: 5, link: 20, cable: 3 }, anchor: [24, -42], color: "#b98cff", fusion: false },
    windmill: { name: "Windkraftwerk", category: "energie", texture: "windrad", aspect: 2, anchor: [24, 24], cost: { wood: 30, stone: 10 }, power: 6, color: "#e8ecf5", fusion: false },
    waterwheel: { name: "Wasserrad", category: "energie", texture: "wasserrad", directions: true, needsWater: true, anchors: [[23, 3], [23, 20], [31, 12], [14, 12]], cost: { wood: 40, stone: 20 }, power: 14, color: "#4fb8e8", fusion: false },
    lab: { name: "Laboratorium", category: "struktur", texture: "lab", size: [2, 2], cost: { wood: 40, stone: 30 }, energy: 4, color: "#b98cff", fusion: false }
  },
  // Gesamtlagerkapazität je Planet ohne Lagergebäude.
  baseStorage: 200,
  // Startvorrat je Planet (nur für neue Spielstände).
  startResources: { erde: { wood: 120, stone: 40 } },
  // Graue Kante am hinteren Rand eines Bergplateaus.
  plateauLine: { width: 0.07, color: [184, 188, 198] },
  // Raumstation: Plattform in Gebäudebreiten (3 = 3x3), Wegbreite als Anteil eines Gebäudes.
  station: { platformSize: 3, pathWidth: 0.24, pathColor: "#59617a", lineColor: "#d8c15a" },
  // Tiefe im Sonnensystem: Nachtseite, Schattenwurf, Umlaufbahnen, Größe vorne/hinten.
  systemView: { nightAlpha: 0.75, shadowAlpha: 0.55, shadowLength: 4, orbitAlpha: 0.16, depthScale: 0.22, sunGlow: 40, closeShadow: 0.35 },
  // Leistungsmenü: Voreinstellungen. start = Auswahl beim ersten Spielen.
  performance: {
    start: "Ausgewogen",
    presets: {
      "Schön": { animations: true, effects: true, cables: true, decor: true, resolution: 1, fps: 0 },
      "Ausgewogen": { animations: true, effects: true, cables: true, decor: true, resolution: 1, fps: 60 },
      "Schnell": { animations: false, effects: false, cables: false, decor: false, resolution: .75, fps: 60 }
    },
    // Speicher für fertige Gebäudebilder und Rechenzeit je Frame, um neue zu erzeugen.
    cacheMegapixels: 40, buildBudgetMs: 8,
    // Höchstzahl Gebäude mit Rauch/Funken gleichzeitig.
    maxEmitters: 250
  },
  // Spieltimer; Produktionszeit wird bei Tab-Pausen begrenzt nachgeholt.
  gameplay: {
    notificationDurationMs: 2500,
    resourceTickMs: 250,
    maxProductionCatchUpSeconds: 2,
    saveEveryTicks: 20
  },
  dev: {
    speeds: [1, 2, 5, 10],
    addAmount: 100
  }
};

const rawResources = new Set(SETTINGS.resources.filter(x => x.raw).map(x => x.id));
const resourceFactor = (planet, r) => (PLANETS[planet].resources[r] ?? (rawResources.has(r) ? 0 : 100)) / 100;
// Tempo eines Gebäudes: bester Faktor seiner Erzeugnisse (ohne Erzeugnis 100 %)
const outputMemo = new Map();
function outputFactor(planet, d) {
  if (!d.make) return 1;
  let m = outputMemo.get(d); if (!m) outputMemo.set(d, m = {});
  return m[planet] ??= Math.max(...Object.keys(d.make).map(r => resourceFactor(planet, r)));
}

const floating = k => SETTINGS.noGroundTypes.includes(PLANETS[k].type);

const uiSettings = document.documentElement.style;
uiSettings.setProperty("--info-icon-size", SETTINGS.ui.infoIconSize);
uiSettings.setProperty("--ui-font-size", SETTINGS.ui.fontSize);
uiSettings.setProperty("--button-padding", SETTINGS.ui.buttonPadding);
uiSettings.setProperty("--menu-title-font-size", SETTINGS.ui.menuTitleFontSize);
uiSettings.setProperty("--menu-button-size", SETTINGS.ui.menuButtonSize);
uiSettings.setProperty("--resource-icon-size", SETTINGS.ui.resourceIconSize);
uiSettings.setProperty("--toolbar-button-min-width", SETTINGS.ui.toolbarButtonMinWidth);
uiSettings.setProperty("--toolbar-button-padding", SETTINGS.ui.toolbarButtonPadding);
uiSettings.setProperty("--toolbar-icon-size", SETTINGS.ui.toolbarIconSize);
uiSettings.setProperty("--toolbar-font-size", SETTINGS.ui.toolbarFontSize);
uiSettings.setProperty("--resource-width", SETTINGS.ui.resourceWidth);
uiSettings.setProperty("--panel-background", SETTINGS.ui.panelBackground);
