// logic.js — the pure puzzle state machine of The Gullrock Light.
// No DOM, no canvas, no timers: applyAction(state, action) returns the next
// state plus dialogue lines, so tests can play the whole game headlessly.
//
// The chain, in story order (every step is clued in dialogue or the logbook):
//   1. Talk to Bram; how you answer sets his trust and he hands over the key.
//   2. Unlock the cottage; take matches and the lens cloth; read the logbook
//      (clean lens, fit crank, open oil, then light — and the crank is in
//      the rain barrel, where Bram dropped it).
//   3. Fish the crank from the rain barrel. Light the storm lantern with a
//      match (combine in the inventory) or the lamp room is pitch black.
//   4. In the lamp room: clean the lens with the cloth, fit the crank to the
//      valve and turn it, then light the wick with a match. The Petrel
//      answers with her horn. Three brass moths hide for completionists.

import { ITEMS } from './story.js';

export function createState() {
  return {
    scene: 'shore',
    inventory: ['lantern', 'notebook'],
    flags: {},
    trust: 0,
    moths: [],
    clicks: 0,
    hints: 0,
    won: false,
  };
}

const line = (who, text) => ({ who, text });
const wren = (text) => line('Wren', text);
const bram = (text) => line('Bram', text);

function clone(state) {
  return JSON.parse(JSON.stringify(state));
}

function give(state, item) {
  if (!state.inventory.includes(item)) state.inventory.push(item);
}

function take(state, item) {
  state.inventory = state.inventory.filter((i) => i !== item);
}

export function has(state, item) {
  return state.inventory.includes(item);
}

// The one contextual hint: always the next story step, never a dead end.
export function hintFor(state) {
  const f = state.flags;
  if (state.won) return 'The light is lit and the Petrel is safe. Play again any time.';
  if (!f.metBram) return 'Talk to Bram, sitting by the crates. He knows what failed.';
  if (!f.cottageOpen) return 'Use the brass key on the cottage door (or just click the door).';
  if (!has(state, 'matches') && !f.matchesTaken) return 'Search the cottage: matches live on the mantelpiece.';
  if (!has(state, 'cloth') && !f.clothUsed) return 'The desk drawer in the cottage holds the lens cloth.';
  if (!f.readLog) return 'Read the keeper\u2019s logbook on the cottage desk.';
  if (!has(state, 'crank') && !f.crankFitted) return 'Bram dropped the valve crank in the rain barrel by the cottage.';
  if (!f.lanternLit) return 'Select the matches, then click the storm lantern to light it.';
  if (!f.lensClean) return 'Climb to the lamp room and clean the lens with the cloth (select cloth, click lens).';
  if (!f.crankFitted) return 'Fit the crank to the oil valve (select crank, click valve).';
  if (!f.oilFlowing) return 'Turn the fitted crank: click the oil valve again.';
  return 'Everything is ready. Light the wick with a match (select matches, click wick).';
}

export function objectiveFor(state) {
  const f = state.flags;
  if (state.won) return 'Objective complete — Petrel safe';
  if (!f.metBram) return 'Objective: why did the light go out?';
  if (!f.lanternLit) return 'Objective: relight the light before midnight';
  if (!f.oilFlowing) return 'Objective: clean lens, open oil valve';
  return 'Objective: light the wick';
}

// Combining two inventory items. Returns null when the pair does nothing.
export function combineItems(state, a, b) {
  const pair = [a, b].sort().join('+');
  const s = clone(state);
  if (pair === 'lantern+matches') {
    if (s.flags.lanternLit) return { state: s, lines: [wren('Already lit, and burning steady. No sense wasting a match.')], sound: 'deny' };
    s.flags.lanternLit = true;
    return { state: s, lines: [wren('One match, cupped against the wind… there. The storm lantern catches and holds.')], sound: 'light' };
  }
  if (pair === 'cloth+lantern') {
    return { state: s, lines: [wren('The lantern glass is fine. The big lens upstairs is the one wearing soot.')], sound: 'deny' };
  }
  if (pair === 'crank+matches') {
    return { state: s, lines: [wren('Setting fire to the crank helps nobody, least of all the ferry.')], sound: 'deny' };
  }
  if (pair === 'brassKey+notebook' || pair === 'notebook+brassKey') {
    return { state: s, lines: [wren('I could scratch a reminder with the key. Or just remember: cottage, then lamp.')], sound: 'deny' };
  }
  return null;
}

