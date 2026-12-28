// Android's AR view: finds the table, and puts the sundae where the customer taps.
import { DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PerspectiveCamera, RingGeometry, Scene, WebGLRenderer } from 'three'
import { makeTableSundae } from './coneScene'

export async function showOnTable(session, sundae, onFound) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  const scene = new Scene(), camera = new PerspectiveCamera(), model = makeTableSundae(sundae)
  const sun = new DirectionalLight('#fffaf0', 2.2); sun.position.set(-0.6, 1.6, 0.8)
  const ring = new Mesh(new RingGeometry(0.045, 0.055, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffffff' }))
  ring.matrixAutoUpdate = false; ring.visible = false; model.visible = false
  scene.add(new HemisphereLight('#ffffff', '#d8c0b0', 1.8), sun, ring, model)

  let hits = null, found = false
  session.addEventListener('end', () => {
    renderer.setAnimationLoop(null); hits?.cancel?.()
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose() })
    renderer.dispose(); renderer.forceContextLoss()
  })
  session.addEventListener('select', () => {
    if (!ring.visible) return
    model.position.setFromMatrixPosition(ring.matrix); model.visible = true // tap again to move it
  })
  renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local')
  // before setSession: started later, the page's own loop would run too and hide the ring
  renderer.setAnimationLoop((_, frame) => {
    if (!frame) return
    const pose = hits && frame.getHitTestResults(hits)[0]?.getPose(renderer.xr.getReferenceSpace())
    ring.visible = !!pose && pose.transform.matrix[5] > 0.7 // flat surfaces only, no walls
    if (ring.visible) { ring.matrix.fromArray(pose.transform.matrix); if (!found) { found = true; onFound() } }
    renderer.render(scene, camera)
  })
  await renderer.xr.setSession(session)
  hits = await session.requestHitTestSource({ space: await session.requestReferenceSpace('viewer') })
}
