import { fnv1a } from './engine/hash.js';

// Pixel art drawn in code: each sprite is a grid of characters, each character maps to a color.
const BASE = {
  k: '#3b2a20', // outline
  s: '#ffd9b3', // skin
  e: '#2b2b2b', // eyes
  w: '#ffffff',
  p: '#ff9aa2', // blush
  m: '#c0392b', // mouth
  d: '#4a4a6a', // pants
  o: '#c98d5b', // wood
  O: '#e0a872', // light wood
  y: '#ffd34d', // yellow
  l: '#b08a2e', // memo lines
  g: '#4caf50', // leaves
  P: '#d2691e', // pot
  b: '#3b82c4', // blue marker
  r: '#e0484d', // red marker
  t: '#9aa5b1', // tray
};

export const SPRITES = {
  advisor: [
    '....kkkkkk....',
    '..kkhhhhhhkk..',
    '.khhhhhhhhhhk.',
    '.khhhhhhhhhhk.',
    'khhssssssssshk',
    'kssssssssssssk',
    'ksseesssseessk',
    'ksseesssseessk',
    'kssssssssssssk',
    'kspssssssssspk',
    '.kssssmmssssk.',
    '...kksssskk...',
    '..kcccwwccck..',
    '.kccccwwcccck.',
    'ksccccccccccsk',
    '.kcccccccccck.',
    '..kddk..kddk..',
    '..kkkk..kkkk..',
  ],
  whiteboard: [
    'kkkkkkkkkkkkkkkkkkkk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwbbbbbbbwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwbbbbwwwwbbbbbwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwrrrrrwwwbbbbwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkkkkkk',
    '..tttttttttttttttt..',
  ],
  cabinet: [
    'kkkkkkkkkkkk',
    'kooooooooook',
    'koOOOOOOOOok',
    'koOOOyyOOOok',
    'koOOOOOOOOok',
    'kooooooooook',
    'koOOOOOOOOok',
    'koOOOyyOOOok',
    'koOOOOOOOOok',
    'kooooooooook',
    'koOOOOOOOOok',
    'koOOOyyOOOok',
    'koOOOOOOOOok',
    'kooooooooook',
    'kkkkkkkkkkkk',
  ],
  desk: [
    '....yyyyyy......gg......',
    '....ylllly.....gggg.....',
    '....yyyyyy.....PPPP.....',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
    'kooooooooooooooooooooook',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
    '.ko..................ok.',
    '.ko..................ok.',
    '.ko..................ok.',
    '.kk..................kk.',
  ],
  door: [
    '..kkkkkkkk..',
    '.kddddddddk.',
    'kddddddddddk',
    'kdDDDDDDDDdk',
    'kdDDDDDDDDdk',
    'kdDDDDDDDDdk',
    'kdDDDDDDDDdk',
    'kddddddddddk',
    'kdDDDDDDDDdk',
    'kdDDDDDDDydk',
    'kdDDDDDDDDdk',
    'kdDDDDDDDDdk',
    'kddddddddddk',
    'kdDDDDDDDDdk',
    'kdDDDDDDDDdk',
    'kdDDDDDDDDdk',
    'kddddddddddk',
    'kkkkkkkkkkkk',
  ],
};

export function pixelSVG(rows, palette = {}) {
  const pal = { ...BASE, ...palette };
  const w = Math.max(...rows.map((r) => r.length));
  let rects = '';
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      // 1.02 overlaps neighbours slightly so no hairline gaps appear when scaled
      if (pal[c] && c !== '.') rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[c]}"/>`;
    })
  );
  return `<svg viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

export const advisorSVG = (hair, outfit) => pixelSVG(SPRITES.advisor, { h: hair, c: outfit });
export const doorSVG = (color, dark) => pixelSVG(SPRITES.door, { d: color, D: dark });
export const propSVG = (name) => pixelSVG(SPRITES[name]);

// New advisors get a hair color from a hash of the office name: stable, and spread over the palette.
const HAIRS = ['#2b2b2b', '#6b3e26', '#d4a017', '#a0522d', '#c0392b', '#5d6d7e', '#e67e22', '#8e44ad'];
export const hairFor = (name) => HAIRS[fnv1a(name) % HAIRS.length];

// Walkable floor of the office scene, 16 x 5 tiles ('#' = furniture). Spots are where you stand to use an object.
export const FLOOR = {
  grid: [
    '................',
    '................',
    '##..............',
    '##..######.###..',
    '##..######.###..',
  ],
  start: [14, 4],
  spots: { whiteboard: [3, 0], cabinet: [2, 3], memo: [10, 2], advisor: [10, 4] },
};
