// The 3D ice cream on the home page. Loaded on its own, after the page is ready (see HeroCone.jsx).
// Units are those of the flat drawing (0..552 from top to bottom), so both cones line up with the labels.
import {
  AmbientLight, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, PerspectiveCamera, Raycaster, RepeatWrapping, Scene, SphereGeometry,
  SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const HEIGHT = 552
const WIDTH = 280 // a little wider than the drawing, so a hat or an umbrella is never cut off
const at = (y) => HEIGHT / 2 - y
const SPIN = 0.45 // radians a second
const SPRINKLES = ['#ff5c8a', '#3fc99a', '#ffc83d', '#8e7cf0', '#ffffff']

/** The same "random" numbers every time, so the cone always looks the same. */
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const lumps = (x, y, z, s) => Math.sin(x * 5.1 + s) * Math.sin(y * 4.3 + s * 2) * Math.sin(z * 4.7 - s) * 0.6 + Math.sin(x * 13 + y * 9 + s) * Math.sin(z * 14 - y * 6) * 0.3
const matte = (color, roughness = 0.55, more) => new MeshStandardMaterial({ color, roughness, ...more })

/** Moves every point, then smooths the surface (without the seam a normal sphere has). */
function shape(geometry, move) {
  geometry.deleteAttribute('uv'); geometry.deleteAttribute('normal')
  const g = mergeVertices(geometry, 0.01), p = g.attributes.position, v = new Vector3()
  for (let i = 0; i < p.count; i++) { move(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals()
  return g
}

function makeScoop(r, seed) {
  const group = new Group(), material = matte('#fff'), specks = matte('#fff', 0.7), roll = dice(seed * 997 + 13)
  group.add(new Mesh(shape(new IcosahedronGeometry(r, 22), (v) => v.multiplyScalar(1 + 0.045 * lumps(v.x / r, v.y / r, v.z / r, seed))), material))
  // the ragged edge a scoop gets where it was pressed down
  const edge = new Mesh(shape(new TorusGeometry(r * 0.83, r * 0.2, 16, 120).rotateX(Math.PI / 2), (v) => {
    const a = Math.atan2(v.z, v.x), wave = Math.sin(a * 9 + seed) * 0.5 + Math.sin(a * 5 - seed * 2) * 0.5
    const out = 1 + 0.045 * wave
    v.set(v.x * out, v.y * (1 + 0.25 * wave) - r * 0.07 * Math.max(0, wave), v.z * out)
  }), material)
  edge.position.y = -r * 0.42
  group.add(edge)
  const bits = new InstancedMesh(new IcosahedronGeometry(r * 0.05, 1), specks, 34), o = new Object3D()
  for (let i = 0; i < 34; i++) {
    const y = roll() * 1.15 - 0.2, a = roll() * Math.PI * 2, d = Math.sqrt(Math.max(0, 1 - y * y))
    o.position.set(Math.cos(a) * d, y, Math.sin(a) * d).multiplyScalar(r); o.lookAt(0, 0, 0)
    o.scale.set(0.6 + roll(), 0.6 + roll(), 0.5); o.updateMatrix(); bits.setMatrixAt(i, o.matrix)
  }
  group.add(bits)
  return { group, material, specks }
}

function makeSprinkles(r, top) {
  const n = 46, mesh = new InstancedMesh(new CapsuleGeometry(2.1, 9, 4, 8), matte('#fff', 0.35), n), o = new Object3D(), roll = dice(77), c = new Color()
  for (let i = 0; i < n; i++) {
    const y = 0.2 + roll() * (top - 0.2), a = roll() * Math.PI * 2, d = Math.sqrt(1 - y * y)
    o.position.set(Math.cos(a) * d, y, Math.sin(a) * d).multiplyScalar(r * 1.015); o.lookAt(0, 0, 0); o.rotateZ(roll() * Math.PI)
    o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(SPRINKLES[i % SPRINKLES.length]))
  }
  return mesh
}

/** Waffle pattern, used as colour and as relief. */
function waffle(line, back) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = back; g.fillRect(0, 0, 128, 128); g.strokeStyle = line; g.lineWidth = 13
  g.beginPath(); for (const d of [-128, 0, 128]) { g.moveTo(d, 0); g.lineTo(d + 128, 128); g.moveTo(d + 128, 0); g.lineTo(d, 128) } g.stroke()
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(9, 4); t.anisotropy = 4
  return t
}
function makeCone() {
  const map = waffle('#c58232', '#eab469'); map.colorSpace = SRGBColorSpace
  const g = new ConeGeometry(77, 212, 72, 1, true); g.rotateX(Math.PI)
  const cone = new Mesh(g, new MeshStandardMaterial({ map, bumpMap: waffle('#fff', '#000'), bumpScale: 4, roughness: 0.75, side: DoubleSide }))
  cone.position.y = at(442)
  return cone
}

/** What sits on top: a cherry, a Santa hat or an umbrella, as on the flat cone. */
function makeTop(season) {
  const top = new Group()
  if (season === 'christmas') {
    const hat = new Mesh(shape(new ConeGeometry(54, 96, 48, 20), (v) => { const h = (v.y + 48) / 96; v.x += h * h * 46; v.y -= h * h * h * 22 }), matte('#c8283c', 0.8))
    hat.position.y = at(36)
    const fur = new Mesh(shape(new TorusGeometry(54, 11, 14, 90).rotateX(Math.PI / 2), (v) => v.multiplyScalar(1 + 0.03 * Math.sin(v.x * 0.5) * Math.sin(v.z * 0.5))), matte('#ffffff', 0.95))
    fur.position.y = at(80)
    const ball = new Mesh(new SphereGeometry(14, 24, 16), matte('#ffffff', 0.95)); ball.position.set(47, at(12), 0)
    top.add(hat, fur, ball)
  } else if (season === 'rainy') {
    const roof = new Mesh(new SphereGeometry(82, 8, 10, 0, Math.PI * 2, 0, Math.PI / 2.1).toNonIndexed(), matte('#2f9cc4', 0.6, { side: DoubleSide, flatShading: true }))
    roof.scale.y = 0.62; roof.position.y = at(60)
    const stick = new Mesh(new CylinderGeometry(2.6, 2.6, 78, 12), matte('#6b5a7a')); stick.position.y = at(46)
    top.add(roof, stick)
  } else {
    const cherry = new Mesh(new SphereGeometry(17, 32, 24), matte('#d81f3c', 0.18)); cherry.position.y = at(46)
    const stem = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, at(31), 0), new Vector3(8, at(18), 2), new Vector3(27, at(5), 5)]), 20, 1.8, 8), matte('#5b8a3c'))
    top.add(cherry, stem)
  }
  return top
}

