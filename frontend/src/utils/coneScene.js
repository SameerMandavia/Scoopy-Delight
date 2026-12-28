// The 3D ice cream of the home page, the sundae builder, the flavour pages and the order page. Loaded on its own, after the page is ready (see useCone3D.js).
// Units are those of the home page's flat drawing (0..552 from top to bottom), so both cones line up with the labels.
import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Object3D, PerspectiveCamera, Raycaster, RepeatWrapping, Scene, Shape, SphereGeometry,
  SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const HEIGHT = 552
/** What the camera shows. A little wider than the drawing, so a hat or an umbrella is never cut off. */
const FRAME = { width: 280, top: 0, bottom: HEIGHT }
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

const clamp = (x) => Math.min(1, Math.max(0, x))
const FALL = 0.5 // seconds a scoop or a topping is in the air

/** Many small pieces, each at its own place. `userData.pose(t)`: how they lie t seconds after they started to fall from above. */
function pieces(mesh, places) {
  const o = new Object3D()
  mesh.userData.pose = (t) => {
    places.forEach(({ position, turn, size, wait }, i) => {
      const p = clamp((t - wait) / FALL), hop = clamp((t - wait - FALL) / 0.16)
      o.position.copy(position); o.position.y += 210 * (1 - p * p) + 9 * Math.sin(hop * Math.PI)
      o.quaternion.copy(turn); if (p < 1) o.rotateX((1 - p) * 7)
      o.scale.setScalar(Math.max(0.001, size * clamp(p * 5))); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  mesh.userData.pose(Infinity); mesh.computeBoundingSphere(); mesh.frustumCulled = false
  return mesh
}

function makeSprinkles(r, top) {
  const n = 46, mesh = new InstancedMesh(new CapsuleGeometry(2.1, 9, 4, 8), matte('#fff', 0.35), n), o = new Object3D(), roll = dice(77), c = new Color(), places = []
  for (let i = 0; i < n; i++) {
    const y = 0.2 + roll() * (top - 0.2), a = roll() * Math.PI * 2, d = Math.sqrt(1 - y * y)
    o.position.set(Math.cos(a) * d, y, Math.sin(a) * d).multiplyScalar(r * 1.015); o.lookAt(0, 0, 0); o.rotateZ(roll() * Math.PI)
    places.push({ position: o.position.clone(), turn: o.quaternion.clone(), size: 1, wait: (i / n) * 0.7 }); mesh.setColorAt(i, c.set(SPRINKLES[i % SPRINKLES.length]))
  }
  return pieces(mesh, places)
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

/** The paper sleeve a cone gets for the road. */
function makeSleeve() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d'); g.fillStyle = '#cc3266'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff6ee'
  for (const x of [-128, 0, 128]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 40, 0); g.lineTo(x + 168, 128); g.lineTo(x + 128, 128); g.fill() }
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.wrapS = map.wrapT = RepeatWrapping; map.repeat.set(6, 1); map.anisotropy = 4
  const sleeve = new Mesh(new ConeGeometry(63.5, 171, 72, 1, true).rotateX(Math.PI), new MeshStandardMaterial({ map, roughness: 0.8, side: DoubleSide }))
  sleeve.userData.y = at(464.5)
  return sleeve
}

/** Striped paper cup, for a sundae without a cone. */
function makeCup() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 8
  const g = c.getContext('2d'); g.fillStyle = '#fff6ee'; g.fillRect(0, 0, 128, 8); g.fillStyle = '#cc3266'; g.fillRect(0, 0, 58, 8)
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.wrapS = RepeatWrapping; map.repeat.set(12, 1); map.anisotropy = 4
  const cup = new Group(), rim = new Mesh(new TorusGeometry(90, 4.5, 14, 90).rotateX(Math.PI / 2), matte('#ffffff', 0.6))
  rim.position.y = at(312)
  const wall = new Mesh(new CylinderGeometry(90, 64, 164, 72, 1, true), new MeshStandardMaterial({ map, roughness: 0.75, side: DoubleSide })); wall.position.y = at(394)
  const floor = new Mesh(new CylinderGeometry(64, 64, 3, 48), matte('#fff6ee', 0.8)); floor.position.y = at(475)
  cup.add(wall, rim, floor)
  return cup
}

/** The wooden spoon that comes with a cup. */
function makeSpoon() {
  const spoon = new Group(), wood = matte('#d9a566', 0.75), head = new Mesh(new SphereGeometry(1, 28, 18), wood)
  head.scale.set(15, 23, 4); head.position.y = 88
  spoon.add(new Mesh(new CapsuleGeometry(5, 140, 6, 14), wood), head); spoon.rotation.z = -0.42; spoon.userData.y = at(290)
  spoon.position.set(74, spoon.userData.y, 26)
  return spoon
}

/** Paper confetti for a delivered order. `userData.pose(t)` as in pieces(); it is gone after 3.5 seconds. */
function makeConfetti({ width, top, bottom }) {
  const n = 70, mesh = new InstancedMesh(new BoxGeometry(15, 9, 0.8), matte('#fff', 0.6), n), o = new Object3D(), roll = dice(41), c = new Color()
  const bits = Array.from({ length: n }, (_, i) => { mesh.setColorAt(i, c.set(['#ff5c8a', '#3fc99a', '#ffc83d', '#8e7cf0', '#39a7e0'][i % 5])); return { x: (roll() - 0.5) * width * 0.86, z: (roll() - 0.3) * 160, wait: roll() * 1.1, speed: 260 + roll() * 170, turn: roll() * 6 } })
  mesh.userData.pose = (t) => {
    bits.forEach((b, i) => { const s = Math.max(0, t - b.wait); o.position.set(b.x + Math.sin(s * 4 + b.turn) * 9, at(top - 20) - s * b.speed, b.z); o.rotation.set(s * 5 + b.turn, s * 4, b.turn); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix) })
    mesh.instanceMatrix.needsUpdate = true; mesh.visible = t < 1.1 + (bottom - top + 60) / 260
  }
  mesh.frustumCulled = false; mesh.visible = false
  return mesh
}

