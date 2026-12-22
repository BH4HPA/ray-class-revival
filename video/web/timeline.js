export const W = 1366
export const H = 768
export const FPS = 30
export const BAR = 2.5
export const DURATION = 297.5
export const FOV = 34
export const SCREEN = { w: 2.1, h: 1.18125, cx: -1.075, cy: 1.62, z: 0.06 }
export const TEACHER = '范老师'
const HEAD_TEACHER = '庄老师'

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ramp = (t, a, b) => clamp((t - a) / (b - a))

const io = x => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)
const out = x => 1 - (1 - x) ** 3
const lerp = (a, b, k) => a + (b - a) * k
const at = (h, m, s = 0) => Date.UTC(2021, 8, 13, h - 8, m, s)
const pad = n => String(n).padStart(2, '0')
const clockOf = ms => {
  const d = new Date(ms + 8 * 3600e3)
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
}
const gbkLength = text => [...text].reduce((n, ch) => n + (ch.charCodeAt(0) > 0xff ? 2 : 1), 0)

const LAPSE = [
  [172.5, 'dark', at(14, 45)],
  [173.75, 'web', at(15, 8)],
  [175, 'dark', at(15, 30)],
  [176.25, 'loader', at(15, 56, 30)],
  [177.5, 'web', at(15, 58)],
  [178.75, 'dark', at(16, 20)],
  [180, 'web', at(16, 50)],
  [181.25, 'dark', at(17, 20)],
  [182.5, 'loader', at(17, 50)],
  [183.75, 'web', at(18, 5)],
]

const STORY = [
  [0, 20, at(6, 58), at(6, 58, 20)],
  [20, 30, at(7, 20), at(7, 20, 10)],
  [30, 47.5, at(7, 38), at(7, 38, 17.5)],
  [47.5, 57.5, at(7, 44, 55), at(7, 45, 5)],
  [57.5, 77.5, at(7, 45, 20), at(7, 45, 40)],
  [77.5, 82.5, at(9, 25, 30), at(9, 25, 35)],
  [82.5, 87.5, at(10, 15, 30), at(10, 15, 35)],
  [87.5, 92.5, at(9, 10), at(9, 10, 5)],
  [92.5, 120, at(9, 14, 50), at(9, 15, 17.5)],
  [120, 145, at(9, 17, 30), at(9, 17, 55)],
  [145, 154.5, at(11, 50), at(11, 50, 9.5)],
  [154.5, 162.5, at(12, 20), at(12, 20, 8)],
  [162.5, 172.5, at(14, 12), at(14, 12, 10)],
  ...LAPSE.map(([from, , start]) => [from, from + 1.25, start, start + 75e3]),
  [185, 205, at(21, 10), at(21, 10, 20)],
  [205, 250, at(21, 20), at(21, 20, 45)],
  [250, 297.5, at(13, 29, 27.5), at(13, 30, 15)],
]

export function storyAt(t) {
  const seg = STORY.find(([a, b]) => t >= a && t < b) ?? STORY.at(-1)
  return lerp(seg[2], seg[3], clamp((t - seg[0]) / (seg[1] - seg[0])))
}

const STEP = 0.0156

function alarmAt(local, outAt, text) {
  if (local < 0) return null
  const slide = 70 * STEP
  const grow = 53 * STEP
  if (local < outAt) {
    const left = -128 + 140 * ramp(local, 0, slide)
    const width = 44 + 106 * ramp(local, slide + 0.5, slide + 0.5 + grow)
    return { left, width, text }
  }
  const back = local - outAt
  if (back > grow + 0.5 + slide) return null
  return { left: 12 - 140 * ramp(back, grow + 0.5, grow + 0.5 + slide), width: 150 - 106 * ramp(back, 0, grow), text }
}

