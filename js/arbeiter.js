// Hintergrund-Rechner: verteilt das Berechnen der Welten auf mehrere Prozessorkerne.
// Die Kerne bekommen dieselben Funktionen wie das Spiel, die Welten sehen also gleich aus.
// Erlaubt der Browser das nicht, rechnet das Spiel wie bisher selbst.

// Ein berechnetes 1x1-Feld liegt als Zahlenliste vor: je Punkt [Art, r, g, b, sy, Helligkeit]
function unpackCell(d, n) {
  const i = n * 6, type = d.values[i];
  if (!type) return null;
  const c = [d.values[i + 1], d.values[i + 2], d.values[i + 3]];
  return type === 1 ? c : { t: { texture: d.textures[type - 2], sy: d.values[i + 4] }, c, f: d.values[i + 5] };
}

// Läuft im Hintergrund-Kern
function workerMain() {
  onmessage = ({ data: job }) => {
    if (job.type === "chunk") {
      const values = new Float64Array(ART * ART * 6), textures = [];
      for (let j = 0; j < ART; j++)for (let i = 0; i < ART; i++) {
        const v = pixel(job.x + (i + .5) / ART, job.y + (j + .5) / ART, job.p, job.s), at = (j * ART + i) * 6;
        if (!v) continue;
        if (Array.isArray(v)) { values[at] = 1; values.set(v, at + 1); continue }
        let t = textures.indexOf(v.t.texture);
        if (t < 0) t = textures.push(v.t.texture) - 1;
        values[at] = t + 2; values.set(v.c, at + 1); values[at + 4] = v.t.sy; values[at + 5] = v.f;
      }
      const packed = Float32Array.from(values);
      postMessage({ values: packed, textures }, [packed.buffer]);
    } else {
      const { p, s, E, n, row, rows, width } = job, pixels = new Uint8ClampedArray(width * rows * 4);
      for (let y = 0; y < rows; y++)for (let x = 0; x < width; x++) {
        const v = pixel(-E + (x + .5) / n, -E + (row + y + .5) / n, p, s), q = v && (v.c || v);
        if (q) pixels.set([q[0], q[1], q[2], 255], (y * width + x) * 4);
      }
      postMessage({ pixels }, [pixels.buffer]);
    }
  };
}

const pool = (() => {
  const workers = [], idle = [], chunkStore = new Map(), running = new Set();
  // Reihenfolge: sichtbare Felder, dann die Übersicht, dann die Planetenbilder
  let chunkQueue = [];
  const gridQueues = [[], []];
  const api = { active: false, clearChunks() { chunkQueue = [] } };

  function source() {
    const list = (name, value) => `const ${name}=${value};\n`;
    return list("PLANETS", JSON.stringify(PLANETS)) +
      list("SETTINGS", JSON.stringify({ terrain: SETTINGS.terrain, plateauLine: SETTINGS.plateauLine })) +
      list("EARTH_TERRAIN_COLORS", JSON.stringify(EARTH_TERRAIN_COLORS)) +
      list("ART", ART) + "const earthSeaLevels=new Map();\n" +
      list("tileCache", "{maps:new Map(),count:0,planet:null,seed:null,res:null,map:null}") +
      list("P0", P0) + list("rgb", rgb) + list("tint", tint) + list("height", height) + list("rockAt", rockAt) + list("isDesert", isDesert) +
      [hash, noise, terrainElevation, earthSeaLevel, variant, makeTile, tileAt, oasisAt, pixel].join("\n") +
      `\n(${workerMain})();`;
  }
  function stop() {
    api.active = false;
    workers.forEach(w => w.terminate()); workers.length = idle.length = 0;
    chunkQueue = []; gridQueues.forEach(q => q.length = 0); running.clear();
    // Alles neu anfordern lassen, dann rechnet das Spiel selbst
    terrains.clear(); overviews.clear(); planets.forEach(o => o.dirty = true);
  }
  function next() {
    while (idle.length) {
      let job = null;
      while (chunkQueue.length && !job) { const c = chunkQueue.shift(); if (!running.has(c.key) && !chunkStore.has(c.key)) job = c }
      job ||= gridQueues[0].shift() || gridQueues[1].shift();
      if (!job) return;
      const w = idle.pop();
      if (job.key) running.add(job.key);
      w.job = job; w.postMessage(job.message);
    }
  }
  if (SETTINGS.rendering.workers > 0) try {
    const url = URL.createObjectURL(new Blob([source()], { type: "text/javascript" }));
    const count = Math.min(SETTINGS.rendering.workers, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
    for (let i = 0; i < count; i++) {
      const w = new Worker(url);
      w.onmessage = e => { const job = w.job; w.job = null; idle.push(w); job.done(e.data); next() };
      w.onerror = e => { e.preventDefault(); console.warn("Hintergrund-Rechnen aus:", e.message); stop() };
      workers.push(w); idle.push(w);
    }
    api.active = workers.length > 0;
  } catch (e) { console.warn("Hintergrund-Rechnen nicht möglich:", e.message) }

  // Punkte eines Feldes; null = wird gerade berechnet
  api.chunkData = (p, s, x, y) => {
    const key = p + s + ":" + x + "," + y, data = chunkStore.get(key);
    if (data) return data;
    chunkQueue.push({
      key, message: { type: "chunk", p, s, x, y }, done: result => {
        running.delete(key); chunkStore.set(key, result);
        if (chunkStore.size > 900) chunkStore.delete(chunkStore.keys().next().value);
      }
    });
    queueMicrotask(next);
    return null;
  };
  // Ganze Planetenkarte in Streifen berechnen; target.row zählt die fertigen Zeilen
  api.grid = (target, ctx, p, s, E, n, priority, changed) => {
    const width = E * 2 * n;
    for (let row = 0; row < width; row += 12) {
      const rows = Math.min(12, width - row);
      gridQueues[priority - 1].push({
        message: { type: "grid", p, s, E, n, row, rows, width }, done: ({ pixels }) => {
          ctx.putImageData(new ImageData(pixels, width, rows), 0, row);
          target.row += rows;
          if (priority === 2) target.done = target.row >= width;
          changed?.();
        }
      });
    }
    queueMicrotask(next);
  };
  return api;
})();
