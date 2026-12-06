export const MAX_HP = 200;
export const MAX_EP = 200;
export const START_EP = 60;
export const ROUND_TIME = 120;
export const PREP_TIME = 3;
export const ROUNDS_TO_WIN = 3;
export const TOTAL_ROUNDS = 5;

export const KITS = {
  yuji: {
    id: 'yuji',
    name: 'Yuji Itadori',
    title: 'Divergent Fist',
    color: 0xff4d6d,
    color2: 0xffb3c1,
    css: '#ff4d6d',
    desc: 'Close-range brawler. Dash-punch combos, ember burn and devastating Black Flash crits.',
    s1: { key: 'Q', name: 'Divergent Fist', cd: 9, desc: 'Dash 4m forward. 45 dmg punch + 25 dmg delayed aftershock.' },
    s2: { key: 'E', name: 'Ember Insects', cd: 14, desc: '5m cone: 30 dmg + 24 burn over 3s.' },
    ult: { key: 'R', name: 'Black Flash', cd: 0, desc: '6s window: next hit within 8m deals 2.5x dmg + 0.5s stagger.' },
  },
  megumi: {
    id: 'megumi',
    name: 'Megumi Fushiguro',
    title: 'Ten Shadows',
    color: 0x38bdf8,
    color2: 0x0ea5e9,
    css: '#38bdf8',
    desc: 'Tactical zoner. Spectral hounds, slowing shadow pools and dodgeable domain eruptions.',
    s1: { key: 'Q', name: 'Divine Dogs', cd: 12, desc: 'Spectral hound pounces 9m in a line: 55 dmg + knockback.' },
    s2: { key: 'E', name: 'Shadow Pool', cd: 18, desc: '6s pool (r=4.5m): slows enemy 35%, reveals & drains 6/s.' },
    ult: { key: 'R', name: 'Chimera Shadow Garden', cd: 0, desc: '10s domain: 3 shadow eruptions under enemy (40 dmg each, 1s tell).' },
  },
  nobara: {
    id: 'nobara',
    name: 'Nobara Kugisaki',
    title: 'Straw Doll',
    color: 0xfb923c,
    color2: 0xfacc15,
    css: '#fb923c',
    desc: 'Anti-camper marksman. Nail marks ignore defences; her hammer pierces Gloo Walls & cover.',
    s1: { key: 'Q', name: 'Resonance: Nail', cd: 10, desc: 'Hitscan nail marks enemy 5s. Press Q again to snap mark: 40 true dmg.' },
    s2: { key: 'E', name: 'Resonance: Hammer', cd: 15, desc: '25m shockwave pierces Gloo Walls & cover: 70 dmg.' },
    ult: { key: 'R', name: 'Straw Doll Ritual', cd: 0, desc: 'On marked enemy: replays your last 2s damage x1.5 as true dmg.' },
  },
  gojo: {
    id: 'gojo',
    name: 'Satoru Gojo',
    title: 'Limitless / Six Eyes',
    color: 0xa855f7,
    color2: 0x60a5fa,
    css: '#a855f7',
    desc: 'Burst sorcerer. Gravity pull, Gloo-erasing Hollow Purple and stunning Unlimited Void.',
    s1: { key: 'Q', name: 'Lapse: Blue', cd: 12, desc: 'Gravity orb pulls enemy 4m toward you + 35 dmg (up to 13m).' },
    s2: { key: 'E', name: 'Hollow Purple', cd: 16, desc: '0.7s charge, then 15m piercing blast: 90 dmg & erases Gloo Walls.' },
    ult: { key: 'R', name: 'Unlimited Void', cd: 0, desc: 'Domain: information overload stuns enemy 3s + 60 dmg.' },
  },
  sukuna: {
    id: 'sukuna',
    name: 'Ryomen Sukuna',
    title: 'King of Curses',
    color: 0xef4444,
    color2: 0xf43f5e,
    css: '#ef4444',
    desc: 'Relentless slasher. Fast hitscan Dismantle, true-damage Cleave and Malevolent Shrine.',
    s1: { key: 'Q', name: 'Dismantle', cd: 8, desc: 'Instant slash up to 14m: 50 dmg + brief blind/static.' },
    s2: { key: 'E', name: 'Cleave', cd: 13, desc: '6m frontal cone: 65 true dmg through Gloo Walls.' },
    ult: { key: 'R', name: 'Malevolent Shrine', cd: 0, desc: '6s domain: slashes for 30 dmg every 1s while enemy is within 10m.' },
  },
};

export const KIT_LIST = Object.values(KITS);

export function getRandomKit(excludeId = null) {
  const pool = KIT_LIST.filter((k) => k.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)].id;
}