function cardAt(local, outAt, title, content) {
  if (local < 0) return null
  const slide = 70 * STEP
  const grow = 100 * STEP
  const full = Math.round(48 + (gbkLength(content) / 38) * 30 + 20)
  const size = k => ({ width: 44 + 356 * k, height: 44 + (full - 44) * k })
  const fontSize = gbkLength(title) > 28 ? 17 - 2 * (Math.floor(gbkLength(title) / 2) - 14) : 17
  if (local < outAt) return { left: -128 + 140 * ramp(local, 0, slide), ...size(ramp(local, slide + 0.5, slide + 0.5 + grow)), title, content, fontSize }
  const back = local - outAt
  if (back > grow + 0.5 + slide) return null
  return { left: 12 - 140 * ramp(back, grow + 0.5, grow + 0.5 + slide), ...size(1 - ramp(back, 0, grow)), title, content, fontSize }
}

function bannerAt(local, outAt, text) {
  if (local < 0) return null
  const down = 80 * STEP
  const up = 40 * STEP
  if (local < outAt) {
    const k = ramp(local, 0, down)
    return { top: -80 + 160 * k, alpha: (200 / 255) * k, text }
  }
  const k = ramp(local - outAt, 0, up)
  if (k >= 1) return null
  return { top: 80 - 160 * k, alpha: (200 / 255) * (1 - k), text }
}

function curtainAt(tau) {
  if (tau < 0 || tau >= 30) return null
  const left = 30 - tau
  return { height: tau / 30, alpha: tau / 30, number: left < 5 ? (Math.round(left * 10) / 10).toFixed(1).replace(/\.0$/, '') : String(Math.floor(left)) }
}

const serviceDialog = (subject, nick, service) => ({
  band: 'warning',
  main: [`本节应是${subject}课，是否立即执行自动服务？`],
  content: `欢迎您，${nick}！已经为您配置好自动服务内容.`,
  links: [['不执行'], ['保持黑屏'], [service]],
  progress: true,
  footer: '若需更改自动服务内容，请联系我。',
})

export const DIALOGS = {
  math: serviceDialog('数学', TEACHER, '启动远程桌面连接: 10.51.1.100'),
  geo: serviceDialog('地理', '林老师', '启动共享文件夹: 10.51.1.176\\地理'),
  phy: serviceDialog('物理', '刘老师', '打开物理课件文件夹'),
  projector: {
    icon: 'info',
    main: ['多媒体设备是否已经使用完毕？'],
    content: '相关教学软件已关闭，为保护地球,现在可以帮您关闭投影。',
    links: [['是，我使用完毕了。', '现在直接关闭投影。'], ['否，我还准备使用。']],
    progress: true,
  },
  extend: {
    icon: 'warning',
    main: ['为辛苦工作的老师点赞！', '当前教学任务还需持续多长时间？'],
    content: '羽酱将于设定时间之后再次提醒您。',
    links: [['现在结束'], ['大概半分钟'], ['大概两分钟'], ['大概五分钟']],
    progress: true,
  },
  earth: { band: 'success', main: ['地球感谢您'], buttons: ['取消'] },
}

export function dialogLayout(kind) {
  const spec = DIALOGS[kind]
  const width = 430
  const rows = []
  let y = 31
  const push = (type, height, extra = {}) => {
    rows.push({ type, y, height, ...extra })
    y += height
  }
  push('header', spec.band ? 62 : 20 + spec.main.length * 26)
  if (spec.content) push('content', 34)
  spec.links?.forEach((lines, index) => push('link', lines.length > 1 ? 60 : 42, { index, lines }))
  if (spec.progress) push('progress', 34)
  if (!spec.links) push('gap', 8)
  if (spec.buttons) push('buttons', 46)
  if (spec.footer) push('footer', 40)
  if (spec.links && !spec.footer && !spec.buttons) push('gap', 8)
  const height = y
  const x = Math.round((W - width) / 2)
  const top = Math.round((H - 40 - height) / 2)
  return { spec, width, height, x, y: top, rows }
}

const linkPoint = (kind, index) => {
  const layout = dialogLayout(kind)
  const row = layout.rows.find(r => r.type === 'link' && r.index === index)
  return [layout.x + 170, layout.y + row.y + row.height / 2]
}

