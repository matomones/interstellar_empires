const FUSION_MASKS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 19, 23, 27, 31,
  38, 39, 46, 47, 55, 63, 76, 77, 78, 79, 95, 110, 111, 127, 137, 139,
  141, 143, 155, 159, 175, 191, 205, 207, 223, 239, 255
];

const ROOF_CHANCE = SETTINGS.roofs.chance;
const ROOF_ROW = SETTINGS.roofs.color;
const hasRoof = (x, y) => hash(x, y, 913) < ROOF_CHANCE;

function fusionMask(x, y, size, same) {
  const north = same(x, y - size), east = same(x + size, y);
  const south = same(x, y + size), west = same(x - size, y);
  let mask = (north ? 1 : 0) | (east ? 2 : 0) | (south ? 4 : 0) | (west ? 8 : 0);
  if (north && east && same(x + size, y - size)) mask |= 16;
  if (south && east && same(x + size, y + size)) mask |= 32;
  if (south && west && same(x - size, y + size)) mask |= 64;
  if (north && west && same(x - size, y - size)) mask |= 128;
  return mask;
}

function fusionTile(x, y, have, size, buildings) {
  const same = (cx, cy) => {
    const neighbor = buildings[cx + "," + cy];
    return !!neighbor && neighbor.k === have.k && buildingSize(neighbor) === size;
  };
  const mask = fusionMask(x, y, size, same);
  if (!mask) return null;

  const index = FUSION_MASKS.indexOf(mask);
  if (index < 0) return null;
  // Dächer verbinden sich nur mit benachbarten Dächern
  const roof = hasRoof(x, y) ? fusionMask(x, y, size, (cx, cy) => same(cx, cy) && hasRoof(cx, cy)) & 15 : null;
  const part = hash(x, y, 914);
  const extra = part < SETTINGS.roofs.windowChance ? "fenster" : part < SETTINGS.roofs.windowChance + SETTINGS.roofs.chimneyChance ? "schornstein" : null;
  return { index, roof, extra, station: ((x + 2 * y) % 4 + 4) % 4 };
}
