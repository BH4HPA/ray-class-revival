import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BAR, BGM, DUCK, DURATION, TTS, newsLine } from './web/timeline.js'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const BUILD = join(ROOT, 'build')
const ASSETS = join(ROOT, 'assets')
const RATE = 48000
const TAU = Math.PI * 2
const args = process.argv.slice(2)
const opt = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
mkdirSync(BUILD, { recursive: true })
mkdirSync(ASSETS, { recursive: true })

const ff = list => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...list])
const durationOf = file => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim())

function wav(file, channels) {
  const frames = channels[0].length
  const data = Buffer.alloc(frames * channels.length * 2)
  let peak = 0
  for (const ch of channels) for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(ch[i]))
  const k = (0.85 / (peak || 1)) * 32767
  for (let i = 0; i < frames; i++) channels.forEach((ch, c) => data.writeInt16LE(Math.round(ch[i] * k), (i * channels.length + c) * 2))
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + data.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(channels.length, 22)
  head.writeUInt32LE(RATE, 24)
  head.writeUInt32LE(RATE * channels.length * 2, 28)
  head.writeUInt16LE(channels.length * 2, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36)
  head.writeUInt32LE(data.length, 40)
  writeFileSync(file, Buffer.concat([head, data]))
}

function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1
  }
}

function mono(seconds, fn) {
  const out = new Float32Array(Math.ceil(seconds * RATE))
  for (let i = 0; i < out.length; i++) out[i] = fn(i / RATE, i)
  return out
}

function effects() {
  wav(join(BUILD, 'chime.wav'), [mono(1.3, t => Math.sin(TAU * 880 * t) * Math.exp(-t * 5) * 0.6 + (t > 0.16 ? Math.sin(TAU * 1318.5 * (t - 0.16)) * Math.exp(-(t - 0.16) * 4.2) : 0)) ])
  const click = random(5)
  wav(join(BUILD, 'click.wav'), [mono(0.09, t => (click() * Math.exp(-t * 420) + (t > 0.045 ? click() * 0.55 * Math.exp(-(t - 0.045) * 520) : 0)) * 0.9 + Math.sin(TAU * 2400 * t) * Math.exp(-t * 300) * 0.4)])
  const tk = random(13)
  wav(join(BUILD, 'tick.wav'), [mono(0.12, t => Math.sin(TAU * 2100 * t) * Math.exp(-t * 140) * 0.7 + Math.sin(TAU * 620 * t) * Math.exp(-t * 60) * 0.35 + tk() * Math.exp(-t * 500) * 0.4)])
  const pp = random(17)
  let prevPaper = 0
  wav(join(BUILD, 'paper.wav'), [mono(0.42, t => {
    const n = pp()
    const high = n - prevPaper
    prevPaper = n
    return high * Math.sin(Math.PI * Math.min(1, t / 0.42)) ** 2 * (0.6 + 0.4 * Math.sin(TAU * 23 * t))
  })])
  const sl = random(19)
  let low = 0
  wav(join(BUILD, 'slide.wav'), [mono(3.2, t => {
    low += (sl() - low) * 0.02
    const env = Math.min(1, t / 0.35) * Math.min(1, Math.max(0, (3.0 - t) / 0.5))
    return (low * 6 * (0.7 + 0.3 * Math.sin(TAU * 7 * t)) + (t > 2.95 && t < 3.1 ? Math.sin(TAU * 90 * t) * Math.exp(-(t - 2.95) * 40) * 0.9 : 0)) * env + (t >= 2.95 ? Math.sin(TAU * 90 * t) * Math.exp(-(t - 2.95) * 40) * 0.6 : 0)
  })])
  const sw = random(9)
  wav(join(BUILD, 'switch.wav'), [mono(0.22, t => sw() * Math.exp(-t * 160) * 0.7 + Math.sin(TAU * 170 * t) * Math.exp(-t * 38) * 0.8)])
}

function speech() {
  const news = JSON.parse(readFileSync(join(BUILD, 'news.json'), 'utf8'))
  const lines = { ...TTS, news: newsLine(news.title) }
  for (const [name, text] of Object.entries(lines)) {
    const raw = join(BUILD, `tts-${name}.aiff`)
    const out = join(BUILD, `tts-${name}.wav`)
    execFileSync('say', ['-v', 'Tingting', '-r', '200', '-o', raw, text])
    ff(['-i', raw, '-af', 'loudnorm=I=-16:TP=-2:LRA=7,aresample=48000', out])
    console.log(`tts-${name}`, durationOf(out).toFixed(2))
  }
}