function dialogAt(kind, local, closeAt, extra = {}) {
  if (local < 0 || local > closeAt + 0.12) return null
  const appear = local < closeAt ? out(ramp(local, 0, 0.18)) : 1 - ramp(local, closeAt, closeAt + 0.12)
  const progress = local < 0.5 ? (local / 0.5) * 100 : 100 - ((local - 0.5) / 12) * 100
  return { kind, appear, progress: clamp(progress, 0, 100), ...extra }
}

const PARK = [W + 8, 1]
const CENTER = [742, 418]
const CURSOR = [
  [0, ...PARK],
  [61.8, ...PARK],
  [64.3, ...CENTER, 'io'],
  [67.1, ...CENTER],
  [68.5, ...linkPoint('math', 2), 'io'],
  [77.5, ...linkPoint('math', 2)],
  [77.5, ...CENTER, 'cut'],
  [78.0, ...CENTER],
  [79.0, ...linkPoint('geo', 2), 'io'],
  [82.5, ...linkPoint('geo', 2)],
  [82.5, ...CENTER, 'cut'],
  [83.0, ...CENTER],
  [84.0, ...linkPoint('phy', 2), 'io'],
  [87.5, ...linkPoint('phy', 2)],
  [87.5, ...PARK, 'cut'],
  [103.7, ...PARK],
  [104.6, W - 24, 12, 'io'],
  [106.0, 900, 540, 'io'],
  [107.1, ...linkPoint('projector', 0), 'io'],
  [107.5, ...linkPoint('projector', 0)],
  [108.2, ...linkPoint('projector', 1), 'io'],
  [110.9, ...linkPoint('projector', 1)],
  [112.6, 452, 148, 'io'],
  [113.6, 452, 148],
  [114.9, ...linkPoint('extend', 2), 'io'],
  [120, ...linkPoint('extend', 2)],
  [120, ...PARK, 'cut'],
  [146.2, ...PARK],
  [146.9, W - 24, 12, 'io'],
  [148.6, 880, 520, 'io'],
  [150.5, ...linkPoint('projector', 0), 'io'],
  [154.5, ...linkPoint('projector', 0)],
  [154.5, ...PARK, 'cut'],
  [251.4, ...PARK],
  [255.9, ...CENTER, 'io'],
  [257.6, ...CENTER],
  [257.6, ...PARK, 'cut'],
  [DURATION, ...PARK],
]
const CLICKS = [65.0, 68.8, 79.2, 84.2, 104.7, 108.5, 113.0, 115.3, 147.0, 151.2, 257.5]

function cursorAt(t) {
  let i = CURSOR.findIndex(k => k[0] > t)
  if (i === -1) i = CURSOR.length
  const a = CURSOR[Math.max(0, i - 1)]
  const b = CURSOR[Math.min(CURSOR.length - 1, i)]
  if (a === b || b[3] === 'cut') return { x: a[1], y: a[2] }
  const k = b[3] === 'io' ? io(ramp(t, a[0], b[0])) : ramp(t, a[0], b[0])
  const bend = Math.sin(k * Math.PI) * 0.06
  return { x: lerp(a[1], b[1], k) + (b[2] - a[2]) * bend, y: lerp(a[2], b[2], k) - (b[1] - a[1]) * bend }
}

const WEATHER = '今天，一天都会是中雨哦！记得带伞哦！全天气温会从24逐渐升到29摄氏度呢！'
const hoverOf = (kind, cursor) => {
  const layout = dialogLayout(kind)
  const row = layout.rows.find(r => r.type === 'link' && cursor.y >= layout.y + r.y && cursor.y < layout.y + r.y + r.height && cursor.x > layout.x && cursor.x < layout.x + layout.width)
  return row?.index
}

