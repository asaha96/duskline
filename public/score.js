// Look ahead on the audio clock. The same four-note call returns in the
// station, the chase and the major-key reprise at sunrise.
export function conductor(ctx, getMode) {
  const bus = ctx.createGain(),
    filter = ctx.createBiquadFilter(),
    echo = ctx.createDelay(),
    feedback = ctx.createGain()
  bus.gain.value = 0.28
  filter.type = 'lowpass'
  filter.frequency.value = 4200
  filter.connect(bus)
  bus.connect(ctx.destination)
  echo.delayTime.value = 0.306
  feedback.gain.value = 0.18
  filter.connect(echo)
  echo.connect(feedback)
  feedback.connect(echo)
  feedback.connect(bus)
  const sample = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.22), ctx.sampleRate)
  const channel = sample.getChannelData(0)
  for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
  function note(t, midi, len, amp, type = 'triangle', attack = 0.013, end = 0) {
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(amp, t + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, t + len)
    env.connect(filter)
    if (type === 'noise') {
      const src = ctx.createBufferSource(),
        hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = midi
      src.buffer = sample
      src.connect(hp)
      hp.connect(env)
      src.start(t)
      src.stop(t + len)
      return
    }
    const src = ctx.createOscillator()
    src.type = type
    src.frequency.setValueAtTime(440 * 2 ** ((midi - 69) / 12), t)
    if (end) src.frequency.exponentialRampToValueAtTime(end, t + len * 0.69)
    src.connect(env)
    src.start(t)
    src.stop(t + len + 0.012)
  }
  let next = 0,
    step = 0,
    last
  function schedule() {
    const mode = getMode(),
      now = ctx.currentTime
    if (last !== mode) {
      last = mode
      step = 0
      next = now + 0.045
      bus.gain.setTargetAtTime(mode === 'mute' ? 0 : 0.3, now, 0.037)
      filter.frequency.setTargetAtTime(mode === 'bridge' ? 1000 : 4800, now, 0.19)
    }
    if (mode === 'mute' || ctx.state !== 'running') return
    if (next < now) next = now + 0.02
    const chase = mode === 'chase' || mode === 'boss',
      boss = mode === 'boss',
      dawn = mode === 'credits'
    const d = 15 / (boss ? 154 : chase ? 134 : dawn ? 94 : 83)
    while (next < now + 0.12) {
      const j = step % 16,
        bar = Math.floor(step / 16) % 8,
        second = Math.floor(step / 128) % 2
      const root = (dawn ? [50, 45, 47, 43, 50, 52, 43, 45] : [38, 34, 41, 36, 38, 34, 36, 33])[bar]
      const third = (dawn ? [4, 4, 3, 4, 4, 3, 4, 4] : [3, 4, 4, 4, 3, 4, 4, 4])[bar]
      if (j === 0) {
        for (const n of [0, 7, 12 + third, 19]) note(next, root + n, 21 * d, 0.105, 'triangle', 0.25)
        note(next, root - 12, 14 * d, 0.2, 'sine', 0.08)
      }
      if (j % 4 === 0 || (chase && j % 2 === 0)) {
        const motif = second
          ? [24 + third, 24, 19, 14, 24, 19, 12 + third, 19]
          : [12, 19, 24, 19, 12 + third, 19, 24, 26]
        const key = root + motif[(j / 2 + (bar % 2) * 4) % 8]
        note(next, key + (dawn ? 0 : 12), chase ? 0.38 : 1.45, chase ? 0.086 : 0.14, 'sine')
        note(next, key + 12.06, 0.44, 0.024)
      }
      // An answering phrase emerges over the bass after four measures.
      if ((dawn || boss || bar >= 4 || second) && [0, 6, 10].includes(j) && mode !== 'lost') {
        const line = [24 + third, 26, 24, 19, 24, 24 + third]
        const n = root + line[(bar % 2) * 3 + (j === 0 ? 0 : j === 6 ? 1 : 2)]
        note(next, n, d * (j === 6 ? 4 : 7), 0.108, 'triangle', 0.062)
        note(next, n + 0.086, d * 7, 0.046, 'sine', 0.12)
      }
      if (chase) {
        if (j === 0 && bar % 4 === 0) note(next, 2000, 0.21, 0.16, 'noise', 0.009)
        if (bar % 4 === 3 && j > 11) note(next, 52 - (j - 11) * 2, 0.17, 0.23, 'triangle', 0.005, 56)
        if (j % 2 === 0 || boss) note(next, root + (j % 4 === 3 ? 12 : 0), d * 1.92, 0.148, 'sawtooth', 0.008)
        if (j % 4 === 0 || j === 11 || (boss && j === 14)) note(next, 48, 0.29, 0.64, 'sine', 0.004, 41)
        if (j % 8 === 4) {
          note(next, 350, 0.19, 0.17, 'noise', 0.004)
          note(next, 54, 0.115, 0.17, 'sine', 0.005, 97)
        }
        if (j % 2 || boss) note(next, 3300, 0.067, 0.064, 'noise', 0.003)
      }
      if (mode === 'lost' && step < 12 && j % 4 === 0) note(next, 62 - j, 1.7, 0.23)
      next += d
      step++
    }
  }
  const timer = setInterval(schedule, 35)
  schedule()
  return () => {
    clearInterval(timer)
    bus.disconnect()
  }
}