export function examineItem(state, item) {
  if (item === 'notebook') {
    const f = state.flags;
    const done = (ok) => (ok ? '\u2713' : '\u00b7');
    return [
      wren(`Notebook: ${done(f.metBram)} ask Bram · ${done(f.cottageOpen)} cottage · ${done(f.lanternLit)} lit lantern · ${done(f.lensClean)} clean lens · ${done(f.oilFlowing)} oil flowing · ${done(state.won)} light the wick.`),
      wren(`Brass moths found: ${state.moths.length} of 3. Bram hides them; keepers collect odd things.`),
    ];
  }
  if (item === 'lantern' && state.flags.lanternLit) {
    return [wren('The storm lantern burns with a small, brave, perfectly round flame.')];
  }
  return [wren(ITEMS[item] ? ITEMS[item].blurb : 'Nothing special.')];
}

// Bram remembers both your manners and your progress.
function bramTalk(state) {
  const f = state.flags;
  if (!f.metBram) {
    return {
      lines: [
        bram('Wren! Mind the rocks, I already introduced myself to one. Ankle\u2019s twisted, light\u2019s out, and the Petrel makes the channel at midnight.'),
        wren('The lamp just… stopped?'),
        bram('Sooted lens, dry wick, and I dropped the valve crank somewhere stupid. It needs a keeper up those stairs, and tonight that\u2019s you.'),
      ],
      choices: [
        { id: 'bramKind', text: '\u201cSit tight, Bram. I\u2019ll relight her.\u201d' },
        { id: 'bramBlunt', text: '\u201cYou picked a fine night to fall over.\u201d' },
        { id: 'bramPractical', text: '\u201cTell me exactly what failed, in order.\u201d' },
      ],
      sound: 'talk',
    };
  }
  if (state.won) {
    return { lines: [bram(state.trust > 0
      ? 'There she turns. You kept your word, Wren — and the Petrel kept her hull. Keeper\u2019s work.'
      : 'There she turns. Grumbled at me, then saved the ferry anyway. That\u2019s keeper\u2019s work too.')], sound: 'talk' };
  }
  if (!f.cottageOpen) return { lines: [bram('Cottage first. Matches on the mantel, cloth in the drawer, and read my logbook before you touch the lamp.')], sound: 'talk' };
  if (!f.lanternLit) return { lines: [bram('You\u2019ll want that storm lantern lit before the lamp room. Black as a boot up there. Matches, then lantern.')], sound: 'talk' };
  if (!f.lensClean) return { lines: [bram('Lens first, Wren. A lit lamp behind soot is just a rumour of a light.')], sound: 'talk' };
  if (!f.oilFlowing) return { lines: [bram('Crank on the valve, then turn it till the oil sighs. You\u2019ll hear it.')], sound: 'talk' };
  return { lines: [bram('Oil\u2019s flowing and the lens is clean. One match, Wren. Bring her home.')], sound: 'talk' };
}

function bramChoice(state, id) {
  const s = state;
  s.flags.metBram = true;
  give(s, 'brassKey');
  if (id === 'bramKind') {
    s.trust += 1;
    return { lines: [bram('…Thank you. Here — cottage key. Matches on the mantel, lens cloth in the desk drawer, and my logbook tells the rest. I dropped the valve crank in the rain barrel, don\u2019t ask.')], sound: 'pickup' };
  }
  if (id === 'bramBlunt') {
    s.trust -= 1;
    return { lines: [bram('Ha! Fair. Falling\u2019s my new hobby. Here, cottage key — matches on the mantel, cloth in the drawer, logbook on the desk. Crank\u2019s in the rain barrel, since you\u2019re asking with your eyebrows.')], sound: 'pickup' };
  }
  return { lines: [bram('In order, then: lens sooted, oil valve shut, crank dropped in the rain barrel. Cottage key — matches on the mantel, cloth in the drawer, logbook on the desk. Clean, crank, oil, flame. In that order.')], sound: 'pickup' };
}

