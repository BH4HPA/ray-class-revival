import { deskAt, dialogLayout, W, H } from '../timeline.js'

const root = document.getElementById('desk')
const $ = sel => root.querySelector(sel)
const el = {
  wall: $('.wall'),
  icons: $('.icons'),
  explorer: $('.explorer'),
  rdp: $('.rdp'),
  clock: $('.clockpage'),
  connect: $('.connect'),
  taskbar: $('.taskbar'),
  cd: $('.cd'),
  banner: $('.banner'),
  black: $('.black'),
  web: $('.web'),
  label: $('.label'),
  dialog: $('.dialog'),
  curtain: $('.curtain'),
  alarm: $('.alarm'),
  card: $('.card'),
  cursor: $('.cursor'),
  off: $('.off'),
}

const ICONS = [['此电脑', '#58a6ee'], ['回收站', '#cfd8e3'], ['PowerPoint', '#d24726'], ['课件', '#f6b93b'], ['Ray Tools', '#e67e22']]
el.icons.innerHTML = ICONS.map(([name, color]) => `<div class="i"><div class="g" style="background:${color}"></div>${name}</div>`).join('')

el.taskbar.innerHTML = `
  <div class="start"><i></i></div>
  <div class="search">在这里输入你要搜索的内容</div>
  <div class="apps"><span><b style="background:#f6b93b"></b></span><span><b style="background:#2b7bd6"></b></span><span><b style="background:#1fa463"></b></span><span class="ppt"><b style="background:#d24726"></b></span><span class="mstsc"><b style="background:#2f6fd0"></b></span></div>
  <div class="tray"><span>⌃</span><div class="r">R</div><span>中</span><div class="time"></div><div class="note"></div></div>`

el.rdp.innerHTML = `
  <div class="slide">
    <div class="band">函数的单调性与最值<span class="sub">高三数学 · 一轮复习</span></div>
    <div class="p">一般地，设函数 f(x) 的定义域为 I，区间 D ⊆ I：<br />如果 ∀x₁, x₂ ∈ D，当 x₁ &lt; x₂ 时，都有 f(x₁) &lt; f(x₂)，<br />那么就称函数 f(x) 在区间 D 上<em>单调递增</em>。</div>
    <svg width="420" height="360" viewBox="0 0 420 360"><path d="M30 320H400M60 340V20" stroke="#333" stroke-width="2" fill="none" /><path d="M70 60C140 330 220 330 390 40" stroke="#1f6fb5" stroke-width="4" fill="none" /><text x="388" y="342" font-size="18">x</text><text x="42" y="28" font-size="18">y</text></svg>
  </div>
  <div class="bar">10.51.1.100</div>`

const titleBar = title => `<div class="tb">${title}<div class="x"><span>—</span><span>☐</span><span>✕</span></div></div>`
el.connect.classList.add('win')
el.connect.innerHTML = `${titleBar('远程桌面连接')}<div class="msg">正在连接到：<br />10.51.1.100</div><div class="pb"><i></i></div><div class="btn">取消</div>`
el.explorer.classList.add('win')

const SVG = {
  warning: '<svg width="32" height="36" viewBox="0 0 32 36"><path d="M16 1l14 5v10c0 9-6 15-14 19C8 31 2 25 2 16V6z" fill="#fff8dc" stroke="#9a6b00" stroke-width="1.5"/><path d="M14.6 9h2.8l-.5 12h-1.8z" fill="#7a5200"/><circle cx="16" cy="25.5" r="1.9" fill="#7a5200"/></svg>',
  success: '<svg width="32" height="36" viewBox="0 0 32 36"><path d="M16 1l14 5v10c0 9-6 15-14 19C8 31 2 25 2 16V6z" fill="#eafbee" stroke="#0f6b28" stroke-width="1.5"/><path d="M9 18l5 5 9-11" fill="none" stroke="#0f6b28" stroke-width="3.4"/></svg>',
  info: '<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#1f7fe0"/><rect x="14.4" y="13.5" width="3.2" height="11" fill="#fff"/><circle cx="16" cy="9" r="2.1" fill="#fff"/></svg>',
  triangle: '<svg width="32" height="32" viewBox="0 0 32 32"><path d="M16 2l14.5 26h-29z" fill="#ffcf24" stroke="#8a6a00" stroke-width="1.3"/><rect x="14.5" y="11" width="3" height="9.5" fill="#222"/><circle cx="16" cy="24" r="1.8" fill="#222"/></svg>',
  small: '<svg width="16" height="16" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#1f7fe0"/><rect x="14.4" y="13.5" width="3.2" height="11" fill="#fff"/><circle cx="16" cy="9" r="2.1" fill="#fff"/></svg>',
}