export function deskAt(t, { schedule, news }) {
  const story = storyAt(t)
  const status = schedule.statusAt(story)
  const lapse = Math.max(0, Math.min(LAPSE.length, Math.floor((t - LAPSE[0][0]) / 1.25) + 1))
  const s = {
    story,
    power: t >= 20 && !(t >= 235 && t < 250),
    ppt: 0,
    clock: null,
    connect: null,
    explorer: null,
    black: null,
    curtain: null,
    alarm: null,
    card: null,
    banner: null,
    dialog: null,
    countdown: { title: '距离高考还有', number: '267', unit: '天', tone: 'wall' },
    cursor: cursorAt(t),
    pressed: CLICKS.some(c => t >= c && t < c + 0.12),
    smart: { clock: clockOf(story), text: status.text, progress: status.progress ?? 0 },
    shuffle: lapse + (t >= 250 ? 1 : 0),
  }
  const web = (loader = false) => ({ web: true, loader, label: null })
  const dark = (label = null) => ({ web: false, loader: false, label })
  const welcome = nick => `${clockOf(story)}  ${nick}，欢迎。`
  const courseware = () => {
    s.ppt = 1
    s.countdown.tone = 'ppt'
  }

  if (t < 25.5) return s
  if (t < 52.5) {
    s.black = t < 25.9 ? dark() : web(t < 27.5)
    return s
  }
  if (t < 65) {
    s.black = dark(welcome(TEACHER))
    s.alarm = alarmAt(t - 52.5, 5.4, '数学课')
    return s
  }
  if (t < 77.5) {
    s.dialog = dialogAt('math', t - 65.2, 3.65)
    s.banner = bannerAt(t - 65.3, 6.2, `${TEACHER}，欢迎来到四班！ 羽酱已为您执行自动任务。`)
    if (t >= 69.05 && t < 70.4) s.connect = { progress: ramp(t, 69.05, 70.4) }
    if (t >= 70.4) courseware()
    if (s.dialog) s.dialog.hover = hoverOf('math', s.cursor)
    return s
  }
  if (t < 87.5) {
    const geo = t < 82.5
    const kind = geo ? 'geo' : 'phy'
    const local = t - (geo ? 77.5 : 82.5)
    s.dialog = dialogAt(kind, local - 0.3, 1.4)
    if (s.dialog) s.dialog.hover = hoverOf(kind, s.cursor)
    s.banner = bannerAt(local - 0.4, 3.9, `${geo ? '林老师' : '刘老师'}，欢迎来到四班！ 羽酱已为您执行自动任务。`)
    if (local >= 1.9) s.explorer = { title: geo ? '\\\\10.51.1.176\\地理' : '物理课件', kind, appear: out(ramp(local, 1.9, 2.1)) }
    return s
  }
  if (t < 102.5) {
    courseware()
    const left = (at(9, 15) - story) / 1000
    if (t >= 92.5 && left <= 10 && left > 0) s.countdown = { title: '', number: String(Math.ceil(left)), unit: '', tone: 'ppt' }
    return s
  }
  if (t < 120) {
    if (t < 104.7) courseware()
    s.alarm = alarmAt(t - 102.5, 5, '下课铃')
    s.dialog = dialogAt('projector', t - 105.9, 2.65) ?? dialogAt('extend', t - 113.2, 2.15)
    if (s.dialog) s.dialog.hover = hoverOf(s.dialog.kind, s.cursor)
    if (t >= 109.5 && t < 113) s.curtain = curtainAt((t - 109.5) * 3)
    return s
  }
  if (t < 145) {
    s.black = web()
    s.card = cardAt(t - 120.6, 10, '邀您关注天气变化', WEATHER) ?? cardAt(t - 134, 7.6, news.title, news.description)
    return s
  }
  if (t < 162.5) {
    if (t < 147) courseware()
    s.alarm = alarmAt(t - 145, 5, '下课铃')
    if (t < 151.3) {
      s.dialog = dialogAt('projector', t - 148.4, 2.85)
      if (s.dialog) s.dialog.hover = hoverOf('projector', s.cursor)
    } else {
      s.black = dark()
      s.dialog = dialogAt('earth', t - 151.6, 2.3)
    }
    return s
  }
  if (t < 172.5) {
    if (t < 168.5) s.curtain = curtainAt(12 + (t - 162.5) * 3)
    else s.black = t < 169.7 ? dark() : web(t < 171.7)
    return s
  }
  if (t < 185) {
    const mode = LAPSE[lapse - 1][1]
    s.black = mode === 'dark' ? dark() : web(mode === 'loader')
    return s
  }
  if (t < 250) {
    s.alarm = alarmAt(t - 205, 5.2, '晚自习结束')
    if (t >= 223) {
      s.black = dark()
      return s
    }
    s.clock = clockOf(story)
    s.countdown.tone = 'ppt'
    if (t >= 213) s.curtain = curtainAt((t - 213) * 3)
    return s
  }
  if (t < 282.5) {
    s.black = t < 257.5 ? dark() : web(t < 260)
    return s
  }
  s.black = dark(welcome(HEAD_TEACHER))
  s.alarm = alarmAt(t - 282.5, 99, '语文课')
  return s
}

