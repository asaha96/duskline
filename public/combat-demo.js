// Feed the same action counters and movement inputs used by a live hero.
// Pausing or replaying the gallery never advances a gameplay simulation.
const trigger = [0.31, 0.095, 0.68, 0.44, 0.155, 0.36]
export function combatDemo(h, t, previous, a) {
  const crosses = (key) => previous < key && t >= key
  const fire = trigger[h]
  for (let x = 0.29; x < 1.42; x += fire) if (crosses(x)) a.casts[0]++
  if (crosses(1.49)) a.casts[4]++
  if (crosses(2.07)) a.casts[1]++
  if (crosses(3.62)) a.casts[2]++
  const launch = h === 2 ? 2.61 : 2.07
  const u = (t - launch) / (h === 4 || h === 1 ? 1.25 : 0.79)
  const air = u > 0 && u < 1
  const speed = 9 + 13 * Math.exp(-(((t - 1.59) / 0.14) ** 2))
  const turn = 0.87 * Math.sin(t * 3.17) * Math.sin(Math.min(Math.PI, t * 0.92))
  a.vx = speed * Math.sin(turn)
  a.vz = -speed * Math.cos(turn)
  a.yaw = 0.15 * Math.sin(t * 3)
  a.vy = air ? 18 * (1 - 2 * u) : 0
  a.ground = !air
  a.rope = air && h === 4
  a.buff.hover = air && h === 1
  a.pitch = 0.17 * Math.sin(t * 4.7)
  return air ? 0.39 * 4 * u * (1 - u) : 0
}