function makeCherry() {
  const group = new Group(), stem = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 15, 0), new Vector3(8, 28, 2), new Vector3(27, 41, 5)]), 20, 1.8, 8), matte('#5b8a3c'))
  group.add(new Mesh(new SphereGeometry(17, 32, 24), matte('#d81f3c', 0.18)), stem)
  return group
}

/** The same small piece many times, spread over the upper part of a scoop. */
function scatter(geometry, material, { n, seed, r, low = 0.15, high = 0.92, sink = 1 }) {
  const o = new Object3D(), roll = dice(seed), places = []
  for (let i = 0; i < n; i++) {
    const y = low + roll() * (high - low), a = roll() * Math.PI * 2, d = Math.sqrt(1 - y * y), size = 0.75 + roll() * 0.5
    o.position.set(Math.cos(a) * d, y, Math.sin(a) * d).multiplyScalar(r * sink); o.rotation.set(roll() * 6, roll() * 6, roll() * 6)
    places.push({ position: o.position.clone(), turn: o.quaternion.clone(), size, wait: (i / n) * 0.7 })
  }
  return pieces(new InstancedMesh(geometry, material, n), places)
}

/** Builder toppings, by the ids of config.js, for a scoop with radius r. */
const TOPPINGS = {
  sprinkles: (r) => makeSprinkles(r, 0.95),
  'choco-chips': (r) => scatter(new ConeGeometry(6.5, 9, 14), matte('#3d2117', 0.3), { n: 24, seed: 31, r, sink: 1.03 }),
  nuts: (r) => scatter(new IcosahedronGeometry(6.5, 0), matte('#d59a58', 0.7, { flatShading: true }), { n: 26, seed: 53, r, sink: 1.03 }),
  caramel: (r) => new Mesh(shape(new SphereGeometry(1, 128, 30, 0, Math.PI * 2, 0, 1), (v) => {
    const t = Math.acos(Math.min(1, v.y)), a = Math.atan2(v.z, v.x)
    const reach = 1.02 + 0.3 * Math.max(-0.6, Math.sin(a * 6 + Math.sin(a * 2)) + 0.4 * Math.sin(a * 11 + 1)) // the runny edge
    const thick = r * (1.075 - 0.09 * t ** 6)
    v.set(Math.sin(t * reach) * Math.cos(a), Math.cos(t * reach), Math.sin(t * reach) * Math.sin(a)).multiplyScalar(thick)
  }), matte('#b5651d', 0.16)),
  cream: (r) => {
    const swirl = new Mesh(shape(new ConeGeometry(1, 1, 120, 70), (v) => {
      const h = v.y + 0.5, a = Math.atan2(v.z, v.x), flat = Math.hypot(v.x, v.z) / Math.max(0.001, 1 - h)
      const out = 47 * (1 - h) ** 0.72 * (1 + 0.15 * Math.sin(a * 7 + h * 9)) * (1 + 0.09 * Math.sin(h * 24 + a)) * Math.min(1, flat)
      v.set(Math.cos(a) * out + 5 * h * h, h * 62, Math.sin(a) * out)
    }), matte('#fffaf2', 0.6))
    return swirl
  },
  cherry: makeCherry,
}

