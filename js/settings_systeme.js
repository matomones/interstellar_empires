// SONNENSYSTEME UND PLANETEN
// Neuer Planet: Block kopieren, neuen eindeutigen Namen (links) vergeben, seedOffset löschen.
// Planet entfernen: Block löschen. radius = Größe der Welt (bis ca. 150), size = Größe im Sonnensystem.
// sizeFactor vergrößert alle Welten eines Systems. orbit = Abstand zur Sonne (0 = Stern, 1 = ganz außen).
// resources = Produktion in %. ground = Bodentextur boden/<name>, colors = 10 Farben tief nach hoch.
// Optional: earth, gas, ring, star, noBuild, needsRocket, rockColor (Berge), craters (0-1, kleiner = mehr),
// bands, spot, polarCaps, heart, pebbles, deko (Dateien aus textures/deko), biomeColors, gasBiomeRow.
// au = Abstand zum Stern in AE (bestimmt die Solarleistung).
// sizeClass = Größenklasse, data = beliebige Zeilen für die Infokarte.
// x, y = Position in der Galaxie (%). Ein System ohne planets ist noch nicht erreichbar.

const SYSTEMS = {
  sonnensystem: {
    name: "Sonnensystem", x: 48, y: 55, sizeFactor: 1, planets: {
      merkur: {
        seedOffset: 0, au: 0.39, type: "Gesteinsplanet", sizeClass: "Miniterran", data: { Temperatur: "167 °C", Schwerkraft: "3,7 m/s²", Tageslänge: "176 Tage" }, resources: { stone: 80, iron: 150, copper: 90, gold: 60 },
        ground: "merkur", biomeColors: ["#3b2c2a", "#a9a49c"], rockColor: "#3f3d3b", craters: .4, pebbles: true, deko: ["fels_merkur", "fels_merkur", "saeule_merkur"],
        name: "Merkur", img: "Merkur", orbit: 0.16, size: 24, radius: 28, needsRocket: true,
        colors: ["#4a4a4a", "#555555", "#606060", "#6b6b6b", "#8a8580", "#767676", "#828282", "#8e8e8e", "#a3a3a3", "#bcbcbc"]
      },
      venus: {
        seedOffset: 99, au: 0.72, type: "Gesteinsplanet", sizeClass: "Terran", data: { Temperatur: "464 °C", Schwerkraft: "8,9 m/s²", Tageslänge: "117 Tage" }, resources: { stone: 100, iron: 70, copper: 80, gold: 120 },
        ground: "venus", biomeColors: ["#8a2a10", "#c9b23a"], rockColor: "#5c3a1c", bands: { swirl: 16, width: 5 }, deko: ["wolke_venus_hell", "wolke_venus_dunkel", "kristall_venus"],
        gas: true, name: "Venus", img: "Venus", orbit: 0.26, size: 32, radius: 44, needsRocket: true,
        colors: ["#7a4e12", "#8c5c16", "#9e6a1a", "#b0781f", "#e0b866", "#c08a2c", "#cc9838", "#d8a748", "#a8702a", "#8a5520"]
      },
      erde: {
        seedOffset: 198, au: 1, type: "Gesteinsplanet", sizeClass: "Terran", data: { Temperatur: "15 °C", Schwerkraft: "9,8 m/s²", Tageslänge: "24 Stunden" }, resources: { wood: 100, stone: 100, iron: 100, copper: 100, gold: 100 },
        earth: true, ground: "erde",
        name: "Erde", img: "Erde", orbit: 0.36, size: 36, radius: 56
      },
      mars: {
        seedOffset: 297, au: 1.52, type: "Gesteinsplanet", sizeClass: "Subterran", data: { Temperatur: "−65 °C", Schwerkraft: "3,7 m/s²", Tageslänge: "24,7 Stunden" }, resources: { stone: 90, iron: 130, copper: 120, crystal: 100 },
        ground: "mars", biomeColors: ["#d08a48", "#6e2a1e"], rockColor: "#6a2c1e", craters: .75, pebbles: true, polarCaps: { color: "#f1e6de", from: .92 }, deko: ["fels_mars", "fels_mars", "saeule_mars", "kristall_mars"],
        name: "Mars", img: "Mars", orbit: 0.46, size: 30, radius: 44, needsRocket: true,
        colors: ["#5a1f16", "#6e271a", "#83301e", "#983b23", "#c98452", "#b04a28", "#bd5a2f", "#c86a38", "#8d6f66", "#b39a91"]
      },
      jupiter: {
        seedOffset: 396, au: 5.2, type: "Gasplanet", sizeClass: "Jovian", data: { Temperatur: "−110 °C", Schwerkraft: "24,8 m/s²", Tageslänge: "9,9 Stunden" }, resources: {},
        ground: "jupiter", biomeColors: ["#9a4a30", "#e8ddc8"], gasBiomeRow: 1, spot: [[.45, "#e0603a"], [.85, "#b8321f"], [1.1, "#8c2a1c"], [1.25, "#f4dfc0"]],
        gas: true, name: "Jupiter", img: "Jupiter", orbit: 0.59, size: 52, radius: 72, needsRocket: true,
        colors: ["#8f5a3c", "#a86e48", "#c08558", "#d39c6c", "#f2e2c4", "#e8c99a", "#f0d8ae", "#d9ab7a", "#b5653f", "#a0432c"]
      },
      saturn: {
        seedOffset: 495, au: 9.58, type: "Gasplanet", sizeClass: "Jovian", data: { Temperatur: "−140 °C", Schwerkraft: "10,4 m/s²", Tageslänge: "10,7 Stunden" }, resources: {},
        ground: "saturn", biomeColors: ["#b8862e", "#8f8470"], gasBiomeRow: 0, ring: true,
        gas: true, name: "Saturn", img: "Saturn", orbit: 0.7, size: 50, radius: 64, needsRocket: true,
        colors: ["#9c7a3c", "#ad8a48", "#be9a55", "#cfaa63", "#f5e4b0", "#dcbc72", "#e6c984", "#efd596", "#c9a25c", "#b58c4a"]
      },
      uranus: {
        seedOffset: 594, au: 19.2, type: "Eisriese", sizeClass: "Neptunian", data: { Temperatur: "−195 °C", Schwerkraft: "8,7 m/s²", Tageslänge: "17 Stunden" }, resources: { crystal: 60 },
        ground: "uranus", biomeColors: ["#b8ecf2", "#12708c"], gasBiomeRow: 1,
        gas: true, name: "Uranus", img: "Uranus", orbit: 0.8, size: 40, radius: 52, needsRocket: true,
        colors: ["#1585a0", "#1a98b4", "#20abc8", "#2bbdd8", "#b8f0f5", "#45cfe5", "#62d8ea", "#80e0ee", "#a0e8f2", "#d8f8fa"]
      },
      neptun: {
        seedOffset: 693, au: 30.05, type: "Eisriese", sizeClass: "Neptunian", data: { Temperatur: "−200 °C", Schwerkraft: "11,2 m/s²", Tageslänge: "16 Stunden" }, resources: { crystal: 80 },
        ground: "neptun", biomeColors: ["#6a9ae0", "#081c58"], gasBiomeRow: 1, spot: [[.8, "#06164a"], [1.05, "#10297a"], [1.2, "#d5e8ff"]],
        gas: true, name: "Neptun", img: "Neptun", orbit: 0.9, size: 40, radius: 52, needsRocket: true,
        colors: ["#0b2a6e", "#0e3586", "#12419e", "#174eb6", "#7fb0f0", "#2260c8", "#2f70d4", "#3f80de", "#5a96e8", "#9cc0f5"]
      },
      pluto: {
        seedOffset: 792, au: 39.5, type: "Zwergplanet", sizeClass: "Miniterran", data: { Temperatur: "−225 °C", Schwerkraft: "0,6 m/s²", Tageslänge: "6,4 Tage" }, resources: { stone: 50, crystal: 150 },
        ground: "pluto", biomeColors: ["#dfeaf2", "#7a3626"], rockColor: "#6d5a4c", craters: .4, pebbles: true, heart: { color: "#efe3cc", radius: .5 }, deko: ["fels_pluto", "fels_pluto", "saeule_pluto", "kristall_pluto", "kristall_pluto"],
        name: "Pluto", img: "Pluto", orbit: 1.0, size: 20, radius: 24, needsRocket: true,
        colors: ["#6e5f50", "#7d6d5c", "#8c7b68", "#9b8975", "#e8dcc4", "#b5a48c", "#c3b39b", "#d0c2ab", "#5a4a3c", "#453830"]
      },
      sonne: {
        seedOffset: 891, type: "Stern", sizeClass: "Stern", data: { Temperatur: "5500 °C", Schwerkraft: "274 m/s²", Tageslänge: "ca. 27 Tage (Drehung)" }, resources: {},
        star: true,
        gas: true, noBuild: true, name: "Sonne", img: "Sonne", orbit: 0, size: 90, radius: 96,
        colors: ["#d9480f", "#e8590c", "#f76707", "#fd7e14", "#ffe066", "#ff922b", "#ffa94d", "#ffc034", "#ffd43b", "#fff3a0"]
      }
    }
  },
  alphacentauri: {
    name: "Alpha Centauri", x: 70, y: 35, planets:
    {
      merkur2: {
        seedOffset: 0, au: 0.39, type: "Gesteinsplanet", sizeClass: "Miniterran", data: { Temperatur: "167 °C", Schwerkraft: "3,7 m/s²", Tageslänge: "176 Tage" }, resources: { stone: 80, iron: 150, copper: 90, gold: 60 },
        ground: "merkur", biomeColors: ["#3b2c2a", "#a9a49c"], rockColor: "#3f3d3b", craters: .4, pebbles: true, deko: ["fels_merkur", "fels_merkur", "saeule_merkur"],
        name: "Merkur", img: "Merkur", orbit: 0.16, size: 24, radius: 28, needsRocket: true,
        colors: ["#4a4a4a", "#555555", "#606060", "#6b6b6b", "#8a8580", "#767676", "#828282", "#8e8e8e", "#a3a3a3", "#bcbcbc"]
      }
    }
  },
  sirius: { name: "Sirius", x: 24, y: 30, planets: {} },
  vega: { name: "Vega", x: 78, y: 72, planets: {} },
  kepler452: { name: "Kepler-452", x: 20, y: 74, planets: {} }
};
