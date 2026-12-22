window.RaySchedule = (() => {
  const parseIni = text => {
    const out = {}
    let section
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim()
      const head = line.match(/^\[(.+)\]$/)
      if (head) out[(section = head[1])] = {}
      else if (section && line.includes('=')) {
        const i = line.indexOf('=')
        out[section][line.slice(0, i)] = line.slice(i + 1)
      }
    }
    return out
  }

  const toMin = hhmm => Math.floor(hhmm / 100) * 60 + (hhmm % 100)
  const span = text => text.split(' ').map(p => p.split('-').map(Number).map(toMin))
  const SCHEDULE = {
    mon: [...span('745-825 835-915'), ...span('925-1005 1015-1055 1110-1150'), ...span('1330-1410 1420-1505 1515-1555 1605-1645')],
    oth: [...span('730-810 820-900'), ...span('925-1005 1015-1055 1110-1150'), ...span('1330-1410 1420-1505 1515-1555 1605-1645')],
  }
  const BREAKS = ['第一二节课课间', '第二三节课课间 - 眼保健操 - ', '第三四节课课间', '第四五节课课间']
  const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']

  const pad = n => String(n).padStart(2, '0')
  const mmss = sec => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`

  const beijing = ms => {
    const d = new Date(ms + 8 * 3600e3)
    return {
      weekday: d.getUTCDay(),
      sec: d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds(),
      clock: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,
    }
  }

  const create = (lessons, tables) => {
    const subjectOf = (weekday, n) => lessons[tables[weekday]?.[n]]?.name
    const periodsOf = weekday => SCHEDULE[weekday === 1 ? 'mon' : 'oth'].map(([s, e]) => [s * 60, e * 60])

    const statusAt = ms => {
      const { weekday, sec, clock } = beijing(ms)
      const result = (text, progress, extra = {}) => ({ clock, text, progress, ...extra })
      if (weekday === 0 || weekday === 6) return result('周末愉快，今天没有课。')
      const periods = periodsOf(weekday)
      const bells = periods.flat()
      const next = bells.find(b => b > sec)
      const last = [...bells].reverse().find(b => b <= sec)
      if (last !== undefined && sec - last < 10) return result('正在振铃.. ', 100, { ringing: periods.some(([s]) => s === last) ? 'start' : 'end' })
      if (next !== undefined && next - sec <= 60) return result(`${next - sec} 秒后 振铃`, 100)

      const idx = periods.findIndex(([s, e]) => sec >= s && sec < e)
      if (idx !== -1) {
        const [s, e] = periods[idx]
        const n = idx + 1
        const subject = subjectOf(weekday, n)
        const head = subject ? `第${CN[n]}节 ${subject}课` : `第${CN[n]}节课`
        const text = sec - s < 60 && subject ? `${head}，欢迎。` : `${head} · 已上课 ${mmss(sec - s)} · 离下课还有 ${mmss(e - sec)}`
        return result(text, ((sec - s) / (e - s)) * 100, { inClass: true, lesson: n, subject })
      }

      if (sec < periods[0][0]) {
        const label = weekday === 1 ? '晨会结束之前' : '早读结束之前'
        return result(`${label} · 离上课还有 ${mmss(periods[0][0] - sec)}`)
      }
      if (sec >= periods.at(-1)[1]) return result('放学啦，明天见。')

      const after = periods.findIndex(([, e], i) => sec >= e && sec < periods[i + 1][0])
      const [, from] = periods[after]
      const [to] = periods[after + 1]
      const n = after + 1
      const label = BREAKS[n - 1] ?? (n === 5 ? '午间休息' : `第${CN[n]}${CN[n + 1]}节课课间`)
      const upcoming = subjectOf(weekday, n + 1)
      return result(`${label} · 离上课还有 ${mmss(to - sec)}${upcoming ? ` · 下节 ${upcoming}` : ''}`, ((sec - from) / (to - from)) * 100)
    }

    const nextBellAt = ms => {
      const { weekday, sec } = beijing(ms)
      const next = periodsOf(weekday).flat().find(b => b > sec)
      return next === undefined ? undefined : ms + (next - sec) * 1000
    }

    return { statusAt, subjectOf, nextBellAt, lessons, tables }
  }

  const load = async (base = '/__host/') => {
    const get = name => fetch(base + name).then(r => r.text()).then(parseIni)
    const [lessons, tables] = await Promise.all([get('lessons.ini'), get('tables.ini')])
    return create(lessons, tables)
  }

  return { load, beijing }
})()
