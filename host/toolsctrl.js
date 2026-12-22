(async () => {
  if (new URLSearchParams(location.search).get('video') === '1') return
  const { statusAt } = await window.RaySchedule.load()
  const ready = () => ['setTime', 'setStatus', 'setPG'].every(fn => typeof window[fn] === 'function')
  const tick = () => {
    if (!ready()) return
    const { clock, text, progress } = statusAt(Date.now())
    window.setTime(clock)
    window.setStatus(text)
    window.setPG(progress)
  }
  tick()
  setInterval(tick, 1000)
})()