function collectMoth(state, id, where) {
  if (state.moths.includes(id)) return null;
  state.moths.push(id);
  return wren(`A brass moth, ${where}. Bram\u2019s doing — ${state.moths.length} of 3. Keepers collect odd things.`);
}

// applyAction(state, actionId, selectedItem)
//   actionId: a hotspot id, a dialogue choice id, or 'hint'.
//   selectedItem: inventory item the player has selected, or null.
// Returns { state, lines, choices?, sound, sceneChanged? }.
export function applyAction(state, actionId, selectedItem = null) {
  const s = clone(state);
  s.clicks += 1;
  const f = s.flags;
  const out = (lines, sound = 'click', extra = {}) => ({ state: s, lines, sound, ...extra });

  if (actionId === 'hint') {
    s.hints += 1;
    return out([line('Hint', hintFor(s))], 'hint');
  }
  if (actionId.startsWith('bram') && actionId !== 'bram') {
    const r = bramChoice(s, actionId);
    return out(r.lines, r.sound);
  }

  switch (actionId) {
    case 'bram': {
      const r = bramTalk(s);
      return out(r.lines, r.sound, r.choices ? { choices: r.choices } : {});
    }
    case 'cat':
      return out([wren('Miso is supervising. She has seen three keepers and outlived two storms; her standards are exacting.')], 'meow');
    case 'ferry':
      return out([wren(s.won
        ? 'The Petrel slides through the channel, horn still echoing. Safe water, thanks to a lit lens.'
        : 'The ferry Petrel, running for the channel. Without the light she\u2019ll find the rocks by touch.')]);
    case 'tidePool': {
      const moth = collectMoth(s, 'pool', 'tucked under the pool\u2019s lip');
      if (moth) return out([moth], 'pickup');
      return out([wren('A tide pool holding one small, furious crab and the whole evening sky.')]);
    }
    case 'cottageDoor': {
      if (f.cottageOpen) { s.scene = 'cottage'; return out([wren('In out of the wind. The cottage smells of tea and lamp oil.')], 'door', { sceneChanged: true }); }
      if (has(s, 'brassKey')) {
        f.cottageOpen = true; s.scene = 'cottage';
        return out([wren('The brass key turns like it was oiled yesterday. Inside, then.')], 'unlock', { sceneChanged: true });
      }
      return out([wren('Locked. Bram will have the key — he locks up like the sea might steal the teapot.')], 'deny');
    }
    case 'rainBarrel': {
      if (!f.metBram) return out([wren('A rain barrel, full of sky. Something iron glints at the bottom… ask Bram first.')]);
      if (!has(s, 'crank') && !f.crankFitted) {
        give(s, 'crank');
        return out([wren('Sleeve up, arm in, dignity out. Got it — the valve crank, cold as a secret.')], 'pickup');
      }
      return out([wren('Just rainwater and my reflection, looking appropriately damp.')]);
    }
    case 'lampStairs': {
      if (!f.lanternLit) {
        return out([wren('The stairwell is pitch black and the steps are worn to soap. I need the storm lantern lit first — matches, then lantern.')], 'deny');
      }
      s.scene = 'lamp';
      return out([wren('Up the iron stairs, lantern swinging. The lamp room smells of oil and old storms.')], 'door', { sceneChanged: true });
    }
    case 'doorOut':
      s.scene = 'shore';
      return out([wren('Back into the wind. The sea is getting louder, or the ferry is getting closer.')], 'door', { sceneChanged: true });
    case 'stairsDown':
      s.scene = 'shore';
      return out([wren('Down carefully. Bram would never forgive a matching pair of twisted ankles.')], 'door', { sceneChanged: true });
    case 'mantel': {
      if (!f.matchesTaken) {
        f.matchesTaken = true; give(s, 'matches');
        return out([wren('Matches, dry as a sermon. Nine left — spend them like money.')], 'pickup');
      }
      return out([wren('A clock, a shell, and a photograph of Bram with considerably more hair.')]);
    }
    case 'drawer': {
      if (!f.clothTaken) {
        f.clothTaken = true; give(s, 'cloth');
        return out([wren('The lens cloth, folded with keeper precision. Soft as moth wings.')], 'pickup');
      }
      return out([wren('String, stamps, and a drawer that has given up its one secret.')]);
    }
    case 'logbook': {
      f.readLog = true;
      return out([
        line('Logbook', '\u201cLamp order, always: clean the lens, fit the crank, open the oil, THEN flame. A lit wick behind soot guides nobody.\u201d'),
        line('Logbook', '\u201cCrank lives on the valve. If it is not on the valve, I have dropped it somewhere stupid. Check the rain barrel.\u201d'),
      ], 'page');
    }
    case 'fireplace':
      return out([wren('Embers and a kettle. Lighting the lantern from the fire would work, but matches travel better.')]);
    case 'bookshelf': {
      const moth = collectMoth(s, 'shelf', 'between the tide tables');
      if (moth) return out([moth], 'pickup');
      return out([wren('Tide tables, wreck reports, and a novel Bram swears he has never cried over.')]);
    }
    case 'window':
      return out([wren('Rain needling the glass. Out there: one dark lighthouse, one approaching ferry, no pressure.')]);
    case 'lens': {
      if (f.lensClean) return out([wren('The lens is clear as spring water. Every ring of glass is ready to throw the light for miles.')]);
      if (selectedItem === 'cloth') {
        f.lensClean = true; f.clothUsed = true; take(s, 'cloth');
        return out([wren('Slow circles, ring by ring. The soot lifts, and the great lens breathes again.')], 'clean');
      }
      return out([wren('Soot over every ring of the Fresnel lens. It needs the lens cloth — select it, then click the lens.')], 'deny');
    }
    case 'valve': {
      if (f.oilFlowing) return out([wren('The valve stands open and the oil sighs through, steady as a heartbeat.')]);
      if (f.crankFitted) {
        f.oilFlowing = true;
        return out([wren('The crank turns — stiff, then willing. Oil sighs up the pipe to the wick. Now: flame.')], 'crank');
      }
      if (selectedItem === 'crank') {
        f.crankFitted = true; take(s, 'crank');
        return out([wren('The crank seats onto the valve spindle with a square, satisfied clunk. Click the valve to turn it.')], 'fit');
      }
      return out([wren('The oil valve, missing its crank. A square spindle waits for a square socket — select the crank, then click here.')], 'deny');
    }
    case 'wick': {
      if (s.won) return out([wren('It burns. It actually burns. Look at that light go.')]);
      if (selectedItem !== 'matches') {
        return out([wren('The wick, trimmed and waiting. It wants a match — select the matches, then click the wick.')], 'deny');
      }
      if (!f.lensClean) return out([wren('Not yet. A flame behind a sooted lens is a rumour, not a light. Clean the lens first.')], 'deny');
      if (!f.oilFlowing) return out([wren('The wick is dry — it would flare and die. Fit the crank and open the oil valve first.')], 'deny');
      s.won = true; s.scene = 'shore';
      return out([
        wren('One match. The wick takes it, thinks about it… and blooms into light.'),
        line('The Petrel', '— a long horn blast rolls in off the water. She has seen the light. She is turning for the channel.'),
        bram(s.trust > 0
          ? 'There she turns! You kept your word, Wren. Keeper\u2019s work, that.'
          : 'There she turns! Grumbled at me, then saved the ferry anyway. Keeper\u2019s work, that.'),
      ], 'win', { sceneChanged: true });
    }
    case 'gallery': {
      const moth = collectMoth(s, 'gallery', 'wired to the gallery rail');
      if (moth) return out([moth], 'pickup');
      return out([wren('From the gallery rail the whole black sea is moving. Somewhere out there, the Petrel is listening for light.')]);
    }
    default:
      return out([wren('Nothing answers there.')], 'deny');
  }
}

// The opening of a winning playthrough (the tests finish it, including the
// matches+lantern combine, to prove the game completes end to end).
export const WINNING_PATH = [
  ['bram', null],
  ['bramKind', null],
  ['cottageDoor', null],
  ['mantel', null],
  ['drawer', null],
  ['logbook', null],
  ['doorOut', null],
  ['rainBarrel', null],
  ['lampStairs', null], // refused: lantern not lit yet
];