const put = (geometry, material, x = 0, y = 0, z = 0) => { const m = new Mesh(geometry, material); m.position.set(x, y, z); return m }
const gold = () => matte('#e9b23c', 0.28, { metalness: 0.35 })
/** A flat shape with some thickness, from a list of corners. */
function plate(points, depth, material) {
  const g = new ExtrudeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 2 }); g.translate(0, 0, -depth / 2)
  return new Mesh(g, material)
}
const starPoints = (r, inner, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, d = i % 2 ? inner : r; return [Math.cos(a) * d, Math.sin(a) * d] })

/** Festival tops for the home cone. 0 is the top of the ice cream; about 55 units fit above it. The flat ones are in ConeTop.jsx. */
const FESTIVAL = {
  summer: () => { // orange slice
    const g = new Group(), disc = (r, d, m) => put(new CylinderGeometry(r, r, d, 48).rotateX(Math.PI / 2), m, 0, 22)
    g.add(disc(30, 7, matte('#f28c1b', 0.5)), disc(27, 8, matte('#fff3d6', 0.7)))
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4, w = 0.33, p = [[0, 0], ...[-1, -0.5, 0, 0.5, 1].map((k) => [Math.cos(a + w * k) * 21, Math.sin(a + w * k) * 21])]; const s = plate(p, 8, matte('#ffab2e', 0.3)); s.position.set(Math.cos(a) * 3, 22 + Math.sin(a) * 3, 0); g.add(s) }
    return g
  },
  diwali: () => { // clay lamp with a flame
    const g = new Group(), clay = matte('#b5532a', 0.8, { side: DoubleSide })
    const bowl = new Mesh(new LatheGeometry([[0, 0], [14, 1], [26, 8], [33, 19], [30, 20], [22, 13], [0, 11]].map(([x, y]) => new Vector2(x, y)), 48), clay)
    const flame = put(shape(new SphereGeometry(8, 24, 20), (v) => { const h = (v.y + 8) / 16; v.y = h * 34; v.x *= 1.25 - h; v.z *= 1.25 - h }), matte('#ffb52e', 0.4, { emissive: '#ff8a00', emissiveIntensity: 0.9 }), 0, 17)
    g.add(bowl, flame, put(new CylinderGeometry(23, 23, 2, 32), matte('#e9b23c', 0.2), 0, 14))
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.add(put(new SphereGeometry(2.4, 10, 8), matte('#fff3d6'), Math.cos(a) * 31, 13.5, Math.sin(a) * 31)) }
    return g
  },
  winter: () => { // bobble hat
    const g = new Group(), wool = shape(new SphereGeometry(50, 96, 40, 0, Math.PI * 2, 0, Math.PI / 2), (v) => { const a = Math.atan2(v.z, v.x); const k = 1 + 0.03 * Math.sin(a * 28); v.x *= k; v.z *= k; v.y *= 0.84 })
    const brim = shape(new TorusGeometry(50, 9, 14, 140).rotateX(Math.PI / 2), (v) => { const a = Math.atan2(v.z, v.x); const k = 1 + 0.02 * Math.sin(a * 40); v.x *= k; v.z *= k })
    g.add(put(wool, matte('#2e6aa8', 0.95, { side: DoubleSide }), 0, -10), put(brim, matte('#eaf3fb', 0.95), 0, -10), put(shape(new IcosahedronGeometry(13, 8), (v) => v.multiplyScalar(1 + 0.12 * lumps(v.x / 4, v.y / 4, v.z / 4, 2))), matte('#ffffff', 0.95), 0, 39))
    return g
  },
  holi: () => { // little heaps of colour
    const g = new Group(), heap = (r, h, color, x, z, y = -4) => g.add(put(shape(new ConeGeometry(r, h, 40, 14), (v) => { const t = Math.min(0.999, (v.y + h / 2) / h), k = (1 + 0.05 * lumps(v.x / 6, v.y / 6, v.z / 6, r)) * ((1 - t ** 2.2) / (1 - t)); v.x *= k; v.z *= k; v.y -= h * 0.12 * t }), matte(color, 1), x, y + h / 2, z))
    heap(23, 48, '#e0348b', 0, -6); heap(19, 32, '#ffc928', 25, 10, -9); heap(19, 32, '#33b56f', -25, 10, -9); heap(17, 26, '#4b7bec', 2, 26, -9); heap(17, 28, '#ff7a29', 4, -30, -9)
    return g
  },
  pongal: () => { // kite
    const g = new Group(), kite = new Group()
    kite.add(plate([[0, 0], [0, 27], [-21, 7]], 1.5, matte('#e8512f', 0.6)), plate([[0, 0], [21, 7], [0, 27]], 1.5, matte('#ffc928', 0.6)), plate([[0, 0], [-21, 7], [0, -21]], 1.5, matte('#ffc928', 0.6)), plate([[0, 0], [0, -21], [21, 7]], 1.5, matte('#5fa83a', 0.6)))
    kite.position.set(6, 26, 0); kite.rotation.z = -0.35
    const tail = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(-1, 6, 0), new Vector3(-16, 1, 8), new Vector3(-30, -3, 18), new Vector3(-42, -18, 26)]), 30, 1.3, 8), matte('#6b4a1e'))
    g.add(kite, tail, put(new CylinderGeometry(1.6, 1.6, 26, 10), matte('#a9763a'), 1, 0))
    return g
  },
  navratri: () => { // two dandiya sticks
    const g = new Group()
    for (const side of [-1, 1]) {
      const stick = new Group(); stick.add(new Mesh(new CylinderGeometry(4, 4, 76, 20), matte(side > 0 ? '#c2185b' : '#0f8a7e', 0.45)))
      for (const y of [-26, -13, 0, 13, 26]) stick.add(put(new CylinderGeometry(4.6, 4.6, 5, 20), gold(), 0, y))
      for (const y of [-38, 38]) stick.add(put(new SphereGeometry(5.6, 18, 14), gold(), 0, y))
      stick.rotation.z = side * 0.85; stick.position.set(0, 21, side * 4.5); g.add(stick)
    }
    return g
  },
  ganesh: () => { // modak, the festival sweet
    const g = new Group(), leaf = matte('#4f9a3a', 0.6)
    g.add(put(shape(new SphereGeometry(1, 120, 60), (v) => { const h = (v.y + 1) / 2, a = Math.atan2(v.z, v.x), out = (h < 0.4 ? Math.sin((h / 0.4) * Math.PI / 2) ** 0.7 : 1 - ((h - 0.4) / 0.6) ** 0.75) * 31 * (1 + 0.07 * Math.sin(a * 13) * clamp(h * 2)); v.set(Math.cos(a) * out, h * 53, Math.sin(a) * out) }), matte('#fff2d4', 0.5), 0, 0))
    for (let i = 0; i < 5; i++) { const l = put(new SphereGeometry(1, 20, 12), leaf); l.scale.set(20, 2, 10); const a = (i * Math.PI * 2) / 5; l.position.set(Math.cos(a) * 30, -1, Math.sin(a) * 30); l.rotation.set(0, -a, -0.35); l.rotation.order = 'YXZ'; g.add(l) }
    return g
  },
  raksha: () => { // rakhi: a flower on a thread
    const g = new Group(), flower = new Group()
    for (const [n, r, size, color, z] of [[12, 17, 6.5, '#d32f5e', 0], [8, 10.5, 5.5, '#ffc928', 3]]) for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = (i * Math.PI * 2) / n; flower.add(put(new SphereGeometry(size, 16, 12), matte(color, 0.5), Math.cos(a) * r, Math.sin(a) * r, s * (2 + z))) }
    for (const s of [1, -1]) flower.add(put(new SphereGeometry(7, 20, 16), gold(), 0, 0, s * 8))
    flower.position.y = 27
    const thread = (s, color, dz) => new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 24, dz), new Vector3(s * 28, 14, dz), new Vector3(s * 50, -6, dz), new Vector3(s * 66, -34, dz)]), 30, 2.2, 8), matte(color, 0.6))
    for (const s of [1, -1]) g.add(thread(s, '#d32f5e', 2), thread(s, '#e9b23c', -2), put(new SphereGeometry(4.5, 14, 12), gold(), s * 50, -5, 0))
    g.add(flower)
    return g
  },
  eid: () => { // crescent and star
    const g = new Group(), outer = [], inner = []
    for (let i = 0; i <= 40; i++) { const a = 0.62 + (i / 40) * (Math.PI * 2 - 1.24); outer.push([Math.cos(a) * 26, Math.sin(a) * 26]) }
    const [ex, ey] = outer[0], cx = 11, r = Math.hypot(ex - cx, ey), from = Math.atan2(ey, ex - cx)
    for (let i = 1; i < 40; i++) { const a = -from - (i / 40) * (Math.PI * 2 - 2 * from); inner.push([cx + Math.cos(a) * r, Math.sin(a) * r]) }
    const moon = plate([...outer, ...inner], 6, gold()); moon.position.set(-4, 26, 0); moon.rotation.z = 0.35
    const star = plate(starPoints(10, 4.4), 5, gold()); star.position.set(12, 34, 0)
    g.add(moon, star)
    return g
  },
  tricolour: () => { // paper windmill in saffron, white and green (not the flag itself: its use in advertising is restricted)
    const g = new Group(), wheel = new Group()
    for (let i = 0; i < 6; i++) { const s = plate([[0, 0], [25, 3], [18, 15]], 1.5, matte(['#ff9933', '#ffffff', '#138808'][i % 3], 0.6)); s.rotation.z = (i * Math.PI) / 3; s.rotation.y = 0.12; wheel.add(s) }
    for (const s of [1, -1]) wheel.add(put(new SphereGeometry(4, 16, 12), matte('#2a3f8f', 0.4), 0, 0, s * 2.5))
    wheel.position.y = 27; g.add(wheel, put(new CylinderGeometry(1.7, 1.7, 30, 10), matte('#a9763a'), 0, 10, -3))
    return g
  },
}

