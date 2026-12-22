import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CUES, DUCK, DURATION, MUSIC, RAIN } from './web/timeline.js'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const BUILD = join(ROOT, 'build')
const args = process.argv.slice(2)
const opt = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const video = join(BUILD, 'video.mp4')
const out = opt('--out') ?? join(ROOT, '四班智慧屏.mp4')
const beat = join(BUILD, 'bgm.wav')
const track = join(ROOT, 'assets', 'bgm.wav')
const beatGain = Number(opt('--beat-gain') ?? 0.5)
const trackGain = Number(opt('--bgm-gain') ?? 0.8)

const inputs = ['-i', video, '-i', beat]
const chains = [`[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=${beatGain}[bgm]`]
const labels = ['[bgm]']
const parts = MUSIC.map(([from, to, offset], i) => {
  inputs.push('-i', track)
  const length = to - from
  const ms = Math.round(from * 1000)
  chains.push(`[${i + 2}:a]atrim=${offset}:${offset + length},asetpts=PTS-STARTPTS,afade=t=in:d=1.5,afade=t=out:st=${length - 3}:d=3,adelay=${ms}|${ms}[m${i}]`)
  return `[m${i}]`
})
const duck = DUCK.map(([a, b]) => `clip((t-${a}+0.4)/0.4\\,0\\,1)*clip((${b}+0.6-t)/0.6\\,0\\,1)`).join('+')
chains.push(`${parts.join('')}amix=inputs=${parts.length}:normalize=0:dropout_transition=0,apad=whole_dur=${DURATION},volume='${trackGain}*(1-0.55*(${duck}))':eval=frame[track]`)
labels.push('[track]')
const first = MUSIC.length + 2
CUES.forEach((cue, i) => {
  inputs.push('-i', join(BUILD, `${cue.file}.wav`))
  const ms = Math.round(cue.t * 1000)
  const trim = cue.cut ? `atrim=0:${cue.cut},afade=t=out:st=${cue.cut - cue.fade}:d=${cue.fade},` : ''
  chains.push(`[${i + first}:a]aresample=48000,aformat=channel_layouts=stereo,${trim}volume=${cue.gain},adelay=${ms}|${ms}[c${i}]`)
  labels.push(`[c${i}]`)
})
const rain = `0.26*(${RAIN.map(([a, b]) => `clip((t-${a})/1.5\\,0\\,1)*clip((${b}-t)/1.5\\,0\\,1)`).join('+')})`
chains.push(`anoisesrc=color=pink:sample_rate=48000:duration=${DURATION}:amplitude=0.5:seed=4,highpass=f=350,lowpass=f=2600,volume='${rain}':eval=frame,aformat=channel_layouts=stereo[rain]`)
labels.push('[rain]')
chains.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:dropout_transition=0,alimiter=limit=0.95,atrim=0:${DURATION}[mix]`)

execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', chains.join(';'), '-map', '0:v', '-map', '[mix]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], { stdio: 'inherit' })
console.log(out)
