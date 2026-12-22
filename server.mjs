import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DIST = join(ROOT, 'dist')
const HOST = join(ROOT, 'host')
const STAGE = join(ROOT, 'video', 'web')
const THREE = join(ROOT, 'video', 'node_modules', 'three')
const DATA = join(ROOT, 'data')
const PORT = Number(process.env.PORT ?? 33667)
const IDENTITY = "Ray's Program Backend for Class Tools which based on Node.js"
const COUNTDOWN = { title: '高考', date: '2022-06-07T09:00:00+08:00' }
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ini': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.jpg': 'image/jpeg',
  '.mjs': 'application/javascript; charset=utf-8',
}

const WMO = [
  [[0], '晴'], [[1], '晴间多云'], [[2], '多云'], [[3], '阴'], [[45, 48], '雾'],
  [[51, 53, 55, 56, 57], '毛毛雨'], [[61, 80], '小雨'], [[63, 81], '中雨'], [[65, 82], '大雨'],
  [[66, 67], '冻雨'], [[71, 85], '小雪'], [[73], '中雪'], [[75, 86], '大雪'], [[77], '霰'],
  [[95], '雷阵雨'], [[96, 99], '雷阵雨伴有冰雹'],
]

const cache = new Map()

async function cached(key, ttlMs, load) {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < ttlMs) return hit.value
  try {
    const value = await load()
    cache.set(key, { at: Date.now(), value })
    return value
  } catch (err) {
    console.error(`[rayapi] ${key} 拉取失败：${err.message}`)
    if (hit) return hit.value
    throw err
  }
}

async function get(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`)
  return res
}

function decodeEntities(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
}

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))
  return m ? decodeEntities(m[1]).trim() : undefined
}

function brief(html, max = 220) {
  const text = html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max)}…` : text
}

async function rss(url, limit = 4) {
  const xml = await (await get(url)).text()
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, limit).map(([, item]) => ({
    title: tag(item, 'title'),
    date: tag(item, 'pubDate'),
    description: brief(tag(item, 'description') ?? ''),
  }))
}

const routes = {
  '': async () => IDENTITY,
  countDown: async () => COUNTDOWN,
  weather: async () => ({ data: [await routes.weather2().then(r => r[0])] }),
  weather2: () => cached('weather', 30 * 60e3, async () => {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=28.0&longitude=120.67&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia/Shanghai&forecast_days=1'
    const { daily } = await (await get(url)).json()
    const code = daily.weather_code[0]
    const wpname = WMO.find(([codes]) => codes.includes(code))?.[1] ?? '未知天气'
    return [{ wpname, minTemp: Math.round(daily.temperature_2m_min[0]), maxTemp: Math.round(daily.temperature_2m_max[0]) }]
  }),
  weiboHotList: () => cached('weibo', 60e3, async () => {
    const { data } = await (await get('https://weibo.com/ajax/statuses/hot_band', { Referer: 'https://weibo.com/' })).json()
    return data.band_list
      .filter(item => !item.is_ad && item.word)
      .map((item, i) => ({
        index: i + 1,
        text: item.word,
        hotValue: String(item.num ?? ''),
        link: `https://s.weibo.com/weibo?q=${encodeURIComponent(`#${item.word}#`)}`,
      }))
  }),
  rss: () => cached('solidot', 5 * 60e3, () => rss('https://www.solidot.org/index.rss')),
  moonrss: () => cached('williamlong', 5 * 60e3, () => rss('https://www.williamlong.info/rss.xml')),
  rhrss: () => cached('readhub', 5 * 60e3, async () => {
    const { data } = await (await get('https://api.readhub.cn/topic/list?size=4')).json()
    return data.items.map(item => ({ title: item.title, date: item.publishDate, description: brief(item.summary ?? '') }))
  }),
}

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' })
  res.end(body)
}

async function serveFile(res, base, rel) {
  const path = normalize(join(base, rel))
  if (!path.startsWith(base)) return send(res, 403, 'forbidden')
  let body
  try {
    body = await readFile(path)
  } catch {
    return send(res, 404, 'not found')
  }
  const type = TYPES[extname(path)] ?? 'application/octet-stream'
  if (base === DIST && extname(path) === '.html') {
    body = body.toString('utf8')
      .replace('<head>', '<head>\n  <script src="/__host/clock.js"></script>')
      .replace('</body>', '  <script src="/__host/schedule.js"></script>\n  <script src="/__host/toolsctrl.js"></script>\n</body>')
  }
  send(res, 200, body, type)
}

async function snapshot(req, name) {
  const date = req.headers.cookie?.match(/(?:^|;\s*)rayapi-date=(\d{4}-\d{2}-\d{2})/)?.[1]
  if (!date) return undefined
  try {
    const all = JSON.parse(await readFile(join(DATA, `${date}.json`), 'utf8'))
    if (name === 'weather') return { data: all.weather2 }
    return all[name]
  } catch {
    return undefined
  }
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  try {
    if (pathname.startsWith('/rayapi/')) {
      const name = pathname.slice('/rayapi/'.length)
      const route = routes[name]
      if (!route) return send(res, 404, 'not found')
      const data = (await snapshot(req, name)) ?? (await route())
      return typeof data === 'string' ? send(res, 200, data) : send(res, 200, JSON.stringify(data), TYPES['.json'])
    }
    if (pathname.startsWith('/__host/')) return serveFile(res, HOST, pathname.slice('/__host/'.length))
    if (pathname.startsWith('/__three/')) return serveFile(res, THREE, pathname.slice('/__three/'.length))
    if (pathname.startsWith('/__video/')) return serveFile(res, STAGE, decodeURIComponent(pathname.slice('/__video/'.length)))
    return serveFile(res, DIST, pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1)))
  } catch (err) {
    send(res, 502, err.message)
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`四班智慧屏已启动：http://127.0.0.1:${PORT}/`)
})