function bells() {
  for (const name of ['bell-up', 'bell-down', 'bell-night']) {
    const source = opt(`--${name}`)
    const asset = join(ASSETS, `${name}.wav`)
    if (source) ff(['-i', source, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:40,loudnorm=I=-17:TP=-2:LRA=9,aresample=48000', '-ac', '2', asset])
    if (!existsSync(asset)) throw new Error(`缺少 ${asset}，用 --${name} <文件> 指定铃声`)
    ff(['-i', asset, join(BUILD, `${name}.wav`)])
  }
}

function track() {
  const source = opt('--bgm')
  const asset = join(ASSETS, 'bgm.wav')
  if (source) ff(['-i', source, '-af', 'loudnorm=I=-20:TP=-2:LRA=11,aresample=48000', '-ac', '2', asset])
  if (!existsSync(asset)) throw new Error(`缺少 ${asset}，用 --bgm <文件> 指定配乐`)
}

function music() {
  const total = Math.ceil(DURATION * RATE)
  const left = new Float32Array(total)
  const right = new Float32Array(total)
  const BEAT = BAR / 4
  const STEP = BEAT / 4
  const hz = n => 440 * 2 ** ((n - 69) / 12)
  const PROGRESSION = [
    { root: 40, notes: [59, 63, 64, 68] },
    { root: 37, notes: [59, 61, 64, 68] },
    { root: 33, notes: [57, 61, 64, 68] },
    { root: 35, notes: [59, 61, 64, 66] },
  ]
  const active = (layer, t) => BGM.some(([a, b, layers]) => t >= a - 1e-6 && t < b - 1e-6 && layers.includes(layer))
  const put = (t0, seconds, panL, panR, fn) => {
    const start = Math.round(t0 * RATE)
    const count = Math.ceil(seconds * RATE)
    for (let i = 0; i < count && start + i < total; i++) {
      const v = fn(i / RATE)
      left[start + i] += v * panL
      right[start + i] += v * panR
    }
  }
  const noise = random(21)

  const kick = (t0, amp) => {
    let phase = 0
    put(t0, 0.4, 1, 1, t => {
      phase += (TAU * (44 + 120 * Math.exp(-t * 30))) / RATE
      return (Math.sin(phase) * Math.exp(-t * 8.5) + noise() * 0.12 * Math.exp(-t * 300)) * amp
    })
  }
  const snare = (t0, amp) => {
    let low = 0
    put(t0, 0.26, 0.95, 1, t => {
      const n = noise()
      low += (n - low) * 0.55
      return (low * Math.exp(-t * 20) * 0.75 + Math.sin(TAU * 188 * t) * Math.exp(-t * 34) * 0.5) * amp
    })
  }
  const rim = (t0, amp) => put(t0, 0.09, 1, 0.9, t => (Math.sin(TAU * 1720 * t) * 0.6 + Math.sin(TAU * 820 * t) * 0.4 + noise() * 0.2) * Math.exp(-t * 75) * amp)
  const hat = (t0, amp, pan) => {
    let prev = 0
    put(t0, 0.07, 1 - pan, 1 + pan, t => {
      const n = noise()
      const high = n - prev
      prev = n
      return high * Math.exp(-t * 95) * amp
    })
  }
  const ride = (t0, amp) => {
    let prev = 0
    put(t0, 0.5, 0.8, 1.1, t => {
      const n = noise()
      const high = n - prev
      prev = n
      return (high * 0.5 + Math.sin(TAU * 5230 * t) * 0.25 + Math.sin(TAU * 7410 * t) * 0.2 + Math.sin(TAU * 9870 * t) * 0.12) * Math.exp(-t * 11) * amp
    })
  }
  const bass = (t0, seconds, note, amp) => {
    const f = hz(note)
    put(t0, seconds + 0.08, 1, 1, t => {
      const env = Math.min(1, t / 0.006) * Math.min(1, Math.max(0, (seconds + 0.08 - t) / 0.08))
      return (Math.sin(TAU * f * t) + 0.32 * Math.sin(TAU * 2 * f * t) + 0.1 * Math.sin(TAU * 3 * f * t)) * env * amp
    })
  }
  const key = (t0, note, amp, pan) => {
    const f = hz(note)
    const voice = (at, gain, p) => put(at, 1.4, gain * (1 - p), gain * (1 + p), t => (Math.sin(TAU * f * t + 1.3 * Math.exp(-t * 6) * Math.sin(TAU * f * t)) * Math.exp(-t * 3) + 0.16 * Math.sin(TAU * 4 * f * t) * Math.exp(-t * 16)) * Math.min(1, t / 0.004))
    voice(t0, amp, pan)
    voice(t0 + STEP * 3, amp * 0.34, -pan)
    voice(t0 + STEP * 6, amp * 0.14, pan)
  }
  const pad = (t0, chord, amp) => {
    const length = BAR + 0.9
    const env = t => Math.min(1, t / 0.55) * Math.min(1, Math.max(0, (length - t) / 0.9))
    for (const note of [chord.root + 12, ...chord.notes]) {
      const f = hz(note)
      const tone = (ff, t) => Math.sin(TAU * ff * t) + 0.3 * Math.sin(TAU * 2 * ff * t + 0.6) + 0.1 * Math.sin(TAU * 3 * ff * t)
      put(t0, length, 1, 0.55, t => tone(f * 1.0025, t) * env(t) * amp * (0.85 + 0.15 * Math.sin(TAU * 0.4 * t)))
      put(t0, length, 0.55, 1, t => tone(f * 0.9975, t) * env(t) * amp * (0.85 + 0.15 * Math.sin(TAU * 0.33 * t + 1)))
    }
  }

  const KEYS = [0, 2, 1, 3, 2, 3, 1, 2]
  const VELOCITY = [1, 0.6, 0.78, 0.6, 0.92, 0.55, 0.72, 0.5]
  for (let bar = 0; bar * BAR < DURATION; bar++) {
    const t0 = bar * BAR
    const chord = PROGRESSION[bar % 4]
    if (active('pad', t0)) pad(t0, chord, 0.03)
    for (let k = 0; k < 8; k++) {
      const at = t0 + (k * BEAT) / 2
      if (active('keys', at)) key(at, chord.notes[KEYS[(k + bar * 3) % 8]] + 12, 0.14 * VELOCITY[k], k % 2 ? 0.25 : -0.25)
      if (active('hats', at)) hat(at, k % 2 ? 0.2 : 0.11, k % 2 ? 0.15 : -0.1)
    }
    if (active('hats', t0) && bar % 2) hat(t0 + STEP * 15, 0.1, 0.1)
    for (let step = 0; step < 16; step++) {
      const at = t0 + step * STEP
      const full = active('drums', at)
      const half = !full && active('half', at)
      if (full && [0, 7, 10].includes(step)) kick(at, 0.85)
      if (full && bar % 4 === 3 && step === 14) kick(at, 0.6)
      if (full && [4, 12].includes(step)) snare(at, 0.5)
      if (half && step === 0) kick(at, 0.75)
      if (half && step === 8) rim(at, 0.4)
      if (active('ride', at) && step % 4 === 0) ride(at, 0.09)
      if (active('bass', at)) {
        if (full && step === 0) bass(at, STEP * 5, chord.root, 0.34)
        if (full && step === 7) bass(at, STEP * 2.4, chord.root, 0.3)
        if (full && step === 10) bass(at, STEP * 5, chord.root + (bar % 2 ? 7 : 0), 0.32)
        if (!full && step === 0) bass(at, STEP * 9, chord.root, 0.32)
        if (!full && step === 10) bass(at, STEP * 5, chord.root, 0.26)
      }
    }
  }

  for (let i = 0; i < total; i++) {
    const t = i / RATE
    let duck = 1
    for (const [a, b] of DUCK) duck = Math.min(duck, 1 - 0.62 * Math.min(1, Math.max(0, (t - a + 0.35) / 0.35)) * Math.min(1, Math.max(0, (b + 0.5 - t) / 0.5)))
    left[i] = Math.tanh(left[i] * 1.5 * duck)
    right[i] = Math.tanh(right[i] * 1.5 * duck)
  }
  wav(join(BUILD, 'bgm.wav'), [left, right])
}

effects()
bells()
speech()
track()
music()
