// Neon Coast — a fictional sunset coastal city. Same schema the engine's world builder reads.
const V = [['Bayshore Ave', -600], ['Palm Ave', -480], ['Flamingo Ave', -360], ['Mango Ave', -240], ['Coral Ave', -120], ['Neon Blvd', 0, 24], ['Starlight Ave', 120], ['Lagoon Ave', 240], ['Pelican Ave', 360], ['Ocean Drive', 480, 22]];
const H = [['Harbor St', -660], ['Cypress St', -540], ['Marlin St', -420], ['Tide St', -300], ['Main St', -180, 22], ['Seabreeze St', -60], ['Sunset Strip', 60, 24], ['Hibiscus St', 180], ['Driftwood St', 300], ['Riviera St', 420], ['Sandpiper St', 540], ['Lighthouse Rd', 660]];
const MAP = {
  source: 'Procedural (original fictional city)',
  bounds: { x0: -740, x1: 640, z0: -800, z1: 800 },
  ring: { x0: -700, z0: -760, z1: 760 },
  ocean: { x: 640, beach: 492 },
  vstreets: V.map(([name, x, w]) => ({ name, x, z0: -760, z1: 760, w: w || 16 })),
  hstreets: H.map(([name, z, w]) => ({ name, z, x0: -700, x1: 480, w: w || 16 })),
  freeways: [
    { name: 'Coast Hwy', kind: 'v', pos: -700, a: -760, b: 760, w: 28 },
    { name: 'Skyline Fwy', kind: 'h', pos: -760, a: -700, b: 480, w: 28 },
    { name: 'Gulf Fwy', kind: 'h', pos: 760, a: -700, b: 480, w: 28 },
  ],
  landmarks: [
    { id: 'crown', name: 'Coastline Tower', kind: 'crown', h: 250, at: [60, -240] },
    { id: 'piedmont', name: 'Sunrise Tower', kind: 'piedmont', h: 228, at: [-60, -360] },
    { id: 'hale', name: 'Marlin Center', kind: 'hale', h: 190, at: [180, -120] },
    { id: 'jukebox', name: 'Vista Plaza', kind: 'jukebox', h: 168, at: [-180, -120] },
    { id: 'plaza', name: 'Harbor One', kind: 'tower', h: 150, at: [60, -480] },
    { id: 'bay', name: 'Bay Tower', kind: 'tower', h: 138, at: [-180, -480] },
    { id: 'arena', name: 'Neon Arena', kind: 'arena', h: 30, at: [300, -360] },
    { id: 'stadium', name: 'Coast Stadium', kind: 'stadium', h: 40, at: [-590, 540], block: [-700, -480, 420, 660] },
    { id: 'cityhall', name: 'City Hall', kind: 'civic', h: 30, at: [-60, -120] },
  ],
  parks: [{ name: 'Bayfront Park', at: [420, -600] }, { name: 'Flamingo Park', at: [-420, 120] }],
  pois: [], rails: [], creeks: [], greenways: [],
  lightrail: [[60, -745], [60, 745]],
  zones: [
    { name: 'The Beach', x0: 480, x1: 2000, z0: -2000, z1: 2000, style: 'beach' },
    { name: 'Downtown', x0: -240, x1: 240, z0: -800, z1: 0, style: 'downtown' },
    { name: 'Neon Strip', x0: -240, x1: 240, z0: 0, z1: 800, style: 'strip' },
    { name: 'Marina', x0: 240, x1: 480, z0: -800, z1: 0, style: 'marina' },
    { name: 'Ocean Beach', x0: 240, x1: 480, z0: 0, z1: 800, style: 'deco' },
    { name: 'Palm Heights', x0: -800, x1: -240, z0: -800, z1: 0, style: 'heights' },
    { name: 'Old Town', x0: -800, x1: -240, z0: 0, z1: 800, style: 'oldtown' },
  ],
};
export default MAP;
