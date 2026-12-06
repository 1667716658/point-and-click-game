// story.js — the cast, items and clickable hotspots of The Gullrock Light.
// Pure data: no DOM, no canvas. logic.js decides what a click means,
// paint.js decides what a scene looks like, main.js wires them together.

export const TITLE = 'The Gullrock Light';

export const ITEMS = {
  lantern:  { name: 'Storm lantern', short: 'Lantern', blurb: 'Cold, heavy, and out of excuses. It wants a flame.' },
  notebook: { name: 'Keeper\u2019s notebook', short: 'Notebook', blurb: 'Your own handwriting: jobs, tides, and one underlined worry.' },
  brassKey: { name: 'Brass cottage key', short: 'Brass key', blurb: 'Warm from Bram\u2019s pocket. The cottage door knows this key.' },
  matches:  { name: 'Box of matches', short: 'Matches', blurb: 'Dry, thankfully. Nine left. Spend them like money.' },
  cloth:    { name: 'Lens cloth', short: 'Lens cloth', blurb: 'Soft as moth wings, kept for glass that must not be scratched.' },
  crank:    { name: 'Valve crank', short: 'Crank', blurb: 'A square-socket crank, smelling of rain barrel and iron.' },
};

// Hotspot rectangles are in the 1280x720 stage space. walkX is where Wren
// stands to use the hotspot; label is what the cursor announces.
export const HOTSPOTS = {
  shore: [
    { id: 'bram',        label: 'Talk to Bram',        x: 430, y: 330, w: 150, h: 190, walkX: 600 },
    { id: 'cottageDoor', label: 'Keeper\u2019s cottage', x: 118, y: 300, w: 118, h: 210, walkX: 300 },
    { id: 'rainBarrel',  label: 'Rain barrel',         x: 268, y: 428, w: 92,  h: 96,  walkX: 392 },
    { id: 'tidePool',    label: 'Tide pool',           x: 640, y: 500, w: 170, h: 58,  walkX: 700 },
    { id: 'lampStairs',  label: 'Lighthouse stairs',   x: 1008, y: 268, w: 128, h: 252, walkX: 965 },
    { id: 'ferry',       label: 'The ferry Petrel',    x: 742, y: 238, w: 210, h: 84,  walkX: 830 },
    { id: 'cat',         label: 'Miso the cat',        x: 352, y: 492, w: 76,  h: 52,  walkX: 452 },
  ],
  cottage: [
    { id: 'mantel',    label: 'Mantelpiece',   x: 150, y: 238, w: 210, h: 66,  walkX: 300 },
    { id: 'drawer',    label: 'Desk drawer',   x: 884, y: 380, w: 190, h: 96,  walkX: 850 },
    { id: 'logbook',   label: 'Keeper\u2019s logbook', x: 760, y: 300, w: 150, h: 76, walkX: 760 },
    { id: 'fireplace', label: 'Fireplace',     x: 168, y: 322, w: 180, h: 196, walkX: 420 },
    { id: 'bookshelf', label: 'Bookshelf',     x: 1050, y: 180, w: 150, h: 300, walkX: 1000 },
    { id: 'window',    label: 'Storm window',  x: 500, y: 150, w: 220, h: 190, walkX: 610 },
    { id: 'doorOut',   label: 'Out to the shore', x: 56, y: 300, w: 92, h: 220, walkX: 190 },
  ],
  lamp: [
    { id: 'lens',       label: 'Fresnel lens',  x: 470, y: 120, w: 340, h: 330, walkX: 640 },
    { id: 'valve',      label: 'Oil valve',     x: 888, y: 360, w: 150, h: 150, walkX: 860 },
    { id: 'wick',       label: 'Lamp wick',     x: 588, y: 438, w: 110, h: 78,  walkX: 640 },
    { id: 'gallery',    label: 'Gallery rail',  x: 96,  y: 330, w: 220, h: 120, walkX: 350 },
    { id: 'stairsDown', label: 'Stairs down',   x: 1080, y: 330, w: 130, h: 200, walkX: 1040 },
  ],
};

export const SCENE_NAMES = {
  shore: 'Shore — dusk, rising wind',
  cottage: 'Cottage',
  lamp: 'Lamp room',
};

export const INTRO = [
  { who: 'Wren', text: 'The light is out, the ferry Petrel is due at midnight, and Bram has twisted his ankle on the rocks.' },
  { who: 'Wren', text: 'Right. One keeper down, one apprentice up. Talk to Bram first — he knows what failed.' },
];
