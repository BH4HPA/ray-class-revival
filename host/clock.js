(() => {
  const query = new URLSearchParams(location.search)
  const at = query.get('at') ?? '2021-09-13T07:44:30'
  const speed = Number(query.get('speed') ?? 1)
  document.cookie = `rayapi-date=${at === 'now' ? '' : at.slice(0, 10)}; path=/; SameSite=Lax`

  const RealDate = Date
  const install = now => {
    class VirtualDate extends RealDate {
      constructor(...args) {
        if (args.length === 0) super(now())
        else super(...args)
      }
      static now() {
        return now()
      }
    }
    window.Date = VirtualDate
  }

  if (query.get('video') === '1') {
    let current = new RealDate(`${at}+08:00`).getTime()
    let elapsed = 0
    let nextId = 1
    const timers = new Map()
    install(() => current)
    const add = (fn, delay, repeat, args) => {
      const id = nextId++
      const wait = Math.max(Number(delay) || 0, repeat ? 1 : 0)
      timers.set(id, { fn, delay: wait, due: elapsed + wait, repeat, args })
      return id
    }
    window.setInterval = (fn, delay, ...args) => add(fn, delay, true, args)
    window.setTimeout = (fn, delay, ...args) => add(fn, delay, false, args)
    window.clearInterval = window.clearTimeout = id => timers.delete(id)
    const seen = new WeakSet()
    const freeze = () => {
      for (const a of document.getAnimations()) {
        if (seen.has(a)) continue
        seen.add(a)
        a.pause()
        a.currentTime = 0
      }
    }
    const stepAnimations = ms => {
      freeze()
      for (const a of document.getAnimations()) {
        const end = a.effect?.getComputedTiming().endTime
        const next = Number(a.currentTime ?? 0) + ms
        if (Number.isFinite(end) && next >= end) a.finish()
        else a.currentTime = next
      }
    }
    window.__video = {
      setNow(ms) {
        current = ms
      },
      freeze,
      advance(ms) {
        const target = elapsed + ms
        for (let guard = 0; guard < 10000; guard++) {
          let soonest
          for (const [id, t] of timers) if (t.due <= target && (!soonest || t.due < soonest[1].due)) soonest = [id, t]
          if (!soonest) break
          const [id, timer] = soonest
          elapsed = Math.max(elapsed, timer.due)
          if (timer.repeat) timer.due += timer.delay
          else timers.delete(id)
          try {
            timer.fn(...timer.args)
          } catch (err) {
            console.error(err)
          }
        }
        elapsed = target
        stepAnimations(ms)
      },
    }
    const style = document.createElement('style')
    style.textContent = '#eruda{display:none!important}'
    document.documentElement.appendChild(style)
    return
  }

  if (at === 'now' && speed === 1) return
  const realStart = RealDate.now()
  const virtualStart = at === 'now' ? realStart : new RealDate(`${at}+08:00`).getTime()
  install(() => virtualStart + (RealDate.now() - realStart) * speed)
})()