/**
 * Draws the cone inside `box`. `centres` and `radii`: bottom scoop first.
 * onPick(i): a scoop was tapped. onReady: first picture is there. onFail: too slow or the graphics stopped, go back to the flat cone.
 */
export function createCone(box, { season, colors, centres, radii, onPick, onReady, onFail }) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  const canvas = renderer.domElement
  box.append(canvas)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new Scene(), view = 20
  const camera = new PerspectiveCamera(view, WIDTH / HEIGHT, 500, 3000)
  camera.position.z = HEIGHT / 2 / Math.tan((view / 2) * Math.PI / 180)
  const sun = new DirectionalLight('#fffaf0', 2.3); sun.position.set(-300, 420, 520)
  const rim = new DirectionalLight('#ffd9ec', 0.9); rim.position.set(420, 80, -260)
  scene.add(new HemisphereLight('#ffffff', '#e8b9c8', 1.7), new AmbientLight('#ffffff', 0.35), sun, rim)

  const cone = new Group(), scoops = radii.map((r, i) => makeScoop(r, i + 1))
  scoops.forEach((s, i) => { s.group.position.y = at(centres[i]); s.group.children[0].userData.scoop = i; s.group.children[1].userData.scoop = i; cone.add(s.group) })
  scoops.at(-1).group.add(makeSprinkles(radii.at(-1), season === 'christmas' ? 0.5 : 0.95))
  cone.add(makeCone(), makeTop(season)); cone.rotation.x = 0.05
  scene.add(cone)

  const goal = colors.map((c) => new Color(c)), dark = new Color('#4a2430'), tmp = new Color()
  const paint = (k) => scoops.forEach((s, i) => { s.material.color.lerp(goal[i], k); s.specks.color.copy(tmp.copy(goal[i]).lerp(dark, 0.42)) })
  paint(1)

  const size = () => { const h = box.clientHeight; if (h) renderer.setSize((h * WIDTH) / HEIGHT, h) }
  const resized = new ResizeObserver(size); resized.observe(box); size()

  // turning: by itself, or with a finger or the mouse (up and down still scrolls the page: touch-action in the CSS)
  const squash = [0, 0, 0]
  let speed = SPIN, drag = null
  const down = (e) => { if (!e.isPrimary || e.button) return; drag = { x: e.clientX, y: e.clientY, last: e.clientX, time: e.timeStamp, moved: false }; canvas.setPointerCapture(e.pointerId) }
  const move = (e) => {
    if (!drag) return
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.moved = true
    const turn = (e.clientX - drag.last) * 0.013
    cone.rotation.y += turn
    speed = Math.max(-9, Math.min(9, (turn / Math.max(8, e.timeStamp - drag.time)) * 1000))
    drag.last = e.clientX; drag.time = e.timeStamp
  }
  const ray = new Raycaster(), point = new Vector2()
  const scoopAt = (e) => {
    const b = canvas.getBoundingClientRect()
    ray.setFromCamera(point.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera)
    return ray.intersectObject(cone).find((h) => h.object.userData.scoop !== undefined)?.object.userData.scoop
  }
  const up = (e) => {
    if (!drag) return
    const tapped = !drag.moved; drag = null
    if (tapped) { speed = SPIN; const i = scoopAt(e); if (i !== undefined) onPick(i) }
  }
  const cancel = () => { drag = null }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', cancel)

  // draws only while it can be seen
  let frame = 0, before = 0, seen = false, over = false
  const slow = []
  const draw = (now) => {
    frame = requestAnimationFrame(draw)
    const gap = now - before; before = now
    const s = Math.min(0.05, gap / 1000)
    if (slow.length < 60 && slow.push(gap) === 60 && slow.slice(15).sort((a, b) => a - b)[22] > 48) { onFail(); return }
    if (!drag) { speed += (SPIN - speed) * Math.min(1, s * 1.6); cone.rotation.y += speed * s }
    paint(Math.min(1, s * 9))
    scoops.forEach(({ group }, i) => {
      if (!squash[i]) return
      squash[i] = Math.max(0, squash[i] - s * 1.8)
      const k = Math.sin((1 - squash[i]) * Math.PI * 3) * squash[i] * 0.2
      group.scale.set(1 + k * 0.6, 1 - k, 1 + k * 0.6)
    })
    renderer.render(scene, camera)
  }
  const run = () => {
    const should = seen && !document.hidden && !over
    if (should && !frame) { before = performance.now(); frame = requestAnimationFrame(draw) }
    if (!should && frame) { cancelAnimationFrame(frame); frame = 0 }
  }
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }); watch.observe(box)
  document.addEventListener('visibilitychange', run)
  const lost = (e) => { e.preventDefault(); if (!over) onFail() }
  canvas.addEventListener('webglcontextlost', lost)

  renderer.compileAsync(scene, camera).then(() => { if (!over) { renderer.render(scene, camera); onReady() } }, () => { if (!over) onFail() })

  return {
    setColors: (list) => list.forEach((c, i) => goal[i].set(c)),
    bounce: (i) => { squash[i] = 1 },
    dispose() {
      over = true; run(); watch.disconnect(); resized.disconnect(); document.removeEventListener('visibilitychange', run)
      scene.traverse((o) => {
        if (o.geometry instanceof BufferGeometry) o.geometry.dispose()
        if (o.material) { o.material.map?.dispose(); o.material.bumpMap?.dispose(); o.material.dispose() }
        if (o.isInstancedMesh) o.dispose()
      })
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove()
    },
  }
}