export function fill(u0, v0, size, fov = FOV) {
  const cx = SCREEN.cx - SCREEN.w / 2 + (u0 + size / 2) * SCREEN.w
  const cy = SCREEN.cy + SCREEN.h / 2 - (v0 + size / 2) * SCREEN.h
  const d = (size * SCREEN.h) / 2 / Math.tan((fov * Math.PI) / 360)
  return { p: [cx, cy, SCREEN.z + d], l: [cx, cy, SCREEN.z] }
}

const Z = SCREEN.z
const WIDE = { p: [0, 1.5, 8.9], l: [-0.2, 1.85, Z] }
const SEAT = { p: [0, 1.42, 5.5], l: [-0.75, 1.7, Z] }
const SEAT_IN = { p: [-0.2, 1.45, 4.6], l: [-0.9, 1.68, Z] }
const NEAR = { p: [-0.8, 1.58, 3.2], l: [-1.05, 1.64, Z] }
const FULL = fill(0, 0, 1)
const TOPBAR = fill(0.16, 0, 0.62)

export const CAMERA = [
  { t: 0, ...WIDE, cut: true },
  { t: 12.5, p: [0, 1.5, 8.6], l: WIDE.l },
  { t: 12.5, p: [-2.3, 1.6, 1.9], l: [-3.02, 1.74, 0.02], cut: true },
  { t: 17.5, p: [-2.25, 1.6, 1.78], l: [-3.02, 1.74, 0.02] },
  { t: 17.5, p: [0.9, 1.46, 8.8], l: [-0.2, 1.82, Z], cut: true },
  { t: 20, p: [0.8, 1.46, 8.7], l: [-0.2, 1.82, Z] },
  { t: 20, ...WIDE, cut: true },
  { t: 30, p: [0, 1.5, 8.4], l: WIDE.l },
  { t: 30, ...SEAT, cut: true },
  { t: 37.5, ...SEAT_IN },
  { t: 37.5, ...fill(0.0, 0.2, 0.46), cut: true },
  { t: 40, ...fill(0.0, 0.22, 0.44) },
  { t: 40, ...fill(0.3, 0.1, 0.44), cut: true },
  { t: 42.5, ...fill(0.3, 0.12, 0.42) },
  { t: 42.5, ...fill(0.6, 0.1, 0.4), cut: true },
  { t: 45, ...fill(0.6, 0.12, 0.38) },
  { t: 45, p: [0.5, 1.44, 6.4], l: [-0.6, 1.74, Z], cut: true },
  { t: 47.5, p: [0.45, 1.44, 6.2], l: [-0.6, 1.74, Z] },
  { t: 47.5, ...TOPBAR, cut: true },
  { t: 52.5, ...fill(0.19, 0, 0.56) },
  { t: 52.5, ...FULL, cut: true },
  { t: 57.5, ...FULL },
  { t: 57.5, ...SEAT, cut: true },
  { t: 61.8, p: [-0.05, 1.42, 5.35], l: SEAT.l },
  { t: 64.6, ...NEAR, ease: 'io' },
  { t: 65, ...NEAR },
  { t: 65, ...FULL, cut: true },
  { t: 75, ...FULL },
  { t: 75, ...SEAT_IN, cut: true },
  { t: 77.5, p: [-0.15, 1.44, 4.8], l: SEAT_IN.l },
  { t: 77.5, ...FULL, cut: true },
  { t: 87.5, ...FULL },
  { t: 87.5, p: [2.3, 1.95, 2.3], l: [3.0, 2.0, 0], cut: true },
  { t: 89.2, p: [2.34, 1.96, 2.16], l: [3.0, 2.0, 0] },
  { t: 89.2, p: [-1.5, 3.05, 6.3], l: [-1.2, 0.6, 4.6], cut: true },
  { t: 90.8, p: [-1.2, 3.05, 6.1], l: [-0.9, 0.6, 4.4] },
  { t: 90.8, p: [3.7, 1.5, 7.2], l: [-4.2, 1.2, 3.2], cut: true },
  { t: 92.5, p: [3.7, 1.5, 6.9], l: [-4.2, 1.2, 2.9] },
  { t: 92.5, ...SEAT, cut: true },
  { t: 99.5, ...SEAT_IN },
  { t: 99.5, ...FULL, cut: true },
  { t: 117.5, ...FULL },
  { t: 117.5, ...SEAT, cut: true },
  { t: 120, p: [-0.05, 1.42, 5.35], l: SEAT.l },
  { t: 120, p: [0.6, 1.5, 7.2], l: [-0.4, 1.8, Z], cut: true },
  { t: 127.5, p: [0.45, 1.5, 6.6], l: [-0.4, 1.8, Z] },
  { t: 127.5, ...fill(0.0, 0.0, 0.56), cut: true },
  { t: 133.5, ...fill(0.0, 0.0, 0.52) },
  { t: 133.5, ...WIDE, cut: true },
  { t: 145, p: [0, 1.5, 8.2], l: WIDE.l },
  { t: 145, ...FULL, cut: true },
  { t: 154.5, ...FULL },
  { t: 154.5, p: [1.2, 1.55, 8.6], l: [-0.3, 1.8, Z], cut: true },
  { t: 162.5, p: [0.8, 1.55, 8.3], l: [-0.3, 1.8, Z] },
  { t: 162.5, ...SEAT, cut: true },
  { t: 172.5, ...SEAT_IN },
  { t: 172.5, ...WIDE, cut: true },
  { t: 185, p: [0, 1.46, 7.6], l: [-0.4, 1.85, Z] },
  { t: 185, ...WIDE, cut: true },
  { t: 191, p: [0, 1.5, 8.5], l: WIDE.l },
  { t: 191, p: [1.3, 2.9, 7.4], l: [1.0, 0.6, 5.9], cut: true },
  { t: 195, p: [0.7, 2.9, 7.2], l: [0.4, 0.6, 5.7] },
  { t: 195, p: [-2.0, 1.55, 5.9], l: [-4.2, 1.72, 4.7], cut: true },
  { t: 199, p: [-2.0, 1.55, 5.4], l: [-4.2, 1.72, 4.2] },
  { t: 199, ...SEAT, cut: true },
  { t: 211, ...SEAT_IN },
  { t: 211, ...WIDE, cut: true },
  { t: 216, p: [0, 1.5, 8.6], l: WIDE.l },
  { t: 216, ...SEAT, cut: true },
  { t: 223.5, ...SEAT_IN },
  { t: 223.5, ...WIDE, cut: true },
  { t: 250, p: [0, 1.5, 8.7], l: WIDE.l },
  { t: 250, ...FULL, cut: true },
  { t: 260, ...FULL },
  { t: 265, ...WIDE, ease: 'io' },
  { t: 272.5, p: [0, 1.5, 8.7], l: WIDE.l },
  { t: 277.5, ...TOPBAR, ease: 'io' },
  { t: 281, ...TOPBAR },
  { t: 282.3, ...FULL, ease: 'io' },
  { t: DURATION, ...FULL },
]