/** What sits on top: a cherry, or something for the season, as on the flat cone. */
function makeTop(season) {
  const top = new Group()
  if (FESTIVAL[season]) { const g = FESTIVAL[season](); g.position.y = at(60); top.add(g); return top }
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
    const cherry = makeCherry(); cherry.position.y = at(46)
    top.add(cherry)
  }
  return top
}

/**
 * Draws the cone inside `box`. `centres` and `radii`: bottom scoop first.
 * Home page: `season` picks the top. Builder: give `toppings` (a list of ids) instead; `colors` may then have 1 to 3 scoops.
 * `vessel`: 'cone' or 'cup'; without it there is only a cone.
 * Order page: also `wrapped` (true or false), and `colors` may be empty: a cone without ice cream.
 * onPick(i): a scoop was tapped. onReady: first picture is there. onFail: too slow or the graphics stopped, go back to the flat cone.
 */
export function createCone(box, { season, toppings, wrapped, vessel, frame = FRAME, colors, centres, radii, onPick, onReady, onFail }) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  const canvas = renderer.domElement
  box.append(canvas)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new Scene(), view = 20, tall = frame.bottom - frame.top
  const camera = new PerspectiveCamera(view, frame.width / tall, 500, 3000)
  camera.position.y = at((frame.top + frame.bottom) / 2)
  camera.position.z = tall / 2 / Math.tan((view / 2) * Math.PI / 180)
  const sun = new DirectionalLight('#fffaf0', 2.3); sun.position.set(-300, 420, 520)
  const rim = new DirectionalLight('#ffd9ec', 0.9); rim.position.set(420, 80, -260)
  scene.add(new HemisphereLight('#ffffff', '#e8b9c8', 1.7), new AmbientLight('#ffffff', 0.35), sun, rim)

  const cone = new Group(), scoops = radii.map((r, i) => makeScoop(r, i + 1))
  scoops.forEach((s, i) => { s.group.position.y = at(centres[i]); s.group.children[0].userData.scoop = i; s.group.children[1].userData.scoop = i; cone.add(s.group) })
  const waffleCone = makeCone(), cup = vessel ? makeCup() : null
  let cupped = vessel === 'cup' ? 1 : 0
  cone.add(waffleCone); if (cup) cone.add(cup)
  cone.rotation.x = 0.05
  const extras = {} // builder toppings: they fall onto the top scoop and move with it
  let chosen = toppings ?? [], count = colors.length
  if (toppings) {
    for (const id in TOPPINGS) { extras[id] = TOPPINGS[id](radii.at(-1)); Object.assign(extras[id].userData, { grown: chosen.includes(id) ? 1 : 0, t: Infinity }) }
  } else { scoops.at(-1).group.add(makeSprinkles(radii.at(-1), season === 'christmas' ? 0.5 : 0.95)); cone.add(makeTop(season)) }
  const crown = () => {
    const r = radii.at(-1), top = scoops[Math.max(0, count - 1)].group
    for (const id in extras) top.add(extras[id])
    if (extras.cream) extras.cream.userData.y = r * 0.8
    if (extras.cherry) extras.cherry.userData.y = chosen.includes('cream') ? r * 0.8 + 66 : r + 9
  }
  crown()
  // fewer scoops: the rest shrinks away and the cone moves to the middle
  const step = centres.length > 1 ? centres[0] - centres[1] : radii[0] * 1.05
  const middle = () => ((radii.length - count) * step) / 2 - (vessel === 'cup' ? 36 : 0) // a cup is shorter than a cone
  scoops.forEach((s, i) => { s.grown = i < count ? 1 : 0; s.t = Infinity; s.landed = true }) // t: seconds since it started to fall
  cone.position.y = middle()
  const sleeve = wrapped === undefined ? null : vessel === 'cup' ? makeSpoon() : makeSleeve(), confetti = sleeve && makeConfetti(frame)
  let party = Infinity
  if (sleeve) { sleeve.userData.grown = wrapped ? 1 : 0; cone.add(sleeve); scene.add(confetti) }
  scene.add(cone)

  const goal = radii.map((_, i) => new Color(colors[i] ?? '#fff')), dark = new Color('#4a2430'), tmp = new Color()
  const paint = (k) => scoops.forEach((s, i) => { s.material.color.lerp(goal[i], k); s.specks.color.copy(tmp.copy(goal[i]).lerp(dark, 0.42)) })
  paint(1)

  const size = () => { const h = box.clientHeight; if (h) renderer.setSize((h * frame.width) / tall, h) }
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
    return ray.intersectObject(cone).find((h) => h.object.userData.scoop < count)?.object.userData.scoop
  }
  const up = (e) => {
    if (!drag) return
    const tapped = !drag.moved; drag = null
    if (tapped) { speed = SPIN; const i = scoopAt(e); if (i !== undefined) onPick(i) }
  }
  const cancel = () => { drag = null }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', cancel)

  /** Moves everything `dt` seconds on, and a step `k` closer to where it should be; settle(1, 0) puts it there at once. */
  const settle = (k, dt) => {
    scoops.forEach((s, i) => {
      if (i < count) {
        s.t += dt; s.grown = clamp(s.t / 0.12)
        const p = clamp(s.t / FALL)
        s.group.position.y = at(centres[i]) + 200 * (1 - p * p)
        if (p === 1 && !s.landed) { s.landed = true; squash[i] = 0.8 }
      } else s.grown += (0 - s.grown) * k
      s.group.visible = s.grown > 0.01
    })
    if (cup) { cupped += ((vessel === 'cup' ? 1 : 0) - cupped) * k; cup.visible = cupped > 0.02; waffleCone.visible = cupped < 0.98; const wide = Math.max(0.001, cupped), rest = Math.max(0.001, 1 - cupped); cup.scale.set(wide, 1, wide); waffleCone.scale.set(rest, 1, rest) }
    if (sleeve) { const d = sleeve.userData; d.grown += ((wrapped ? 1 : 0) - d.grown) * k * 0.5; sleeve.visible = d.grown > 0.01; sleeve.position.y = d.y + (vessel === 'cup' ? 200 : -200) * (1 - d.grown) }
    if (party < 9) { party += dt; confetti.userData.pose(party) }
    cone.position.y += (middle() - cone.position.y) * k
    for (const id in extras) {
      const e = extras[id], d = e.userData, on = chosen.includes(id) && count > 0
      if (on) d.t += dt
      d.grown = on && d.pose ? (d.t > 0 ? 1 : 0) : d.grown + ((on && d.t > 0 ? 1 : 0) - d.grown) * k
      e.visible = d.grown > 0.01; e.scale.setScalar(Math.max(0.001, d.grown))
      if (on && d.pose && d.t < 2) d.pose(d.t)
      if (d.y !== undefined) { const p = clamp(d.t / FALL); d.base = d.base === undefined ? d.y : d.base + (d.y - d.base) * k; e.position.y = d.base + 170 * (1 - p * p) }
    }
  }
  settle(1, 0)

  // draws only while it can be seen
  let tick = 0, before = 0, seen = false, over = false
  const slow = []
  const draw = (now) => {
    tick = requestAnimationFrame(draw)
    const gap = now - before; before = now
    const s = Math.min(0.05, gap / 1000)
    if (slow.length < 60 && slow.push(gap) === 60 && slow.slice(15).sort((a, b) => a - b)[22] > 48) { onFail(); return }
    if (!drag) { speed += (SPIN - speed) * Math.min(1, s * 1.6); cone.rotation.y += speed * s }
    paint(Math.min(1, s * 9))
    settle(Math.min(1, s * 11), s)
    scoops.forEach(({ group, grown }, i) => {
      if (!squash[i]) { group.scale.setScalar(Math.max(0.001, grown)); return }
      squash[i] = Math.max(0, squash[i] - s * 1.8)
      const k = Math.sin((1 - squash[i]) * Math.PI * 3) * squash[i] * 0.2
      group.scale.set(1 + k * 0.6, 1 - k, 1 + k * 0.6).multiplyScalar(Math.max(0.001, grown))
    })
    renderer.render(scene, camera)
  }
  const run = () => {
    const should = seen && !document.hidden && !over
    if (should && !tick) { before = performance.now(); tick = requestAnimationFrame(draw) }
    if (!should && tick) { cancelAnimationFrame(tick); tick = 0 }
  }
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }); watch.observe(box)
  document.addEventListener('visibilitychange', run)
  const lost = (e) => { e.preventDefault(); if (!over) onFail() }
  canvas.addEventListener('webglcontextlost', lost)

  renderer.compileAsync(scene, camera).then(() => { if (!over) { renderer.render(scene, camera); onReady() } }, () => { if (!over) onFail() })

  return {
    setColors: (list) => {
      list.forEach((c, i) => goal[i].set(c))
      for (let i = count; i < list.length; i++) { scoops[i].t = (count - i) * 0.35; scoops[i].landed = false; scoops[i].material.color.copy(goal[i]) } // new scoops fall one after the other
      if (list.length !== count) { count = list.length; crown() }
    },
    setToppings: (ids) => {
      // new toppings wait for the scoop they land on, then come one after the other
      const wait = count ? Math.max(0, FALL - scoops[count - 1].t) : 0
      ids.filter((id) => !chosen.includes(id)).forEach((id, i) => { extras[id].userData.t = -wait - i * 0.3; extras[id].userData.pose?.(0) })
      chosen = ids; crown()
    },
    setVessel: (v) => { vessel = v },
    setWrapped: (on) => { wrapped = on },
    cheer: () => { party = 0; speed = 7; squash.fill(1) },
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

const METRES = 0.0004 // one unit of the drawing: three scoops in a cone are about 20 cm high

/** The same mesh as plain, one-sided meshes with everything worked into the points: phone viewers know neither instances nor two-sided surfaces. */
function plain(mesh, out) {
  const { map, side, color, roughness, metalness, emissive, emissiveIntensity } = mesh.material
  const material = (c) => new MeshStandardMaterial({ map, color: c, roughness, metalness, emissive, emissiveIntensity })
  const baked = (matrix) => mesh.geometry.clone().applyMatrix4(matrix)
  if (mesh.isInstancedMesh) {
    const byColor = new Map(), m = new Matrix4(), c = new Color()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m); m.premultiply(mesh.matrixWorld); c.copy(color); if (mesh.instanceColor) { mesh.getColorAt(i, c); c.multiply(color) }
      const key = c.getHexString(); if (!byColor.has(key)) byColor.set(key, { c: c.clone(), list: [] }); byColor.get(key).list.push(baked(m))
    }
    for (const { c: own, list } of byColor.values()) out.add(new Mesh(mergeGeometries(list), material(own)))
    return
  }
  const g = baked(mesh.matrixWorld), mat = material(color); out.add(new Mesh(g, mat))
  if (side === DoubleSide) { // the inside, turned round
    const back = g.clone(), n = back.attributes.normal, index = back.index ? [...back.index.array] : Array.from({ length: n.count }, (_, i) => i)
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
    back.setIndex(index); out.add(new Mesh(back, mat))
  }
}

