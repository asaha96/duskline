export const districts = [
  'Cinder Heights',
  'Glasswater Port',
  'The Narrows',
  'Ember Caldera',
  'Midnight Exchange',
]
export const guardians = [
  'The Tollkeeper',
  'The Warden',
  'The Tollkeeper',
  'The Warden',
  'The Last Conductor',
]
export const bossRig = [0, 1, 0, 1, 2]
export const chapter = (level) => Math.floor((level - 1) / 5)
// Story order and difficulty are independent of the district the train visits.
export const route = [0, 1, 2, 3, 0, 1, 2, 1, 3, 1, 2, 0, 4, 3, 2, 3, 2, 0, 1, 3, 4, 0, 2, 3, 4]
export const hasReward = (level) => level < 25 && level % 3 === 1
export const isPower = (level) => [4, 13, 22].includes(level)
export const phases = [
  ['Toll road', 'Crossfire', 'Gate collapse'],
  ['Undertow', 'Riptide', 'Maelstrom'],
  ['Sun tax', 'Rail sweep', 'Eclipse'],
  ['Bellows', 'Kiln walls', 'Meltdown'],
  ['Departure', 'Split tracks', 'Last light'],
]
export const drops = {
  heal: ['Field kit', 0x64ffaf],
  fury: ['Double attack', 0xffbb46],
  focus: ['Double skill damage', 0xcc91ff],
}
// Each dispatch leads into the following playable objective.
export const levels = [
  ['Last Light', 'clear', '', 'The sun stopped over Cinder Heights. Clear the station and find out why.'],
  ['Dead Air', 'relay', 'flood', 'The docks are sinking. Swim to the three gold signals to call the train.'],
  ['Ashfall', 'escort', 'acid', 'Stay beside the tram. It carries our decoder through the acid rain.'],
  ['The Stolen Key', 'hunt', '', 'The signal names three couriers. Bring down the marked ones.'],
  ['Fare Due', 'boss', '', 'The Tollkeeper has sealed the track. Break his gate.'],
  ['High Water', 'salvage', 'flood', 'The lock key went overboard. Dive under the gold beam to retrieve it.'],
  ['Beacon Run', 'capture', '', 'Hold both substations in the Narrows until the harbor pumps restart.'],
  ['Undertow', 'hunt', 'flood', 'The pumps are moving again. Take out the saboteurs.'],
  ['Green Tide', 'survive', 'acid', 'The water has turned to vapor. Keep moving until the air clears.'],
  ['Lock and Key', 'boss', 'flood', 'The Warden holds the last lock. Open a path into the Narrows.'],
  ['Lost Frequency', 'relay', 'drift', 'Gravity is failing. Use the lift to reconnect the district.'],
  [
    'The Empty Line',
    'escort',
    '',
    'The last passengers are aboard. Stay close to guide their tram to safety.',
  ],
  ['Copper Sky', 'capture', 'storm', 'The lightning carries a message. Hold both antennas to intercept it.'],
  ['Wanted Signals', 'hunt', 'drift', 'Three echoes carry pieces of a name. Silence them.'],
  ['Second Fare', 'boss', 'storm', 'The Tollkeeper returns, rebuilt from stolen daylight.'],
  ['The Furnace', 'hunt', 'acid', 'The Conductor is feeding the sun into the furnace. Cut his supply.'],
  ['Red Switches', 'capture', '', 'Hold the two power feeds to reverse the furnace.'],
  ['Afterburn', 'clear', 'storm', 'The grid is coming apart. Clear the evacuation route.'],
  [
    'Boiling Point',
    'salvage',
    'flood',
    'Cooling water flooded the line. Dive under the beam for the emergency valve.',
  ],
  ['Iron Heart', 'boss', 'acid', 'The Warden is guarding the engine. Tear down its last defense.'],
  [
    'Midnight Arrival',
    'escort',
    'drift',
    'Take the tram through the orbital station. The Conductor is waiting.',
  ],
  ['Night Shift', 'hunt', 'storm', 'Track the three agents carrying the departure codes.'],
  ['Final Approach', 'relay', 'acid', 'Wake the last three signal towers. Point the train toward dawn.'],
  [
    'One Minute to Dawn',
    'survive',
    'drift',
    'The engine is charging. Keep the shadows away from the platform.',
  ],
  ['Break of Day', 'boss', 'storm', 'The Last Conductor has swallowed the sun. Bring it back.'],
]
export const weatherNames = {
  acid: 'Acid rain · Dodge green pools',
  storm: 'Lightning · Evade the strikes',
  drift: 'Low gravity · Jump higher',
  flood: 'Swim · C dive · Space rise',
}
export const missionText = {
  escort: 'Stay within 8 m of the tram',
  capture: 'Hold the gold circles',
  salvage: 'Dive under the beam · Hold C',
  clear: 'Clear the district',
  relay: 'Touch all three signal beams',
  hunt: 'Defeat the three marked elites',
  survive: 'Survive the lockdown',
  boss: 'Defeat the guardian and its crew',
  zombie: 'Zombie round · Clear all hostiles',
}
// Walkable roofs, jetties, terraces, basalt steps and station platforms.
// The same top surfaces drive collision, rendering and spawn placement.
export function layout(d) {
  const blocks = [],
    pads = []
  for (const s of [-1, 1]) {
    const row = [
      [
        [18, 16, 9, 8, 4],
        [40, 34, 10, 12, 7],
        [18, -16, 9, 8, 4],
        [40, -34, 10, 12, 7],
        [36, 0, 9, 8, 5],
      ],
      [
        [21, -21, 28, 6, 4.8],
        [37, -13, 6, 22, 5.8],
        [24, 21, 34, 7, 4.2],
        [44, 26, 6, 23, 6],
        [12, 38, 9, 16, 5.4],
        [43, -39, 18, 8, 4],
      ],
      [
        [18, 27, 10, 18, 4],
        [28, 27, 10, 18, 7],
        [38, 27, 10, 18, 10],
        [19, -18, 8, 11, 4],
        [28, -18, 10, 11, 7],
        [39, -18, 12, 11, 10],
        [46, 0, 8, 15, 4],
      ],
      [
        [16, -13, 8, 7, 3],
        [24, -13, 8, 7, 6],
        [33, -13, 10, 7, 9],
        [36, 28, 16, 12, 6],
        [17, 32, 10, 16, 3],
        [17, -36, 11, 14, 8],
        [47, 7, 8, 9, 4],
      ],
      [
        [16, -24, 9, 41, 3],
        [16, 26, 9, 37, 3],
        [34, -26, 12, 27, 6],
        [34, 26, 12, 27, 6],
        [49, 0, 7, 20, 9],
      ],
    ][d]
    for (const [x, z, w, l, h] of row) blocks.push([x * s, z, w, l, h])
    for (const k of [-1, 1]) pads.push([s * 9, k * 7], [s * 29, k * 24], [s * 48, k * 46])
    pads.push([s * 20, 0], [s * 6, s * 31])
  }
  return { blocks, pads }
}