export function cameraAt(t) {
  let i = CAMERA.findIndex(k => k.t > t)
  if (i === -1) i = CAMERA.length
  const a = CAMERA[Math.max(0, i - 1)]
  const b = CAMERA[Math.min(CAMERA.length - 1, i)]
  if (a === b || b.cut) return { p: a.p, l: a.l }
  const raw = ramp(t, a.t, b.t)
  const k = b.ease === 'io' ? io(raw) : raw
  return { p: a.p.map((v, n) => lerp(v, b.p[n], k)), l: a.l.map((v, n) => lerp(v, b.l[n], k)) }
}

const hourOf = ms => ((ms / 3600e3 + 8) % 24 + 24) % 24
const DIPS = [77.5, 82.5, 87.5]
const BOARD = [[0, 0], [58.5, 0], [61.5, 1], [120.5, 1], [123.5, 0], [145, 0], [145, 1], [172.5, 1], [172.5, 0], [185, 0], [185, 1], [235, 1], [235, 0]]

export function roomAt(t) {
  const story = storyAt(t)
  const r = {
    story,
    hour: hourOf(story),
    lamps: [0, 0, 0],
    students: 0,
    projector: 0,
    void: 0,
    board: 0,
    flat: 0,
    sway: 1,
    sign: io(ramp(t, 13.2, 15.4)),
  }
  const next = BOARD.findIndex(k => k[0] > t)
  const a = BOARD[Math.max(0, (next === -1 ? BOARD.length : next) - 1)]
  const b = BOARD[next === -1 ? BOARD.length - 1 : next]
  r.board = a === b || a[0] === b[0] ? a[1] : lerp(a[1], b[1], io(ramp(t, a[0], b[0])))

  if (t < 5) r.void = 1
  else if (t < 8.5) r.void = 1 - io(ramp(t, 5, 8.5))
  for (const dip of DIPS) r.void = Math.max(r.void, ramp(t, dip - 0.3, dip) * (1 - ramp(t, dip, dip + 0.45)))
  if (t >= 231.5 && t < 250) r.void = io(ramp(t, 231.5, 234))
  if (t >= 294.5) r.void = io(ramp(t, 294.5, 296.5))

  if (t >= 20.4 && t < 235) {
    const flicker = t < 21 ? [0, 1, 0, 0, 1, 1, 0, 1][Math.floor((t - 20.4) / 0.075)] ?? 1 : 1
    r.lamps = [0, flicker, flicker]
  }
  if (t >= 154.5 && t < 162.5) r.lamps = [0, 0, 0]
  if (t >= 185 && t < 235) r.lamps = [t < 229 ? 1 : 0, t < 227.5 ? 1 : 0, t < 226 ? 1 : 0]

  if (t >= 30 && t < 211) r.students = ramp(t, 30, 31.7)
  if (t >= 154.5 && t < 162.5) r.students = 0
  r.projector = t < 21.3 ? 0 : t < 235 ? ramp(t, 21.3, 22.8) : t < 250 ? 0 : 1
  if (t >= 250 && t < 261.2) r.flat = 1 - io(ramp(t, 260, 261.2))
  return r
}