let dialogKind
function buildDialog(kind) {
  const { spec, width, height, x, y, rows } = dialogLayout(kind)
  dialogKind = kind
  el.dialog.className = 'dialog win'
  Object.assign(el.dialog.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` })
  const body = rows.map(r => {
    const box = `style="top:${r.y}px;height:${r.height}px"`
    if (r.type === 'header') {
      const cls = spec.band ?? 'plain'
      const icon = spec.band ? SVG[spec.band] : spec.icon === 'warning' ? SVG.triangle : SVG.info
      return `<div class="row header ${cls}" ${box}>${icon}<div>${spec.main.join('<br />')}</div></div>`
    }
    if (r.type === 'content') return `<div class="row content" ${box}>${spec.content}</div>`
    if (r.type === 'link') return `<div class="row link" data-i="${r.index}" style="top:${r.y + 2}px;height:${r.height - 4}px">${r.lines.map(l => `<span>${l}</span>`).join('')}</div>`
    if (r.type === 'progress') return `<div class="row" ${box}><div class="pb"><i></i></div></div>`
    if (r.type === 'buttons') return `<div class="row buttons" ${box}>${spec.buttons.map(b => `<span>${b}</span>`).join('')}</div>`
    if (r.type === 'footer') return `<div class="row footer" ${box}>${SVG.small}${spec.footer}</div>`
    return ''
  })
  el.dialog.innerHTML = `${titleBar('Ray Tools')}${body.join('')}`
}

const FILES = {
  geo: [['课件', ''], ['练习', ''], ['视频', ''], ['地图册', ''], ['区域地理.pptx', 'doc'], ['洋流.pptx', 'doc']],
  phy: [['必修', ''], ['选修', ''], ['实验', ''], ['习题课', ''], ['动量守恒.pptx', 'doc']],
}
let explorerKey
function buildExplorer({ title, kind }) {
  if (explorerKey === title) return
  explorerKey = title
  el.explorer.innerHTML = `${titleBar(title)}
    <div class="ribbon"><b>文件</b><span>主页</span><span>共享</span><span>查看</span></div>
    <div class="addr"><span>←</span><span>→</span><span>↑</span><div class="path">${title}</div><div class="find">搜索</div></div>
    <div class="body"><div class="nav"><div>快速访问</div><div>此电脑</div><div class="sel">网络</div></div>
    <div class="files">${FILES[kind].map(([name, cls]) => `<div class="f ${cls}"><i></i>${name}</div>`).join('')}</div></div>
    <div class="status">${FILES[kind].length} 个项目</div>`
}

const show = (node, on) => {
  node.style.display = on ? '' : 'none'
}
const TONES = { wall: ['#f4b570', '#0b4a8f'], ppt: ['#000000', '#ffffff'] }

function apply(s) {
  show(el.off, !s.power)
  const d = new Date(s.story + 8 * 3600e3)
  el.taskbar.querySelector('.time').innerHTML = `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}<br />${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()}`
  el.taskbar.querySelector('.ppt').classList.toggle('on', s.ppt > 0)
  el.taskbar.querySelector('.mstsc').classList.toggle('on', s.ppt > 0 || !!s.connect)

  show(el.rdp, s.ppt > 0)
  show(el.clock, !!s.clock)
  if (s.clock) el.clock.querySelector('.time').textContent = s.clock
  show(el.connect, !!s.connect)
  if (s.connect) el.connect.querySelector('.pb i').style.width = `${Math.min(100, s.connect.progress * 130)}%`
  show(el.explorer, !!s.explorer)
  if (s.explorer) {
    buildExplorer(s.explorer)
    el.explorer.style.transform = `scale(${0.92 + 0.08 * s.explorer.appear})`
    el.explorer.style.opacity = String(s.explorer.appear)
  }

  show(el.cd, !s.black)
  const [face, shadow] = TONES[s.countdown.tone]
  el.cd.querySelector('.title').textContent = s.countdown.title
  el.cd.querySelector('.title').style.color = face
  el.cd.querySelector('.unit').textContent = s.countdown.unit
  el.cd.querySelector('.unit').style.color = face
  for (const n of el.cd.querySelectorAll('.num')) n.textContent = s.countdown.number
  el.cd.querySelector('.face').style.color = face
  el.cd.querySelector('.shadow').style.color = shadow

  show(el.banner, !!s.banner)
  if (s.banner) {
    el.banner.textContent = s.banner.text
    el.banner.style.top = `${s.banner.top}px`
    el.banner.style.opacity = String(s.banner.alpha)
  }

  show(el.black, !!s.black)
  el.web.style.visibility = s.black?.web ? 'visible' : 'hidden'
  show(el.label, !!s.black?.label)
  el.label.textContent = s.black?.label ?? ''

  show(el.dialog, !!s.dialog)
  if (s.dialog) {
    if (dialogKind !== s.dialog.kind) buildDialog(s.dialog.kind)
    el.dialog.style.opacity = String(s.dialog.appear)
    el.dialog.style.transform = `scale(${0.94 + 0.06 * s.dialog.appear})`
    const bar = el.dialog.querySelector('.pb i')
    if (bar) bar.style.width = `${s.dialog.progress}%`
    for (const link of el.dialog.querySelectorAll('.link')) {
      const hit = Number(link.dataset.i) === s.dialog.hover
      link.classList.toggle('hover', hit && !s.pressed)
      link.classList.toggle('down', hit && s.pressed)
    }
  }

  show(el.curtain, !!s.curtain)
  if (s.curtain) {
    el.curtain.style.height = `${s.curtain.height * H}px`
    el.curtain.style.opacity = String(s.curtain.alpha)
    el.curtain.querySelector('.n').textContent = s.curtain.number
  }

  show(el.alarm, !!s.alarm)
  if (s.alarm) {
    el.alarm.style.left = `${s.alarm.left}px`
    el.alarm.style.width = `${s.alarm.width}px`
    el.alarm.querySelector('.text').textContent = s.alarm.text
  }

  show(el.card, !!s.card)
  if (s.card) {
    el.card.style.left = `${s.card.left}px`
    el.card.style.width = `${s.card.width}px`
    el.card.style.height = `${s.card.height}px`
    const head = el.card.querySelector('.head')
    head.textContent = s.card.title
    head.style.fontSize = `${s.card.fontSize * 1.333}px`
    el.card.querySelector('.body').textContent = s.card.content
  }

  const visible = s.cursor.x < W && s.cursor.y < H
  show(el.cursor, visible)
  el.cursor.style.transform = `translate(${s.cursor.x - 2}px, ${s.cursor.y - 2}px) scale(${s.pressed ? 0.92 : 1})`
}

let ctx
let lastT = 0
let lastShuffle = 0
const tick = () => new Promise(resolve => setTimeout(resolve, 0))

async function prepare() {
  el.web.src = '/?video=1&at=2021-09-13T07:43:50'
  await new Promise(resolve => el.web.addEventListener('load', resolve, { once: true }))
  const win = el.web.contentWindow
  const started = performance.now()
  while (typeof win.setStatus !== 'function' || typeof win.setLoad !== 'function') {
    if (performance.now() - started > 20000) throw new Error('desk: smart screen did not start')
    win.__video?.advance(100)
    await new Promise(resolve => setTimeout(resolve, 50))
  }
  const [schedule, feed] = await Promise.all([window.RaySchedule.load(), fetch('/rayapi/rss').then(r => r.json())])
  for (let i = 0; i < 40; i++) {
    win.__video.advance(100)
    await new Promise(resolve => setTimeout(resolve, 60))
  }
  await document.fonts.load("134px 'RockoUltraFLF'")
  await document.fonts.load("24px 'TTMeiHeiJ'", '距离高考还有天')
  await document.fonts.load("700 48px 'ComicHost'")
  await document.fonts.ready
  const item = feed[0]
  const text = item.description.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  ctx = { schedule, news: { title: item.title, description: text.length > 92 ? `${text.slice(0, 92)}…` : text } }
  return ctx.news
}

async function frame(t) {
  const s = deskAt(t, ctx)
  apply(s)
  const win = el.web.contentWindow
  win.__video.setNow(s.story)
  win.__video.advance(Math.max(0, (t - lastT) * 1000))
  if (s.shuffle !== lastShuffle) win.__video.advance(61000)
  lastShuffle = s.shuffle
  lastT = t
  win.setTime(s.smart.clock)
  win.setStatus(s.smart.text)
  win.setPG(s.smart.progress)
  win.setLoad(!!s.black?.loader)
  await tick()
  await tick()
  win.__video.freeze()
  return s
}

window.deskReady = prepare()
window.deskFrame = frame

const query = new URLSearchParams(location.search)
if (query.has('t')) {
  window.deskReady.then(async () => {
    const target = Number(query.get('t'))
    for (let x = Math.max(0, target - 6); x < target; x += 1 / 30) await frame(x)
    await frame(target)
  })
}