/** One finished sundae in real size (metres) that stands on y = 0, for a phone's AR view. A cone gets a wooden stand. */
export function makeTableSundae({ colors, toppings = [], vessel = 'cone' }) {
  const r = 79, group = new Group(), dark = new Color('#4a2430'), cup = vessel === 'cup'
  colors.forEach((c, i) => {
    const s = makeScoop(r, i + 1); s.material.color.set(c); s.specks.color.set(c).lerp(dark, 0.42); s.group.position.y = at(300 - i * 83); group.add(s.group)
    if (i === colors.length - 1) for (const id of toppings) {
      const e = TOPPINGS[id]?.(r); if (!e) continue
      if (id === 'cream') e.position.y = r * 0.8
      if (id === 'cherry') e.position.y = toppings.includes('cream') ? r * 0.8 + 66 : r + 9
      s.group.add(e)
    }
  })
  if (cup) group.add(makeCup(), makeSpoon())
  else group.add(makeCone(), put(new CylinderGeometry(46, 52, 92, 48), matte('#a9713f', 0.7), 0, at(512)), put(new CylinderGeometry(70, 74, 14, 56), matte('#8f5c31', 0.7), 0, at(551)))
  group.scale.setScalar(METRES); group.position.y = -at(cup ? 476.5 : 558) * METRES
  group.updateMatrixWorld(true)
  const out = new Group(); group.traverse((o) => { if (o.isMesh) plain(o, out) })
  return out
}