export const CAPTIONS = [
  [1.0, 4.6, '投影仪投出纯黑的时候，和没开一样。'],
  [15.6, 19.7, '2021 年 9 月 13 日，周一。温州，中雨。'],
  [31.5, 36.9, '高三开学前后那两周，我们给讲台上的电脑写了点东西。'],
  [38.0, 44.6, '课间抬头，能看两条新闻，背一个单词。'],
  [53.8, 57.2, '上课了，它就把自己关掉。'],
  [58.0, 61.9, '老师要用电脑，先把左边的黑板推开，'],
  [62.2, 64.9, '再在黑屏上点一下。'],
  [78.4, 82.1, '每节课是哪位老师的，它都记着。'],
  [93.0, 98.8, '离下课还有十秒。'],
  [113.9, 117.3, '拖堂也替老师想好了。'],
  [123.6, 127.3, '眼保健操的时候没人看屏幕，所以让羽酱念。'],
  [145.6, 148.2, '上午最后一节下课。'],
  [155.6, 160.8, '中午，投影仪跟着休眠。'],
  [163.2, 168.2, '没人管它的时候，它自己把幕拉上。'],
  [173.6, 179.8, '一天下来，就是亮了又黑，黑了又亮。'],
  [187.0, 192.6, '晚自习很安静，抬头就能看到几点了。'],
  [236.0, 240.0, '267 天后，倒计时归零。'],
  [240.6, 244.6, '后端的源码，到现在没找到。'],
  [245.2, 249.6, '前端还在。21 个提交，从 8 月 29 日到 9 月 12 日。'],
  [251.0, 256.6, '2026 年 12 月，旧电脑的备份里。'],
  [266.5, 272.2, '它还以为今天是 2021 年 9 月 13 日。'],
  [286.5, 291.0, '上课了。'],
]
export const CREDIT = [291.8, DURATION, '高三（4）班 · 2021 — 2022']

