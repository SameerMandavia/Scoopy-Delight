/**
 * "See it on your table". iPhone and iPad: Apple's own viewer (Quick Look) opens a model file that is made here, on the phone.
 * Android: Chrome's AR (WebXR). Nothing is uploaded, and the page never gets the camera picture.
 */

/** iPads say they are a Mac, but a Mac has no touch screen. */
const isApplePhone = (nav) => /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)

/** 'ios' or 'android': this browser can do it. 'safari': an iPhone or iPad, but another browser (Chrome, WhatsApp…): only Safari can. Or null. */
export async function arKind(nav = navigator, link = document.createElement('a')) {
  if (link.relList?.supports?.('ar')) return 'ios'
  if (isApplePhone(nav)) return 'safari'
  try { return (await nav.xr?.isSessionSupported('immersive-ar')) ? 'android' : null } catch { return null }
}

/** The model as a USDZ file. */
export async function usdz(sundae) {
  const [{ makeTableSundae }, { USDZExporter }] = await Promise.all([import('./coneScene'), import('three/examples/jsm/exporters/USDZExporter.js')])
  const bytes = await new USDZExporter().parseAsync(makeTableSundae(sundae), { quickLookCompatible: true })
  return new Blob([bytes], { type: 'model/vnd.usdz+zip' })
}

async function openIos(sundae) {
  const url = URL.createObjectURL(await usdz(sundae)), link = document.createElement('a')
  // Safari opens the viewer only for a link with a picture in it
  link.rel = 'ar'; link.href = url; link.download = 'sundae.usdz'; link.append(document.createElement('img')); link.style.display = 'none'
  document.body.append(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

async function openAndroid(sundae, texts) {
  // the words and the close button on top of the camera picture
  const ui = document.createElement('div'), hint = document.createElement('p'), close = document.createElement('button')
  ui.className = 'ar-ui'; hint.textContent = texts.find; hint.setAttribute('role', 'status'); close.type = 'button'; close.className = 'btn btn-scoop'; close.textContent = texts.close
  ui.append(hint, close); document.body.append(ui)
  let session
  try {
    // ask first and load later: the browser allows it only right after the tap
    session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: ui } })
    close.addEventListener('click', () => session.end()); close.addEventListener('beforexrselect', (e) => e.preventDefault())
    session.addEventListener('end', () => ui.remove())
    const { showOnTable } = await import('./arScene')
    await showOnTable(session, sundae, () => { hint.textContent = texts.move })
  } catch (e) { ui.remove(); session?.end().catch(() => {}); throw e }
}

export const openAr = (kind, sundae, texts) => (kind === 'ios' ? openIos(sundae) : openAndroid(sundae, texts))
