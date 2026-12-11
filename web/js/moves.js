// Each Kiki family's own moves (owner: "every Kiki needs its own attack power with shaders", "do it all now"): a quick
// move and a charged move with their own names, and their own look: the colours and the little shapes of the shot,
// the trail, the impact and the charged move, built on its element's moves (attacks.js). The charged move's name
// shows on screen when it is used, and both are on the Kiki's page.
//
// look: c, a, b: the move's three colours (for each element: Ember the fire, the sparks, the deep fire of the boom;
// Water the bubble, the ring, the spray; Leaf the leaves, the petals, the flower's heart; Spark the lightning, the
// sparks, the flash; Stone the boulder, the dust, the ring; Moon the galaxy, the ring, the stars pulled in);
// q, t: the quick shot and its trail; fx: the little shapes it scatters (art.js ELEMENT_FX: main, cols, extra, extraCols).
import { ELEMENT_FX } from './art.js';
import { variant } from './core.js';

const FAMILY = {
  // Ember
  ember: { quick: 'Ember Flick', charged: 'Flare Spin' },
  marshmallow: { quick: 'Toasty Puff', charged: 'Toasted Blaze', look: { c: 0xffa040, a: 0xfff1de, b: 0xc96a2a, q: 0xffc070, t: 0xfff1de, fx: { cols: [0xffd27a, 0xffa04a, 0xfff1de], extra: 'dot', extraCols: [0xffffff] } } },
  sunburst: { quick: 'Sun Spark', charged: 'Solar Flare', look: { c: 0xffb000, a: 0xfff6c8, b: 0xff7a00, q: 0xffd23f, t: 0xfff6c8, fx: { cols: [0xfff27a, 0xffd23f, 0xffb000], extra: 'star', extraCols: [0xffffff], extraSize: 0.8 } } },
  // Water
  puddle: { quick: 'Splash', charged: 'Bubble Burst' },
  flurry: { quick: 'Frost Flick', charged: 'Blizzard Burst', look: { c: 0xdff6ff, a: 0x9fe0ff, b: 0xffffff, q: 0xe8f8ff, t: 0xffffff, fx: { main: 'snowflake', cols: [0xffffff, 0xdff6ff], extra: 'star', extraCols: [0xffffff], extraSize: 0.7 } } },
  lily: { quick: 'Lily Spray', charged: 'Lily Splash', look: { c: 0xffb3d9, a: 0x3fae2a, b: 0xd8f2ff, q: 0xffc4e4, t: 0xffe0f0, fx: { cols: [0xffc4e4, 0xbfeaff], extra: 'leaf', extraCols: [0x5fc94a], extraSize: 1.1 } } },
  rainbow: { quick: 'Prism Drop', charged: 'Rainbow Splash', look: { c: 0x9fdcff, a: 0xff9ad5, b: 0xfff27a, q: 0xc4a8ff, t: 0xfff27a, fx: { cols: [0xff6b6b, 0xffd23f, 0x5fd34b, 0x36b6ff, 0xa97bff], extra: 'star', extraCols: [0xffffff] } } },
  tidecaller: { quick: 'Riptide', charged: 'Tidal Crash', look: { c: 0x2f7fff, a: 0x1f5fcf, b: 0x9fe8ff, q: 0x2f9bf0, t: 0x9fe8ff, fx: { cols: [0x7fd0ff, 0x2f9bf0, 0xffffff] } } },
  // Leaf
  sprout: { quick: 'Leaf Toss', charged: 'Petal Storm' },
  acorn: { quick: 'Acorn Pop', charged: 'Acorn Barrage', look: { c: 0x7fa83a, a: 0xc98a4a, b: 0xffd27a, q: 0xc98a4a, t: 0xd6b07a, fx: { cols: [0x8fbf3a, 0xc98a4a, 0x6f9a30], extra: 'shard', extraCols: [0x8a5a2b], extraSize: 0.6 } } },
  evergreen: { quick: 'Needle Flick', charged: 'Evergreen Gale', look: { c: 0x2e8b47, a: 0xf4fbff, b: 0xfff27a, q: 0x3fa05a, t: 0xf4fbff, fx: { cols: [0x2e8b47, 0x1c6b2a, 0x3fa05a], extra: 'star', extraCols: [0xffffff, 0xfff27a], extraSize: 0.7 } } },
  meadow: { quick: 'Flower Flick', charged: 'Wildflower Whirl', look: { c: 0x7fe05a, a: 0xd9b8ff, b: 0xfff27a, q: 0xffc4e4, t: 0xfff0a0, fx: { cols: [0x9fe85a, 0xffc4e4, 0xd9b8ff] } } },
  pine: { quick: 'Pine Needle', charged: 'Pinecone Pelt', look: { c: 0x2e8b47, a: 0x9a6a3a, b: 0xd6ff8a, q: 0x3fa05a, t: 0xd6ff8a, fx: { cols: [0x2e8b47, 0x3fa05a], extra: 'shard', extraCols: [0x7a4a22], extraSize: 0.7 } } },
  // Spark
  zap: { quick: 'Zap', charged: 'Thunder Hug' },
  aurora: { quick: 'Glimmer', charged: 'Aurora Veil', look: { c: 0x7fffd4, a: 0xc07aff, b: 0xffffff, q: 0x9fffe0, t: 0xc07aff, fx: { cols: [0x7fffd4, 0xc07aff, 0x7fd0ff] } } },
  firefly: { quick: 'Glow Dart', charged: 'Firefly Swarm', look: { c: 0xd6ff5a, a: 0xfff27a, b: 0xffffff, q: 0xd6ff5a, t: 0xfff27a, fx: { main: 'dot', cols: [0xd6ff5a, 0xfff27a], extra: 'bolt', extraCols: [0xffffff], extraSize: 1.6, pace: 0.7 } } },
  fuzz: { quick: 'Static Puff', charged: 'Static Cuddle', look: { c: 0xe6c8ff, a: 0xfff27a, b: 0xffffff, q: 0xf0e0ff, t: 0xffffff, fx: { cols: [0xe6c8ff, 0xffffff] } } },
  // Stone
  pebble: { quick: 'Pebble Toss', charged: 'Rock Roll' },
  geode: { quick: 'Crystal Shard', charged: 'Crystal Crash', look: { c: 0x8a5ad6, a: 0xd9b8ff, b: 0xc9a4ff, q: 0xa97bff, t: 0xd9b8ff, fx: { cols: [0xa97bff, 0xd9b8ff, 0x7a4ad6] } } },
  sandy: { quick: 'Sand Flick', charged: 'Sand Slam', look: { c: 0xd9bc84, a: 0xf0dcb0, b: 0xffd27a, q: 0xe0c08a, t: 0xf0dcb0, fx: { cols: [0xf0dcb0, 0xe0c08a], extra: 'puff', extraCols: [0xf5e6c0], extraSize: 2 } } },
  summit: { quick: 'Snow Stone', charged: 'Avalanche Roll', look: { c: 0xa8a8b8, a: 0xf4fbff, b: 0xd0e8ff, q: 0xc8c8d8, t: 0xf4fbff, fx: { cols: [0xb8b8c8, 0x8f8f9f, 0xffffff] } } },
  // Moon
  dusk: { quick: 'Star Flick', charged: 'Dream Spiral' },
  hoot: { quick: 'Hex Flick', charged: 'Moonlit Hex', look: { c: 0x6a2ab0, a: 0x7fe05a, b: 0xd6ff8a, q: 0x9fe85a, t: 0xc9a4ff, fx: { cols: [0x9fe85a, 0xa97bff], extraCols: [0xd6ff8a] } } },
  moonbeam: { quick: 'Moon Glint', charged: 'Moonbeam Ray', look: { c: 0x7fa8ff, a: 0xe6f0ff, b: 0xffffff, q: 0xe6f0ff, t: 0x9fc4ff, fx: { cols: [0xe6f0ff, 0x9fc4ff], extraCols: [0xffffff] } } },
  shroom: { quick: 'Spore Puff', charged: 'Spore Spiral', look: { c: 0xff6bd5, a: 0x7fe8ff, b: 0xffc4e4, q: 0xff9ad5, t: 0x7fe8ff, fx: { main: 'dot', cols: [0xff9ad5, 0x7fe8ff, 0xd9b8ff], extra: 'star', extraCols: [0xffffff], extraSize: 1.2 } } },
  'golden-spiral': { quick: 'Golden Glint', charged: 'Golden Spiral', look: { c: 0xffb000, a: 0xffe27a, b: 0xfff6c8, q: 0xffd23f, t: 0xfff6c8, fx: { cols: [0xffd23f, 0xffe27a, 0xffffff], extraCols: [0xffd23f] } } },
};
// each element's own colours (the moves as they were before families had their own)
const BASE = {
  Ember: { c: 0xff6a1a, a: 0xffe27a, b: 0xff3a0a, q: 0xff8a1f, t: 0xffb000, flash: 'rgba(255,120,30,.75)' },
  Water: { c: 0x7fd0ff, a: 0x36b6ff, b: 0x9fdcff, q: 0x7fd0ff, t: 0xbfeaff, flash: 'rgba(80,190,255,.7)' },
  Leaf: { c: 0x5fd34b, a: 0xffc4e4, b: 0xffe27a, q: 0x7fe05a, t: 0x9fe85a, flash: 'rgba(140,230,120,.65)' },
  Spark: { c: 0xffe27a, a: 0xfff27a, b: 0xffffff, q: 0xfff27a, t: 0xffffff, flash: 'rgba(255,245,170,.85)' },
  Stone: { c: 0x9c8466, a: 0xc9b08a, b: 0xe0b070, q: 0xd9b27a, t: 0xc9b08a, flash: 'rgba(230,190,130,.6)' },
  Moon: { c: 0x9c5cff, a: 0xc9a4ff, b: 0xd9b8ff, q: 0xc9a4ff, t: 0xe2ccff, flash: 'rgba(170,110,255,.75)' },
};
const flashOf = hex => { const r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255, w = x => Math.round(x + (255 - x) * 0.25); return `rgba(${w(r)},${w(g)},${w(b)},.72)`; };
/** A Kiki's moves: { quick, charged (their names), el, look } (look as above, for attacks.js). */
export function movesOf(sp) {
  const v = variant(sp), F = FAMILY[v.family] || {}, el = BASE[v.element] ? v.element : 'Leaf', L = F.look || {};
  const look = { ...BASE[el], ...L, fx: { ...ELEMENT_FX[el], ...(L.fx || {}) } };
  if (L.c && !L.flash) look.flash = flashOf(L.c);
  return { quick: F.quick || 'Tackle', charged: F.charged || 'Big Burst', el, look };
}
export const FAMILIES = Object.keys(FAMILY);