export function captionAt(t) {
  const hit = CAPTIONS.find(([a, b]) => t >= a && t < b)
  const caption = hit ? { text: hit[2], opacity: Math.min(ramp(t, hit[0], hit[0] + 0.45), 1 - ramp(t, hit[1] - 0.45, hit[1])) } : null
  const credit = t >= CREDIT[0] ? { text: CREDIT[2], opacity: ramp(t, CREDIT[0], CREDIT[0] + 0.8) * (1 - ramp(t, DURATION - 0.5, DURATION)) } : null
  return { caption, credit }
}

export const TTS = {
  ready: '哈喽，羽酱已经准备就绪啦！',
  welcome: `欢迎您，${TEACHER}！`,
  ok: '羽酱明白！',
  weather: `羽酱邀你关注天气变化：${WEATHER}`,
}
export const newsLine = title => `羽酱邀请你关注最新消息：${title}，详情请看左上角。`

export const CUES = [
  { file: 'switch', t: 20.4, gain: 0.6 },
  { file: 'tts-ready', t: 23.2, gain: 1 },
  { file: 'bell-up', t: 52.5, gain: 0.9, cut: 7.2, fade: 2.6 },
  { file: 'chime', t: 65.35, gain: 0.5 },
  { file: 'tts-welcome', t: 65.75, gain: 1 },
  { file: 'bell-down', t: 102.5, gain: 0.9, cut: 7.0, fade: 2.6 },
  { file: 'tts-ok', t: 115.6, gain: 1 },
  { file: 'chime', t: 120.45, gain: 0.5 },
  { file: 'tts-weather', t: 120.95, gain: 1 },
  { file: 'chime', t: 133.85, gain: 0.5 },
  { file: 'tts-news', t: 134.3, gain: 1 },
  { file: 'bell-down', t: 145.0, gain: 0.8, cut: 6.0, fade: 2.6 },
  { file: 'bell-night', t: 205.0, gain: 0.9, cut: 29.5, fade: 8 },
  { file: 'switch', t: 226, gain: 0.6 },
  { file: 'switch', t: 227.5, gain: 0.6 },
  { file: 'switch', t: 229, gain: 0.6 },
  { file: 'tts-ready', t: 258.0, gain: 1 },
  { file: 'bell-up', t: 282.5, gain: 0.95, cut: 13.5, fade: 5.5 },
  ...CLICKS.map(t => ({ file: 'click', t, gain: 0.8 })),
  { file: 'paper', t: 13.3, gain: 0.5 },
  { file: 'paper', t: 14.6, gain: 0.5 },
  { file: 'slide', t: 58.5, gain: 0.55 },
  { file: 'slide', t: 120.5, gain: 0.45 },
  ...Array.from({ length: 10 }, (_, i) => ({ file: 'tick', t: 92.5 + i, gain: 0.35 + i * 0.045 })),
  ...LAPSE.flatMap(([t]) => [{ file: 'tick', t, gain: 0.8 }, { file: 'tick', t: t + 0.625, gain: 0.3 }]),
  ...Array.from({ length: 18 }, (_, i) => ({ file: 'tick', t: 186 + i, gain: 0.16 })),
]

export const BGM = []
export const MUSIC = [[257.5, 285.5, 0]]
export const DUCK = [[23.2, 26.2], [65.7, 67.6], [115.6, 116.9], [120.9, 131.4], [134.3, 141], [258, 261]]
export const RAIN = [[5, 233], [259, 296]]
