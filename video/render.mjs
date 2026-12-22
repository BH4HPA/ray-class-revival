import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'
import { DURATION, FPS, W, H } from './web/timeline.js'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const BUILD = join(ROOT, 'build')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const BASE = process.env.STAGE_URL ?? 'http://127.0.0.1:33667/__video'
mkdirSync(BUILD, { recursive: true })

const args = process.argv.slice(2)
const opt = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const list = text => text.split(',').map(Number).sort((a, b) => a - b)
const deskOnly = opt('--desk')
const preview = opt('--preview')
const range = opt('--range')?.split('-').map(Number)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--hide-scrollbars', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
})
const report = (name, page) => {
  page.on('pageerror', err => console.error(`[${name}]`, err.message))
  page.on('console', msg => msg.type() === 'error' && !msg.text().includes('404') && console.error(`[${name}]`, msg.text()))
}

const desk = await browser.newPage()
report('desk', desk)
await desk.setViewport({ width: W, height: H, deviceScaleFactor: 1920 / W })
await desk.goto(`${BASE}/desk/index.html`, { waitUntil: 'load' })
const news = await desk.evaluate(() => window.deskReady)
writeFileSync(join(BUILD, 'news.json'), JSON.stringify(news))

let last = -1
async function deskShot(t, warm = 4) {
  if (last < 0 || t < last || t - last > 1) for (let x = Math.max(0, t - warm); x < t; x += 1 / FPS) await desk.evaluate(v => window.deskFrame(v).then(() => 0), x)
  await desk.evaluate(v => window.deskFrame(v).then(() => 0), t)
  last = t
  return desk.screenshot({ type: 'jpeg', quality: 95, optimizeForSpeed: true, encoding: 'base64' })
}

if (deskOnly) {
  for (const t of list(deskOnly)) {
    const file = join(BUILD, `desk-${t.toFixed(1).padStart(6, '0')}.jpg`)
    writeFileSync(file, Buffer.from(await deskShot(t), 'base64'))
    console.log(file)
  }
  await browser.close()
  process.exit(0)
}

const room = await browser.newPage()
report('room', room)
await room.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 })
await room.goto(`${BASE}/room/index.html?${opt('--board') ? `board=${opt('--board')}&` : ''}${opt('--cam') ? `cam=${opt('--cam')}` : ''}`, { waitUntil: 'load' })
await room.evaluate(() => window.roomReady)

async function frame(t, type = 'jpeg') {
  const image = await deskShot(t)
  await room.evaluate((v, data) => window.roomFrame(v, data), t, image)
  return room.screenshot(type === 'png' ? { type: 'png' } : { type: 'jpeg', quality: 93, optimizeForSpeed: true })
}

if (preview) {
  for (const t of list(preview)) {
    const file = join(BUILD, `frame-${t.toFixed(1).padStart(6, '0')}.png`)
    writeFileSync(file, await frame(t, 'png'))
    console.log(file)
  }
  await browser.close()
  process.exit(0)
}

const [from, to] = range ?? [0, DURATION]
const outFile = join(BUILD, range ? `video-${from}-${to}.mp4` : 'video.mp4')
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), outFile], { stdio: ['pipe', 'inherit', 'inherit'] })
const total = Math.round((to - from) * FPS)
const started = Date.now()
for (let i = 0; i < total; i++) {
  const t = from + i / FPS
  const shot = await frame(t)
  if (!ff.stdin.write(shot)) await new Promise(resolve => ff.stdin.once('drain', resolve))
  if (i % (FPS * 10) === 0) {
    const rate = (i + 1) / ((Date.now() - started) / 1000)
    console.log(`frame ${i}/${total}  t=${t.toFixed(1)}s  ${rate.toFixed(1)} fps  eta ${((total - i) / rate / 60).toFixed(1)} min`)
  }
}
ff.stdin.end()
await new Promise(resolve => ff.on('close', resolve))
await browser.close()
console.log(outFile)
