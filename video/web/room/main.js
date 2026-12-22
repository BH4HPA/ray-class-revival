import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { buildScene } from './scene.js'
import { cameraAt, roomAt, captionAt, FOV, SCREEN } from '../timeline.js'

const WIDTH = 1920
const HEIGHT = 1080
const $ = id => document.getElementById(id)

const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(1)
renderer.setSize(WIDTH, HEIGHT, false)
renderer.localClippingEnabled = true
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.NeutralToneMapping
renderer.toneMappingExposure = 1

await document.fonts.load("60px 'Chalk'", '一数地物英语体自')
const world = buildScene(renderer)
const camera = new THREE.PerspectiveCamera(FOV, WIDTH / HEIGHT, 0.05, 80)

const target = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.HalfFloatType, samples: 4 })
const composer = new EffectComposer(renderer, target)
composer.setPixelRatio(1)
composer.setSize(WIDTH, HEIGHT)
composer.addPass(new RenderPass(world.scene, camera))
const occlusion = new GTAOPass(world.scene, camera, WIDTH, HEIGHT)
occlusion.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 16 })
composer.addPass(occlusion)
const beamPass = new RenderPass(world.beamScene, camera)
beamPass.clear = false
composer.addPass(beamPass)
const bloom = new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.1, 0.5, 1.0)
composer.addPass(bloom)
composer.addPass(new OutputPass())

const texture = new THREE.Texture()
texture.colorSpace = THREE.SRGBColorSpace
texture.flipY = false
texture.generateMipmaps = true
texture.minFilter = THREE.LinearMipmapLinearFilter
texture.magFilter = THREE.LinearFilter
texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
world.setProjection(texture)
const forcedBoard = new URLSearchParams(location.search).get('board')
const forcedCam = new URLSearchParams(location.search).get('cam')?.split(',').map(Number)

const flat = $('flat').getContext('2d')
const probe = new OffscreenCanvas(32, 18).getContext('2d', { willReadFrequently: true })
const average = new THREE.Color()
let previous

const noise = (t, seed) => Math.sin(t * 0.61 + seed) * 0.5 + Math.sin(t * 1.37 + seed * 2.1) * 0.3 + Math.sin(t * 2.9 + seed * 3.7) * 0.2
const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))

async function frame(t, data) {
  const blob = await (await fetch(`data:image/jpeg;base64,${data}`)).blob()
  const bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY' })
  texture.image = bitmap
  texture.needsUpdate = true

  probe.drawImage(bitmap, 0, 0, 32, 18)
  const pixels = probe.getImageData(0, 0, 32, 18).data
  let r = 0
  let g = 0
  let b = 0
  for (let i = 0; i < pixels.length; i += 4) {
    r += (pixels[i] / 255) ** 2.2
    g += (pixels[i + 1] / 255) ** 2.2
    b += (pixels[i + 2] / 255) ** 2.2
  }
  const n = pixels.length / 4
  average.setRGB(r / n, g / n, b / n)
  const luminance = Math.min(1, (0.2126 * r + 0.7152 * g + 0.0722 * b) / n * 1.6)
  const peak = Math.max(average.r, average.g, average.b, 1e-4)
  const tint = average.clone().multiplyScalar(1 / peak)

  const state = roomAt(t)
  const pose = forcedCam ? { p: forcedCam.slice(0, 3), l: forcedCam.slice(3) } : cameraAt(t)
  const distance = pose.p[2] - SCREEN.z
  const close = Math.min(1, Math.max(0, (4.2 - distance) / 1.6))
  const sway = 0.014 * state.sway * (1 - close)
  camera.position.set(pose.p[0] + noise(t, 1) * sway, pose.p[1] + noise(t, 2) * sway * 0.7, pose.p[2])
  camera.lookAt(pose.l[0] + noise(t, 3) * sway * 0.6, pose.l[1] + noise(t, 4) * sway * 0.5, pose.l[2])

  world.update({ t, hour: state.hour, lamps: state.lamps, studentsK: state.students, projector: state.projector, luminance, color: tint, clockMs: state.story, close, board: forcedBoard === null ? state.board : Number(forcedBoard), sign: state.sign })
  const dark = Math.max(...state.lamps) === 0 && (state.hour > 18.5 || state.hour < 6)
  renderer.toneMappingExposure = dark ? 1.15 : 1
  bloom.strength = 0.1 + 0.06 * (1 - close)
  composer.render()

  $('vignette').style.opacity = String(0.9 - 0.75 * close)
  $('flat').style.opacity = String(state.flat)
  if (state.flat > 0) {
    flat.save()
    flat.translate(0, HEIGHT)
    flat.scale(1, -1)
    flat.drawImage(bitmap, 0, 0, WIDTH, HEIGHT)
    flat.restore()
  }
  $('void').style.opacity = String(state.void)
  const { caption, credit } = captionAt(t)
  $('caption').textContent = caption?.text ?? ''
  $('caption').style.opacity = String(caption?.opacity ?? 0)
  $('credit').textContent = credit?.text ?? ''
  $('credit').style.opacity = String(credit?.opacity ?? 0)

  previous?.close()
  previous = bitmap
  await nextPaint()
}

window.roomReady = (async () => {
  await document.fonts.load("40px 'Songti SC'", '投影仪')
  await document.fonts.load("58px 'Kaiti SC'", '月日星期一距高考天')
  return true
})()
window.roomFrame = (t, data) => frame(t, data).then(() => 0)
