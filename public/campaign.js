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
export const isPower = (level) => level % 5 === 2
export const drops = {
  heal: ['Field kit', 0x64ffaf],
  fury: ['Double attack', 0xffbb46],
  focus: ['Double skill damage', 0xcc91ff],
}
// Each dispatch leads into the following playable objective.
export const levels = [
  ['Last Light', 'clear', '', 'The sun stopped over Cinder Heights. Clear the station and find out why.'],
  ['Dead Air', 'relay', '', 'Three silent towers stand between us and the last train. Light them up.'],
  ['Ashfall', 'survive', 'acid', 'We have a signal. Hold the line while the crew decodes it.'],
  ['The Stolen Key', 'hunt', '', 'The signal names three couriers. Bring down the marked ones.'],
  ['Fare Due', 'boss', '', 'The Tollkeeper has sealed the track. Break his gate.'],
  ['High Water', 'clear', 'flood', 'The train reaches Glasswater as the sea spills over the docks.'],
  ['Beacon Run', 'relay', 'flood', 'Follow the harbor lights. Route power to the floodgates.'],
  ['Undertow', 'hunt', '', 'The pumps are moving again. Take out the saboteurs.'],
  ['Green Tide', 'survive', 'acid', 'The water has turned to vapor. Keep moving until the air clears.'],
  ['Lock and Key', 'boss', 'flood', 'The Warden holds the last lock. Open a path into the Narrows.'],
  ['Lost Frequency', 'relay', 'drift', 'Gravity is failing. Use the lift to reconnect the district.'],
  ['The Empty Line', 'clear', '', 'The passengers are gone. Their shadows are still here.'],
  ['Copper Sky', 'survive', 'storm', 'Lightning carries a message. Stay alive long enough to hear it.'],
  ['Wanted Signals', 'hunt', 'drift', 'Three echoes carry pieces of a name. Silence them.'],
  ['Second Fare', 'boss', 'storm', 'The Tollkeeper returns, rebuilt from stolen daylight.'],
  ['The Furnace', 'hunt', 'acid', 'The Conductor is feeding the sun into the furnace. Cut his supply.'],
  ['Red Switches', 'relay', '', 'Reverse the three power feeds before the furnace blows.'],
  ['Afterburn', 'clear', 'storm', 'The grid is coming apart. Clear the evacuation route.'],
  ['Boiling Point', 'survive', 'flood', 'The cooling tanks have burst. Hold out above the surge.'],
  ['Iron Heart', 'boss', 'acid', 'The Warden is guarding the engine. Tear down its last defense.'],
  ['Midnight Arrival', 'clear', 'drift', 'The train rolls into Midnight Exchange. No one is waiting.'],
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
  flood: 'Flood · Reach high ground',
}
export const missionText = {
  clear: 'Clear the district',
  relay: 'Touch all three signal beams',
  hunt: 'Defeat the three marked elites',
  survive: 'Survive the lockdown',
  boss: 'Defeat the guardian and its crew',
  zombie: 'Zombie round · Clear all hostiles',
}
export function layout(d) {
  const blocks = [],
    pads = []
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const ward = [
        [
          [18, 16, 9, 8, 4],
          [40, 34, 10, 12, 7],
        ],
        [
          [26, 13, 19, 7, 3],
          [13, 35, 7, 16, 5],
          [39, 35, 10, 14, 4],
        ],
        [
          [18, 29, 8, 24, 6],
          [37, 14, 8, 19, 8],
        ],
        [
          [17, 16, 10, 9, 5],
          [34, 32, 16, 13, 7],
          [47, 7, 8, 9, 3],
        ],
        [
          [19, 17, 7, 11, 6],
          [33, 36, 14, 9, 8],
          [45, 13, 6, 13, 4],
        ],
      ][d]
      for (const [x, z, w, l, h] of ward) blocks.push([s * x, k * z, w, l, h])
      pads.push([s * 9, k * 7], [s * 29, k * 24], [s * 48, k * 46])
    }
  for (const s of [-1, 1]) {
    blocks.push([s * (d === 2 ? 27 : 36), 0, 9, 8, 5], [0, s * 36, 12, 7, 4])
    pads.push([0, s * 25], [s * 20, 0])
  }
  return { blocks, pads }
}
