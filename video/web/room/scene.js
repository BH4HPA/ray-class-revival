import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { SCREEN } from '../timeline.js'

export const HW = 4.2
export const DEPTH = 9.9
export const HEIGHT = 3.4
const WINDOWS = [2.55, 5.15, 7.75]
const LAMP_ROWS = [2.5, 5.1, 7.7]
const LAMP_COLS = [-2.6, 0, 2.6]
const DESK_X = [-3.0, -2.4, -1.2, -0.6, 0.6, 1.2, 2.4, 3.0]
const DESK_Z = [2.95, 3.9, 4.85, 5.8, 6.75, 7.7]
const TODAY = ['数', '数', '地', '物', '英', '语', '语', '体', '自']
const SLOGAN = ['拉帮结派手牵手，', '自习走廊你别走。', '接水放水不靠窗，', '文明自习携手创。', '自习走廊随便逛，', '排行第一等你闯。']

function mulberry(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

const std = (color, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra })

export function buildScene(renderer) {
  RectAreaLightUniformsLib.init()
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.25
  scene.background = new THREE.Color('#05070a')
  const rng = mulberry(20210913)
  const pick = list => list[Math.floor(rng() * list.length)]

  const add = (geometry, material, x, y, z, parent = scene, shadow = true) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (w, h, d, material, x, y, z, parent, shadow) => add(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent, shadow)

  const M = {
    wall: std('#e7e3d8', 0.96),
    dado: std('#a9c4b4', 0.9),
    ceiling: std('#efeee9', 1),
    trim: std('#d9d7d0', 0.6),
    alu: std('#b9bec4', 0.45, { metalness: 0.6 }),
    steel: std('#7d8791', 0.55, { metalness: 0.4 }),
    wood: std('#c8a574', 0.6),
    woodDark: std('#8a5f3c', 0.6),
    chair: std('#b98f5e', 0.65),
    black: std('#17181a', 0.6),
    white: std('#f4f4f2', 0.7),
    platform: std('#9b6b46', 0.7),
    skin: std('#e6bf9f', 0.75),
    hair: std('#17130f', 0.55),
    hairBrown: std('#2a1c14', 0.55),
    navy: std('#27406f', 0.85),
    jacket: std('#f1f1ee', 0.9),
    pants: std('#1d2738', 0.9),
    grey: std('#8b8f98', 0.9),
    crate: std('#3d6fb3', 0.5, { transparent: true, opacity: 0.92 }),
    curtain: std('#7fa6cf', 0.95, { side: THREE.DoubleSide }),
  }

  const floorTex = canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#8d948d'
    g.fillRect(0, 0, w, h)
    const r = mulberry(7)
    for (let i = 0; i < 9000; i++) {
      const v = 110 + r() * 90
      g.fillStyle = `rgba(${v},${v + 4},${v},${0.25 + r() * 0.4})`
      g.beginPath()
      g.arc(r() * w, r() * h, 0.6 + r() * 2.2, 0, 7)
      g.fill()
    }
    g.strokeStyle = 'rgba(70,78,72,0.55)'
    g.lineWidth = 2
    for (let i = 0; i <= 2; i++) {
      g.beginPath()
      g.moveTo(i * 512, 0)
      g.lineTo(i * 512, h)
      g.moveTo(0, i * 512)
      g.lineTo(w, i * 512)
      g.stroke()
    }
  })
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping
  floorTex.repeat.set(HW * 2 / 1.6, DEPTH / 1.6)
  const floor = add(new THREE.PlaneGeometry(HW * 2, DEPTH), std('#ffffff', 0.42, { map: floorTex, envMapIntensity: 1.6 }), 0, 0, DEPTH / 2, scene, false)
  floor.rotation.x = -Math.PI / 2
  const ceiling = add(new THREE.PlaneGeometry(HW * 2, DEPTH), M.ceiling, 0, HEIGHT, DEPTH / 2, scene, false)
  ceiling.rotation.x = Math.PI / 2

  const wallBand = (w, x, z, ry) => {
    const lower = add(new THREE.PlaneGeometry(w, 1.15), M.dado, x, 0.575, z, scene, false)
    lower.rotation.y = ry
    const upper = add(new THREE.PlaneGeometry(w, HEIGHT - 1.15), M.wall, x, 1.15 + (HEIGHT - 1.15) / 2, z, scene, false)
    upper.rotation.y = ry
  }
  wallBand(HW * 2, 0, 0, 0)
  wallBand(HW * 2, 0, DEPTH, Math.PI)
  wallBand(DEPTH, HW, DEPTH / 2, -Math.PI / 2)
  box(HW * 2, 0.02, 0.012, M.trim, 0, 1.15, 0.008, scene, false)
  box(0.012, 0.02, DEPTH, M.trim, HW - 0.008, 1.15, DEPTH / 2, scene, false)

  const SILL = 0.95
  const WTOP = 2.8
  const WW = 2.0
  const leftWall = (z0, z1, y0, y1, material) => {
    const mesh = add(new THREE.PlaneGeometry(z1 - z0, y1 - y0), material, -HW, (y0 + y1) / 2, (z0 + z1) / 2, scene, false)
    mesh.rotation.y = Math.PI / 2
  }
  leftWall(0, DEPTH, 0, SILL, M.dado)
  leftWall(0, DEPTH, WTOP, HEIGHT, M.wall)
  let cursorZ = 0
  for (const wz of [...WINDOWS, DEPTH + WW / 2]) {
    leftWall(cursorZ, wz - WW / 2, SILL, WTOP, M.wall)
    cursorZ = wz + WW / 2
  }

  const rainCanvas = document.createElement('canvas')
  rainCanvas.width = rainCanvas.height = 512
  const rainTex = new THREE.CanvasTexture(rainCanvas)
  rainTex.colorSpace = THREE.SRGBColorSpace
  const drops = Array.from({ length: 150 }, () => ({ x: rng() * 512, y: rng() * 512, v: 30 + rng() * 150, len: 8 + rng() * 34, w: 0.6 + rng() * 1.4, hold: rng() }))
  const glassMat = new THREE.MeshBasicMaterial({ map: rainTex, transparent: true, depthWrite: false })
  const skyDay = canvasTexture(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#c4ccd4')
    sky.addColorStop(0.6, '#d6dbdf')
    sky.addColorStop(1, '#b9c1c3')
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    const r = mulberry(3)
    g.fillStyle = '#9aa5ab'
    g.fillRect(0, h * 0.5, w, h * 0.5)
    for (let i = 0; i < 7; i++) {
      const bw = 90 + r() * 160
      const bh = 120 + r() * 190
      const bx = i * 150 + r() * 40 - 30
      g.fillStyle = `rgb(${150 + r() * 25},${158 + r() * 22},${164 + r() * 20})`
      g.fillRect(bx, h - bh - 40, bw, bh)
      g.fillStyle = 'rgba(90,104,116,0.55)'
      for (let y = h - bh - 28; y < h - 60; y += 22) for (let x = bx + 10; x < bx + bw - 14; x += 20) g.fillRect(x, y, 11, 12)
    }
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(${70 + r() * 30},${104 + r() * 36},${78 + r() * 26},0.95)`
      g.beginPath()
      g.ellipse(r() * w, h - 30 - r() * 46, 46 + r() * 50, 38 + r() * 34, 0, 0, 7)
      g.fill()
    }
    g.fillStyle = 'rgba(214,220,224,0.42)'
    g.fillRect(0, 0, w, h)
  })
  const skyNight = canvasTexture(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#060a14')
    sky.addColorStop(1, '#0d1524')
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    const r = mulberry(3)
    for (let i = 0; i < 7; i++) {
      const bw = 90 + r() * 160
      const bh = 120 + r() * 190
      const bx = i * 150 + r() * 40 - 30
      r()
      r()
      r()
      g.fillStyle = '#0a0f1a'
      g.fillRect(bx, h - bh - 40, bw, bh)
      const lit = mulberry(i + 40)
      for (let y = h - bh - 28; y < h - 60; y += 22) for (let x = bx + 10; x < bx + bw - 14; x += 20) {
        if (lit() < 0.3) {
          g.fillStyle = lit() < 0.7 ? 'rgba(255,214,150,0.9)' : 'rgba(190,220,255,0.85)'
          g.fillRect(x, y, 11, 12)
        }
      }
    }
    g.fillStyle = '#070b12'
    g.fillRect(0, h - 70, w, 70)
  })
  const backdropDay = new THREE.Mesh(new THREE.PlaneGeometry(34, 12), new THREE.MeshBasicMaterial({ map: skyDay, toneMapped: false }))
  backdropDay.position.set(-HW - 7, 3.4, DEPTH / 2)
  backdropDay.rotation.y = Math.PI / 2
  scene.add(backdropDay)
  const backdropNight = new THREE.Mesh(new THREE.PlaneGeometry(34, 12), new THREE.MeshBasicMaterial({ map: skyNight, transparent: true, toneMapped: false }))
  backdropNight.position.set(-HW - 6.9, 3.4, DEPTH / 2)
  backdropNight.rotation.y = Math.PI / 2
  scene.add(backdropNight)

  const curtainGeo = new THREE.PlaneGeometry(0.42, WTOP - SILL + 0.2, 24, 1)
  const cp = curtainGeo.attributes.position
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 62) * 0.035)
  curtainGeo.computeVertexNormals()
  for (const wz of WINDOWS) {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(WW, WTOP - SILL), glassMat)
    glass.position.set(-HW - 0.06, (SILL + WTOP) / 2, wz)
    glass.rotation.y = Math.PI / 2
    scene.add(glass)
    box(0.16, 0.05, WW + 0.1, M.white, -HW - 0.02, SILL - 0.01, wz)
    for (const dz of [-WW / 2, -WW / 4 + 0.001, 0, WW / 4, WW / 2]) box(0.05, WTOP - SILL, 0.045, M.alu, -HW - 0.05, (SILL + WTOP) / 2, wz + dz)
    for (const y of [SILL + 0.02, 2.2, WTOP - 0.02]) box(0.05, 0.045, WW, M.alu, -HW - 0.05, y, wz)
    for (const side of [-1, 1]) {
      const curtain = add(curtainGeo, M.curtain, -HW + 0.1, (SILL + WTOP) / 2 + 0.02, wz + side * (WW / 2 + 0.08))
      curtain.rotation.y = Math.PI / 2
    }
    box(0.03, 0.03, WW + 0.7, M.alu, -HW + 0.1, WTOP + 0.1, wz)
  }

  const PANEL = { w: 2.15, h: 1.3, y: 1.62 }
  const chalk = (g, w, h, seed) => {
    g.fillStyle = '#1f4a3c'
    g.fillRect(0, 0, w, h)
    const r = mulberry(seed)
    for (let i = 0; i < 200; i++) {
      g.strokeStyle = `rgba(230,240,232,${0.012 + r() * 0.028})`
      g.lineWidth = 8 + r() * 30
      g.beginPath()
      const y = r() * h
      const x = r() * w
      g.moveTo(x, y)
      g.lineTo(x + 100 + r() * 400, y + (r() - 0.5) * 50)
      g.stroke()
    }
  }
  const chalkText = (g, text, x, y, size, color, seed) => {
    const r = mulberry(seed)
    const pad = size
    const layer = document.createElement('canvas')
    layer.width = layer.height = size + pad * 2
    const c = layer.getContext('2d')
    c.translate(layer.width / 2, layer.height / 2)
    c.rotate((r() - 0.5) * 0.16)
    c.font = `${size}px 'Chalk'`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    for (const [dx, dy] of [[0, 0], [0.7, 0.3]]) c.fillText(text, dx, dy)
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < size * 14; i++) {
      c.globalAlpha = 0.25 + r() * 0.6
      c.fillRect(r() * layer.width, r() * layer.height, 1 + r() * 2.2, 1 + r() * 1.4)
    }
    g.globalAlpha = 0.9
    g.drawImage(layer, x - layer.width / 2 + (r() - 0.5) * 8, y - layer.height / 2)
    g.globalAlpha = 1
  }
  const leftTex = canvasTexture(1024, 620, (g, w, h) => {
    chalk(g, w, h, 11)
    chalkText(g, '一', w - 40, 66, 58, '#ffe9a6', 3)
    TODAY.forEach((name, i) => chalkText(g, name, w - 40, 124 + i * 48 + (i > 4 ? 24 : 0), 42, '#f4f6f0', 20 + i))
  })
  const rightTex = canvasTexture(1024, 620, (g, w, h) => chalk(g, w, h, 12))
  const signTex = canvasTexture(1024, 768, (g, w, h) => {
    g.fillStyle = '#c4161c'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#f6d36b'
    g.lineWidth = 10
    g.strokeRect(20, 20, w - 40, h - 40)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#fff6dc'
    g.font = 'bold 110px "Songti SC", "STSong", serif'
    g.fillText('距离高考还有', w / 2 - 40, 130)
    g.fillText('天', w - 100, 640)
  })
  const SIGN = { x: -3.02, y: 1.74, w: 0.84, h: 0.63 }
  box(SIGN.w + 0.03, SIGN.h + 0.03, 0.02, std('#8f1014', 0.7), SIGN.x, SIGN.y, 0.012)
  add(new THREE.PlaneGeometry(SIGN.w, SIGN.h), std('#ffffff', 0.7, { map: signTex }), SIGN.x, SIGN.y, 0.024, scene, false)
  const pocket = std('#e9f1f6', 0.15, { transparent: true, opacity: 0.28 })
  const digitCard = (digit, i) => {
    const x = SIGN.x - 0.27 + i * 0.2
    const y = SIGN.y - 0.06
    const card = canvasTexture(256, 384, (g, w, h) => {
      g.fillStyle = '#fbf8ee'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#b3141a'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = 'bold 300px "Songti SC", "STSong", serif'
      g.fillText(digit, w / 2, h / 2 + 14)
    })
    const paper = add(new THREE.PlaneGeometry(0.17, 0.3), std('#ffffff', 0.8, { map: card, transparent: true }), x, y, 0.03, scene, false)
    paper.rotation.z = (i - 1) * 0.015
    return { paper, y }
  }
  '267'.split('').forEach((digit, i) => {
    if (i < 2) digitCard(digit, i)
    const x = SIGN.x - 0.27 + i * 0.2
    box(0.185, 0.26, 0.004, pocket, x, SIGN.y - 0.1, 0.034, scene, false)
    box(0.19, 0.012, 0.008, std('#f6d36b', 0.5), x, SIGN.y - 0.23, 0.034, scene, false)
  })
  const cardOld = digitCard('8', 2)
  const cardNew = digitCard('7', 2)
  box(PANEL.w * 2 + 0.12, PANEL.h + 0.12, 0.03, M.alu, 0, PANEL.y, 0.025)
  box(PANEL.w, PANEL.h, 0.012, std('#a3a4a0', 0.6), -PANEL.w / 2, PANEL.y, 0.046, scene, false)
  const slider = new THREE.Group()
  scene.add(slider)
  box(PANEL.w, PANEL.h, 0.02, std('#ffffff', 0.85, { map: leftTex }), -PANEL.w / 2, PANEL.y, 0.07, slider)
  for (const y of [PANEL.y - PANEL.h / 2, PANEL.y + PANEL.h / 2]) box(PANEL.w, 0.03, 0.026, M.alu, -PANEL.w / 2, y, 0.07, slider)
  for (const x of [-PANEL.w, 0]) box(0.03, PANEL.h + 0.03, 0.026, M.alu, x, PANEL.y, 0.07, slider)
  box(PANEL.w, PANEL.h, 0.02, std('#ffffff', 0.85, { map: rightTex }), PANEL.w / 2, PANEL.y, 0.1)
  for (const y of [PANEL.y - PANEL.h / 2, PANEL.y + PANEL.h / 2]) box(PANEL.w, 0.03, 0.026, M.alu, PANEL.w / 2, y, 0.1)
  for (const x of [0, PANEL.w]) box(0.03, PANEL.h + 0.03, 0.026, M.alu, x, PANEL.y, 0.1)
  box(PANEL.w * 2 + 0.12, 0.03, 0.1, M.alu, 0, PANEL.y - PANEL.h / 2 - 0.06, 0.09)
  box(0.12, 0.035, 0.05, M.white, 0.5, PANEL.y - PANEL.h / 2 - 0.03, 0.1)
  box(0.09, 0.03, 0.04, std('#c66', 0.8), 0.7, PANEL.y - PANEL.h / 2 - 0.03, 0.1)

  const plane = new THREE.PlaneGeometry(SCREEN.w, SCREEN.h)
  const onWhite = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)] })
  const onGreen = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)] })
  const projection = new THREE.Group()
  const whiteMesh = new THREE.Mesh(plane, onWhite)
  whiteMesh.position.set(SCREEN.cx, SCREEN.cy, 0.054)
  const greenMesh = new THREE.Mesh(plane, onGreen)
  greenMesh.position.set(SCREEN.cx, SCREEN.cy, 0.082)
  projection.add(whiteMesh, greenMesh)

  box(6.4, 0.16, 1.35, M.platform, 0, 0.08, 0.675)
  const podium = new THREE.Group()
  podium.position.set(0, 0.16, 1.75)
  scene.add(podium)
  box(1.3, 0.72, 0.62, M.steel, 0, 0.36, 0, podium)
  box(1.36, 0.04, 0.68, M.woodDark, 0, 0.74, 0, podium)
  const monitor = box(0.46, 0.28, 0.02, M.black, 0.3, 0.8, 0.05, podium)
  monitor.rotation.x = 1.25
  box(0.1, 0.02, 0.06, M.black, -0.25, 0.77, 0.1, podium)

  for (const sx of [-1, 1]) box(0.3, 0.42, 0.22, M.black, sx * 3.55, 2.75, 0.13)

  const clock = new THREE.Group()
  clock.position.set(3.0, 2.0, 0.02)
  scene.add(clock)
  const rim = add(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 48), M.black, 0, 0, 0.02, clock)
  rim.rotation.x = Math.PI / 2
  const faceTex = canvasTexture(512, 512, (g, w) => {
    g.fillStyle = '#f7f6f1'
    g.fillRect(0, 0, w, w)
    g.translate(w / 2, w / 2)
    for (let i = 0; i < 60; i++) {
      g.save()
      g.rotate((i / 60) * Math.PI * 2)
      g.fillStyle = '#1b1b1b'
      if (i % 5 === 0) g.fillRect(-5, -236, 10, 36)
      else g.fillRect(-1.5, -236, 3, 14)
      g.restore()
    }
    g.fillStyle = '#1b1b1b'
    g.font = 'bold 54px Helvetica'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let n = 1; n <= 12; n++) g.fillText(String(n), Math.sin((n / 12) * Math.PI * 2) * 160, -Math.cos((n / 12) * Math.PI * 2) * 160)
  })
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.175, 48), std('#ffffff', 0.6, { map: faceTex }))
  face.position.z = 0.041
  clock.add(face)
  const hand = (len, w, color) => {
    const pivot = new THREE.Group()
    pivot.position.z = 0.046
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ color }))
    mesh.position.y = len / 2 - 0.018
    pivot.add(mesh)
    clock.add(pivot)
    return pivot
  }
  const hands = { h: hand(0.095, 0.014, '#111'), m: hand(0.14, 0.009, '#111'), s: hand(0.15, 0.004, '#c0392b') }

  const door = (z, w) => {
    box(0.06, 2.15, w + 0.12, M.woodDark, HW - 0.02, 1.075, z)
    box(0.07, 2.02, w, std('#a5764c', 0.55), HW - 0.03, 1.02, z)
    box(0.075, 0.42, 0.26, std('#cfd9e2', 0.2), HW - 0.03, 1.52, z)
    box(0.1, 0.03, 0.12, M.alu, HW - 0.07, 1.02, z + w / 2 - 0.1)
  }
  door(1.25, 0.9)
  door(9.25, 0.9)
  const corridorMat = new THREE.MeshStandardMaterial({ color: '#cfd6da', roughness: 0.3, emissive: '#aeb9bf', emissiveIntensity: 0.5 })
  for (const z of [3.2, 5.0]) {
    box(0.05, 0.7, 1.5, M.alu, HW - 0.02, 2.5, z)
    box(0.055, 0.6, 1.4, corridorMat, HW - 0.022, 2.5, z, scene, false)
  }

  const posterTex = canvasTexture(900, 1100, (g, w, h) => {
    g.fillStyle = '#fbf8ef'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#c0392b'
    g.lineWidth = 10
    g.strokeRect(26, 26, w - 52, h - 52)
    g.fillStyle = '#c0392b'
    g.textAlign = 'center'
    g.font = 'bold 96px "Songti SC", "STSong", serif'
    g.fillText('四班口号', w / 2, 170)
    g.fillStyle = '#2a2a2a'
    g.font = '70px "Kaiti SC", "STKaiti", serif'
    SLOGAN.forEach((line, i) => g.fillText(line, w / 2 + 20, 320 + i * 128))
  })
  box(0.02, 1.12, 0.94, M.woodDark, HW - 0.012, 1.98, 6.85)
  const plain = std('#fbf8ef')
  add(new THREE.BoxGeometry(0.012, 1.06, 0.87), [plain, new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.8 }), plain, plain, plain, plain], HW - 0.026, 1.98, 6.85, scene, false)

  const cork = canvasTexture(1024, 400, (g, w, h) => {
    g.fillStyle = '#356b52'
    g.fillRect(0, 0, w, h)
    const r = mulberry(5)
    const colors = ['#fdfbf2', '#fff3c4', '#f9e0e0', '#e3f0ff', '#f4f4f4']
    for (let i = 0; i < 16; i++) {
      g.save()
      g.translate(60 + (i % 8) * 122 + r() * 16, 60 + Math.floor(i / 8) * 180 + r() * 18)
      g.rotate((r() - 0.5) * 0.08)
      g.fillStyle = colors[Math.floor(r() * colors.length)]
      g.fillRect(0, 0, 96, 132)
      g.fillStyle = 'rgba(60,60,60,0.35)'
      for (let y = 18; y < 120; y += 13) g.fillRect(10, y, 40 + r() * 36, 3)
      g.restore()
    }
  })
  box(3.6, 1.3, 0.03, M.alu, 0, 1.75, DEPTH - 0.02)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.2), std('#ffffff', 0.9, { map: cork }))
  back.position.set(0, 1.75, DEPTH - 0.04)
  back.rotation.y = Math.PI
  scene.add(back)

  const tubes = []
  const tubeGeo = new THREE.BoxGeometry(1.16, 0.03, 0.05)
  LAMP_ROWS.forEach((z, row) => {
    for (const x of LAMP_COLS) {
      box(1.26, 0.05, 0.3, M.white, x, HEIGHT - 0.025, z, scene, false)
      for (const dz of [-0.07, 0.07]) {
        const material = new THREE.MeshStandardMaterial({ color: '#f5f5f0', emissive: '#f3f6ff', emissiveIntensity: 0 })
        const tube = new THREE.Mesh(tubeGeo, material)
        tube.position.set(x, HEIGHT - 0.065, z + dz)
        scene.add(tube)
        tubes.push({ row, material })
      }
    }
  })
  const lampLights = LAMP_ROWS.map(z => LAMP_COLS.map(x => {
    const light = new THREE.PointLight('#f1f4ff', 0, 11, 1.7)
    light.position.set(x, HEIGHT - 0.3, z)
    scene.add(light)
    return light
  }))
  const lampShadows = LAMP_ROWS.map(z => {
    const spot = new THREE.SpotLight('#f1f4ff', 0, 9, 1.15, 1, 1.4)
    spot.position.set(0, HEIGHT - 0.1, z)
    spot.target.position.set(0, 0, z)
    spot.castShadow = true
    spot.shadow.mapSize.set(1024, 1024)
    spot.shadow.bias = -0.0008
    spot.shadow.radius = 8
    scene.add(spot, spot.target)
    return spot
  })

  const fans = []
  for (const [x, z] of [[-1.5, 3.9], [1.5, 3.9], [-1.5, 6.7], [1.5, 6.7]]) {
    box(0.03, 0.34, 0.03, M.alu, x, HEIGHT - 0.17, z, scene, false)
    const rotor = new THREE.Group()
    rotor.position.set(x, HEIGHT - 0.36, z)
    scene.add(rotor)
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 20), M.white, 0, 0, 0, rotor, false)
    for (let i = 0; i < 3; i++) {
      const blade = box(0.62, 0.012, 0.13, M.white, 0, 0, 0, rotor, false)
      blade.geometry.translate(0.4, 0, 0)
      blade.rotation.y = (i / 3) * Math.PI * 2
      blade.rotation.z = 0
    }
    fans.push(rotor)
  }

  box(0.04, 0.4, 0.04, M.alu, SCREEN.cx, HEIGHT - 0.2, 3.5, scene, false)
  add(new RoundedBoxGeometry(0.42, 0.13, 0.34, 3, 0.02), M.white, SCREEN.cx, 2.9, 3.5)
  const lens = add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 20), M.black, SCREEN.cx + 0.08, 2.88, 3.32, scene, false)
  lens.rotation.x = Math.PI / 2
  const lensGlow = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), new THREE.MeshBasicMaterial({ color: '#dfeaff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending }))
  lensGlow.position.set(SCREEN.cx + 0.08, 2.88, 3.293)
  lensGlow.rotation.y = Math.PI
  scene.add(lensGlow)
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.008, 10), new THREE.MeshBasicMaterial({ color: '#3ddc6a' }))
  led.position.set(SCREEN.cx - 0.15, 2.9, 3.67)
  scene.add(led)

  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => new THREE.Vector3(SCREEN.cx + (sx * SCREEN.w) / 2, SCREEN.cy + (sy * SCREEN.h) / 2, SCREEN.z + 0.01))
  const apex = new THREE.Vector3(SCREEN.cx + 0.08, 2.88, 3.29)
  const beamPositions = []
  const beamAlong = []
  for (let i = 0; i < 4; i++) {
    const a = corners[i]
    const b = corners[(i + 1) % 4]
    beamPositions.push(...apex.toArray(), ...a.toArray(), ...b.toArray())
    beamAlong.push(0, 1, 1)
  }
  const beamGeo = new THREE.BufferGeometry()
  beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(beamPositions, 3))
  beamGeo.setAttribute('along', new THREE.Float32BufferAttribute(beamAlong, 1))
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { strength: { value: 0 }, tint: { value: new THREE.Color('#cfe0ff') }, time: { value: 0 } },
    vertexShader: 'attribute float along; varying float vAlong; varying vec3 vWorld; void main(){ vAlong = along; vWorld = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float strength; uniform vec3 tint; uniform float time; varying float vAlong; varying vec3 vWorld; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); } void main(){ float dust = 0.82 + 0.18 * sin(vWorld.x * 9.0 + time * 0.7) * sin(vWorld.y * 13.0 - time * 0.5); float a = strength * mix(0.9, 0.16, vAlong) * dust; gl_FragColor = vec4(tint * a, a); }',
  })
  const beam = new THREE.Mesh(beamGeo, beamMat)
  const beamScene = new THREE.Scene()
  beamScene.add(beam, projection)

  const bookColors = ['#efebe0', '#e6e1d4', '#f3f1ea', '#dcd6c6', '#e9e4d6', '#c9d3dc', '#d8c9a8', '#9c5a52', '#5b7396', '#6f8f78', '#b9a36a', '#f0eee6', '#d5d9d2']
  const bookMats = bookColors.map(c => std(c, 0.8))
  const bookGeo = new THREE.BoxGeometry(1, 1, 1)
  const book = (parent, w, h, d, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(bookGeo, pick(bookMats))
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    mesh.rotation.y = ry
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
  }
  const paper = std('#fbfbf6', 0.9)
  const legGeo = new THREE.BoxGeometry(0.03, 0.72, 0.03)
  const deskTop = new RoundedBoxGeometry(0.6, 0.03, 0.42, 2, 0.008)
  const shelfGeo = new THREE.BoxGeometry(0.54, 0.13, 0.36)
  const seatGeo = new RoundedBoxGeometry(0.38, 0.03, 0.37, 2, 0.01)
  const backGeo = new RoundedBoxGeometry(0.37, 0.22, 0.025, 2, 0.01)
  const chairLeg = new THREE.BoxGeometry(0.025, 0.44, 0.025)
  const postGeo = new THREE.BoxGeometry(0.025, 0.46, 0.025)

  function desk(x, z, furnished = true) {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    scene.add(g)
    add(deskTop, M.wood, 0, 0.75, 0, g)
    add(shelfGeo, M.steel, 0, 0.665, 0.01, g)
    for (const [lx, lz] of [[-0.27, -0.18], [0.27, -0.18], [-0.27, 0.18], [0.27, 0.18]]) add(legGeo, M.steel, lx, 0.36, lz, g)
    const cz = 0.5
    add(seatGeo, M.chair, 0, 0.44, cz, g)
    add(backGeo, M.chair, 0, 0.8, cz + 0.19, g)
    for (const [lx, lz] of [[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.16], [0.16, 0.16]]) add(chairLeg, M.steel, lx, 0.22, cz + lz, g)
    for (const lx of [-0.16, 0.16]) add(postGeo, M.steel, lx, 0.67, cz + 0.19, g)
    if (!furnished) return g
    const side = rng() < 0.5 ? -1 : 1
    let y = 0.765
    const count = 3 + Math.floor(rng() * 5)
    for (let i = 0; i < count; i++) {
      const h = 0.01 + rng() * 0.018
      book(g, 0.19 + rng() * 0.03, h, 0.26 + rng() * 0.02, side * 0.18 + (rng() - 0.5) * 0.02, y + h / 2, -0.06 + (rng() - 0.5) * 0.02, (rng() - 0.5) * 0.14)
      y += h
    }
    if (rng() < 0.75) {
      let bx = -side * 0.27
      const n = 5 + Math.floor(rng() * 6)
      for (let i = 0; i < n; i++) {
        const w = 0.016 + rng() * 0.022
        book(g, w, 0.2 + rng() * 0.07, 0.17, bx + (side * w) / 2, 0.765 + 0.12, -0.115, 0)
        bx += side * (w + 0.002)
      }
    }
    if (rng() < 0.8) {
      const sheet = add(new THREE.BoxGeometry(0.21, 0.003, 0.29), paper, -side * 0.06, 0.767, 0.05, g, false)
      sheet.rotation.y = (rng() - 0.5) * 0.3
    }
    if (rng() < 0.45) add(new THREE.CylinderGeometry(0.032, 0.032, 0.19, 14), std(pick(['#cfe6f5', '#f2c1c1', '#d3efd3', '#2b2b2b']), 0.3, { transparent: true, opacity: 0.85 }), -side * 0.24, 0.86, 0.13, g)
    if (rng() < 0.6) {
      box(0.34, 0.26, 0.24, M.crate, side * 0.5, 0.13, 0.32, g)
      let bx = -0.13
      for (let i = 0; i < 7; i++) {
        book(g, 0.03, 0.2 + rng() * 0.06, 0.2, side * 0.5 + bx, 0.26 + 0.07, 0.32, 0)
        bx += 0.04
      }
    }
    return g
  }

  const torsoGeo = new RoundedBoxGeometry(0.4, 0.5, 0.21, 4, 0.085)
  const yokeGeo = new RoundedBoxGeometry(0.43, 0.17, 0.225, 4, 0.08)
  const headGeo = new THREE.SphereGeometry(0.094, 24, 18)
  const hairGeo = new THREE.SphereGeometry(0.104, 24, 18)
  const neckGeo = new THREE.CylinderGeometry(0.042, 0.05, 0.08, 12)
  const armGeo = new THREE.CapsuleGeometry(0.048, 0.24, 4, 10)
  const thighGeo = new THREE.CapsuleGeometry(0.07, 0.3, 4, 10)
  const tailGeo = new THREE.SphereGeometry(0.05, 12, 10)
  const bobGeo = new RoundedBoxGeometry(0.2, 0.17, 0.1, 3, 0.045)
  const students = []

  function student(x, z) {
    const g = new THREE.Group()
    const scale = 0.94 + rng() * 0.1
    g.position.set(x + (rng() - 0.5) * 0.04, 0, z + 0.5 + (rng() - 0.5) * 0.03)
    g.scale.setScalar(scale)
    g.rotation.y = (rng() - 0.5) * 0.16
    scene.add(g)
    const lean = rng() < 0.55 ? 0.2 + rng() * 0.22 : 0.04 + rng() * 0.08
    const upper = new THREE.Group()
    upper.position.set(0, 0.47, 0)
    upper.rotation.x = -lean
    g.add(upper)
    const body = rng() < 0.82 ? M.jacket : M.grey
    add(torsoGeo, body, 0, 0.26, 0, upper)
    add(yokeGeo, body === M.jacket ? M.navy : M.grey, 0, 0.43, 0, upper)
    add(neckGeo, M.skin, 0, 0.55, -0.005, upper)
    const head = new THREE.Group()
    head.position.set(0, 0.67, -0.01)
    head.rotation.x = lean > 0.18 ? -0.25 - rng() * 0.2 : (rng() - 0.5) * 0.12
    head.rotation.y = (rng() - 0.5) * 0.3
    upper.add(head)
    const skull = add(headGeo, M.skin, 0, 0, 0, head)
    skull.scale.set(0.9, 1.08, 1)
    const hairMat = rng() < 0.8 ? M.hair : M.hairBrown
    const hair = add(hairGeo, hairMat, 0, 0.012, 0.02, head)
    hair.scale.set(0.9, 1.1, 0.95)
    const style = rng()
    if (style < 0.3) add(tailGeo, hairMat, 0, -0.03, 0.125, head).scale.set(0.8, 1.9, 0.8)
    else if (style < 0.5) add(bobGeo, hairMat, 0, -0.06, 0.05, head)
    for (const sx of [-1, 1]) {
      const arm = add(armGeo, body === M.jacket ? M.navy : M.grey, sx * 0.22, 0.3, -0.08, upper)
      arm.rotation.x = 0.75 + lean * 0.6
      arm.rotation.z = sx * 0.12
      const fore = add(armGeo, body === M.jacket ? M.navy : M.grey, sx * 0.19, 0.17, -0.27, upper)
      fore.rotation.x = Math.PI / 2 - 0.1 + lean
      fore.rotation.z = -sx * 0.35
      const thigh = add(thighGeo, M.pants, sx * 0.09, 0.5, -0.17, g)
      thigh.rotation.x = Math.PI / 2
    }
    students.push({ group: g, seed: rng() })
  }

  for (const z of DESK_Z) {
    for (const x of DESK_X) {
      desk(x, z)
      if (rng() < 0.94 && !(z > 6.5 && Math.abs(x) < 1)) student(x, z)
      else rng()
    }
  }
  desk(0, 8.75, false)
  const own = new THREE.Group()
  own.position.set(0, 0, 8.75)
  scene.add(own)
  let oy = 0.765
  for (let i = 0; i < 7; i++) {
    const h = 0.016 + rng() * 0.02
    book(own, 0.2, h, 0.27, -0.17, oy + h / 2, -0.05, (rng() - 0.5) * 0.1)
    oy += h
  }
  add(new THREE.BoxGeometry(0.21, 0.003, 0.29), paper, 0.1, 0.767, 0.02, own, false).rotation.y = -0.18

  const hemi = new THREE.HemisphereLight('#dfe7f0', '#8a8f86', 0.6)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight('#dbe6f2', 1)
  sun.position.set(-11, 5.2, 4.4)
  sun.target.position.set(1.2, 0.6, 5.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -7
  sun.shadow.camera.right = 7
  sun.shadow.camera.top = 5
  sun.shadow.camera.bottom = -4
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 26
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.02
  sun.shadow.radius = 9
  scene.add(sun, sun.target)
  const glow = new THREE.RectAreaLight('#ffffff', 0, SCREEN.w, SCREEN.h)
  glow.position.set(SCREEN.cx, SCREEN.cy, SCREEN.z + 0.02)
  glow.lookAt(SCREEN.cx, SCREEN.cy, 5)
  scene.add(glow)
  const fill = new THREE.AmbientLight('#ffffff', 0.05)
  scene.add(fill)

  const smooth = (a, b, x) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)
  }
  const dayColor = new THREE.Color()
  const g2d = rainCanvas.getContext('2d')

  function setProjection(texture) {
    onWhite.map = texture
    onGreen.map = texture
    onWhite.needsUpdate = true
    onGreen.needsUpdate = true
  }

  function update({ t, hour, lamps, studentsK, projector, luminance, color, clockMs, close, board, sign }) {
    const day = smooth(6.2, 7.5, hour) * (1 - smooth(16.6, 18.4, hour))
    const dawn = smooth(6.2, 7.5, hour) * (1 - smooth(7.2, 8.4, hour))
    backdropNight.material.opacity = 1 - day
    backdropDay.material.color.setScalar(0.55 + 0.45 * day)
    dayColor.set('#dbe6f2').lerp(new THREE.Color('#9fb6d8'), dawn)
    sun.color.copy(dayColor)
    sun.intensity = 1.5 * day
    hemi.intensity = 0.06 + 0.62 * day
    hemi.color.set('#dfe7f0').lerp(new THREE.Color('#a9bedb'), dawn)
    fill.intensity = 0.02 + 0.03 * day
    scene.environmentIntensity = 0.06 + 0.3 * day + 0.16 * Math.max(...lamps)
    corridorMat.emissiveIntensity = 0.25 + 0.55 * day + 0.25 * Math.max(...lamps)

    lamps.forEach((on, row) => {
      for (const light of lampLights[row]) light.intensity = on * 2.6
      lampShadows[row].intensity = on * 10
    })
    for (const tube of tubes) tube.material.emissiveIntensity = lamps[tube.row] * 2.4

    for (const s of students) s.group.visible = studentsK > s.seed * 0.999

    const lit = projector * luminance
    beamMat.uniforms.strength.value = projector * (0.004 + 0.05 * luminance) * (1.3 - 0.75 * day)
    beamMat.uniforms.time.value = t
    beamMat.uniforms.tint.value.copy(color).lerp(new THREE.Color('#dfe8ff'), 0.6)
    lensGlow.material.opacity = Math.min(1, projector * (0.25 + 1.4 * luminance))
    led.material.color.set(projector > 0 ? '#3ddc6a' : '#d8452e')
    glow.color.copy(color).lerp(new THREE.Color('#ffffff'), 0.25)
    glow.intensity = lit * 5
    slider.position.x = board * PANEL.w
    const lift = k => 0.36 * k * k
    const leave = Math.min(1, sign * 2)
    const arrive = 1 - Math.min(1, Math.max(0, sign * 2 - 1))
    cardOld.paper.position.y = cardOld.y + lift(leave)
    cardOld.paper.material.opacity = 1 - Math.max(0, leave * 3 - 2)
    cardOld.paper.visible = sign < 0.5
    cardNew.paper.position.y = cardNew.y + lift(arrive)
    cardNew.paper.material.opacity = 1 - Math.max(0, arrive * 3 - 2)
    cardNew.paper.visible = sign >= 0.5
    const edge = -PANEL.w + board * PANEL.w
    onWhite.clippingPlanes[0].constant = edge
    onGreen.clippingPlanes[0].constant = -edge
    const level = projector * (1.5 - 0.5 * close)
    onWhite.color.setScalar(level)
    onGreen.color.setRGB(level * 0.4, level * 0.62, level * 0.5)

    const d = new Date(clockMs + 8 * 3600e3)
    const sec = d.getUTCSeconds() + d.getUTCMilliseconds() / 1000
    const min = d.getUTCMinutes() + sec / 60
    const hr = (d.getUTCHours() % 12) + min / 60
    hands.s.rotation.z = -(Math.floor(sec) / 60) * Math.PI * 2
    hands.m.rotation.z = -(min / 60) * Math.PI * 2
    hands.h.rotation.z = -(hr / 12) * Math.PI * 2
    fans.forEach((rotor, i) => {
      rotor.rotation.y = t * 0.9 + i
    })

    g2d.clearRect(0, 0, 512, 512)
    g2d.fillStyle = `rgba(${Math.round(190 * day + 20)},${Math.round(200 * day + 26)},${Math.round(210 * day + 40)},${0.1 + 0.05 * day})`
    g2d.fillRect(0, 0, 512, 512)
    g2d.lineCap = 'round'
    for (const drop of drops) {
      const y = (drop.y + t * drop.v * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.6 + drop.hold * 20)))) % 560
      g2d.strokeStyle = `rgba(${Math.round(235 * day + 120)},${Math.round(240 * day + 140)},${Math.round(245 * day + 170)},${0.5 * (0.35 + 0.65 * day) + 0.12})`
      g2d.lineWidth = drop.w
      g2d.beginPath()
      g2d.moveTo(drop.x, y - drop.len)
      g2d.lineTo(drop.x + 1.5, y)
      g2d.stroke()
    }
    rainTex.needsUpdate = true
  }

  return { scene, beamScene, setProjection, update }
}
