export const DRAFT_MS = 8000
export const heroes = [
  [
    'Rook',
    'Gunslinger',
    1,
    'Fan the hammer, dive through fire, and mark an entire crowd for execution.',
    150,
    0xffb340,
    [
      ['Deadeye', 'Hold to fire heavy rounds. Every sixth shot deals double damage.', 'target'],
      ['Wild Card', 'Fan a volley across up to six enemies. A lone target takes extra damage.', 'cards', 4],
      ['Smoke Roll', 'Phase forward, prime your sixth shot and leave an explosive decoy.', 'dash', 5],
      ['High Noon', 'Mark every nearby enemy. Call down three volleys from above.', 'sun', 18],
    ],
    ['Royal Flush', 'Every third shot doubles. Wild Card fires twice.', 'cards'],
  ],
  [
    'Vale',
    'Storm pilot',
    1,
    'Take flight with a lightning repeater and keep your crew alive from above.',
    135,
    0x62ffe4,
    [
      ['Repeater', 'Hold for a continuous stream of electric rounds.', 'bolt'],
      ['Jetstream', 'Blast upward and hover. Shoot faster while airborne.', 'wings', 5],
      ['Field Medic', 'Deploy a healing field that pulses for you and your crew.', 'heal', 9],
      ['Thunderhead', 'Eight lightning strikes chase nearby enemies for four seconds.', 'storm', 18],
    ],
    ['Cloudburst', 'Jetstream calls four lightning strikes. Healing pulses also shock enemies.', 'storm'],
  ],
  [
    'Brick',
    'Brawler',
    2,
    'Crash into a pack, turn damage into armor, then bring the roof down.',
    205,
    0xff783e,
    [
      ['Rivet Burst', 'A wide blast that hits harder at close range.', 'burst'],
      ['Freight Train', 'Rocket forward, smashing enemies along your path.', 'dash', 4],
      ['Ironclad', 'Guard for three seconds. Store incoming damage for a blast.', 'shield', 9],
      ['Demolition', 'Leap high, then slam down for massive area damage.', 'impact', 15],
    ],
    ['Aftershock', 'Every charge ends in a shockwave. Demolition hits twice.', 'impact'],
  ],
  [
    'Vex',
    'Occultist',
    2,
    'Fold space, bind enemies in a vortex, and drain the life out of the survivors.',
    130,
    0xd09aff,
    [
      ['Hex', 'Hurl dark energy that splashes onto nearby foes.', 'eye'],
      ['Gravity Well', 'Summon a pulsing vortex at the target that pulls enemies together.', 'vortex', 6],
      ['Phase Shift', 'Blink through space and detonate both ends of the rift.', 'dash', 5],
      ['Last Rites', 'Drain nearby enemies and restore health with every pulse.', 'moon', 18],
    ],
    ['Event Horizon', 'Blink leaves a second gravity well. All wells have a wider reach.', 'vortex'],
  ],
  [
    'Kite',
    'Acrobat',
    3,
    'Swing above the skyline, build speed, and cash it all in with a diving kick.',
    125,
    0xffdf44,
    [
      ['Zip Shots', 'Twin darts deal up to 60% more damage at high speed.', 'darts'],
      ['Skyhook', 'Hold to swing from an overhead anchor. Steer, then release to fling yourself.', 'hook', 1],
      ['Dropkick', 'Dive toward your aim. The landing blast scales with entry speed.', 'impact', 4],
      [
        'Slipstream',
        'Gain invulnerability and trail lightning through the air for five seconds.',
        'wings',
        20,
      ],
    ],
    ['Live Wire', 'Swinging shocks nearby foes. Dropkick instantly resets Skyhook and launches you.', 'bolt'],
  ],
  [
    'Ash',
    'Duelist',
    3,
    'Chain blade dashes through a crowd and turn a perfect parry into a killing spree.',
    145,
    0xff5476,
    [
      ['Blood Arc', 'Cut a broad arc up close or send a narrow blade wave at range.', 'blade'],
      ['Ghost Cut', 'Dash through enemies. A kill immediately refreshes this skill.', 'dash', 3],
      ['Riposte', 'Parry for one second. Blocking a hit triggers an empowered counterattack.', 'shield', 5],
      ['Red Requiem', 'Vanish into a flurry of strikes against up to eight targets.', 'burst', 17],
    ],
    ['Twin Shadows', 'Ghost Cut and Blood Arc leave echoes that strike again for 40% damage.', 'blade'],
  ],
].map(([name, role, difficulty, bio, hp, color, kit, power]) => ({
  name,
  role,
  difficulty,
  bio,
  hp,
  color,
  kit,
  power,
}))
export const keys = ['LMB', 'RMB', 'E', 'Q']
export const items = {
  powder: ['Black Powder', '+22% attack and skill damage per stack.', 'burst', 4],
  spring: ['Mainspring', '+25% primary fire rate per stack.', 'darts', 4],
  wire: [
    'Copper Coil',
    'Hits arc to one extra foe per stack for 40% damage. Alone, the target takes a 15% echo.',
    'bolt',
    3,
  ],
  heart: ['Blood Bank', '+40 max health and +2 healing per second per stack.', 'heal', 4],
  haste: ['Stopwatch', '+30% ability recharge speed per stack.', 'clock', 4],
  boots: ['Wing Tips', '+15% movement speed and another midair jump per stack.', 'wings', 3],
  bomb: ['Blast Cap', 'Dashing drops a mine for 110 damage per stack after a short delay.', 'impact', 3],
  fang: ['Fang', 'Restore 6% of direct damage as health per stack, up to 18 HP per second.', 'moon', 3],
  crit: ['Loaded Dice', '+20% chance per stack to deal double damage with primary fire.', 'cards', 4],
  star: [
    'Falling Star',
    'Land from a jump to hit nearby enemies for 95 damage per stack. 2s cooldown.',
    'sun',
    3,
  ],
  shell: ['Iron Vest', '+25 armor per stack. 50 armor blocks a third of incoming damage.', 'shield', 4],
  glass: ['Witch Glass', '+35% skill damage per stack. Includes ongoing skill effects.', 'vortex', 4],
  storm: [
    'Ball Lightning',
    'Every dash stores a storm. Your next direct hit fires five bolts for 35 damage each.',
    'storm',
    1,
  ],
  comet: [
    'Meteor Club',
    'Primary hits rain down meteors for 48% of their damage in a wide area.',
    'impact',
    1,
  ],
  rush: [
    'Terminal Velocity',
    'Gain up to 65% more damage with speed. Dash recharges twice as fast.',
    'dash',
    1,
  ],
  ghost: [
    'Spectral Twin',
    'A phantom mirrors your primary hits at 40% power, even on a lone boss.',
    'eye',
    1,
  ],
  nova: ['Solar Flare', 'Every 4 seconds, burn all enemies within 18 meters for 155 damage.', 'sun', 1],
}
export const loot = (id, h) => (id === 'power' ? heroes[h].power : items[id])
export const districts = ['Cinder Heights', 'The Narrows', 'Midnight Exchange']
export const bosses = ['The Tollkeeper', 'The Warden', 'The Last Conductor']
export function layout(d) {
  const blocks = [],
    pads = []
  for (let x of [-1, 1])
    for (let z of [-1, 1]) {
      blocks.push([x * (14 + d * 2), z * (13 - d * 2), 8, 7, 3 + d], [x * (29 - d * 2), z * 23, 7, 9, 7 + d])
      pads.push([x * 9, z * 7])
    }
  blocks.push([-26, 0, 7, 9, 5], [26, 0, 7, 9, 5], [0, -26, 11, 6, 4], [0, 26, 11, 6, 4])
  return { blocks, pads }
}
// Each pairing grants a single behavior, independent of stack count.
export const fusions = [
  ['wire', 'storm', 'Chain Reaction', 'A charged shot also shocks up to four nearby enemies for 80 damage.'],
  ['star', 'comet', 'Extinction', 'Landing summons a second, wider shockwave for 110 damage.'],
  ['boots', 'rush', 'Sonic Boom', 'Dashing at speed blasts nearby foes for 115 damage.'],
  ['spring', 'ghost', 'Firing Squad', 'Your phantom fires a second echo at 18% power.'],
  ['glass', 'nova', 'Binary Sun', 'Solar Flare pulls enemies in, then erupts again for 85 damage.'],
  ['heart', 'fang', 'Blood Pact', 'At full health, drain attacks release a 75 damage pulse every 2 seconds.'],
  ['haste', 'bomb', 'Time Bomb', 'Your dash mine detonates again for 85 damage.'],
]
