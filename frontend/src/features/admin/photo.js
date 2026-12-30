const WIDTH = 800
const HEIGHT = 600 // like the pictures in public/images

/**
 * A photo from a phone has several MB. This cuts out its middle, makes it 800 × 600 and gives { base64, url }.
 * Drawing it again also drops what the phone wrote into the file, such as the place where it was taken.
 */
export async function shrinkPhoto(file) {
  const source = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = source
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const g = canvas.getContext('2d')
    g.fillStyle = '#fff' // behind a transparent picture
    g.fillRect(0, 0, WIDTH, HEIGHT)
    const scale = Math.max(WIDTH / (img.naturalWidth || WIDTH), HEIGHT / (img.naturalHeight || HEIGHT))
    const w = (img.naturalWidth || WIDTH) * scale, h = (img.naturalHeight || HEIGHT) * scale
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h)
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85)) // JPEG: Safari cannot write WebP
    if (!blob) throw new Error('no picture')
    const data = await new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = fail; r.readAsDataURL(blob) })
    return { base64: data.slice(data.indexOf(',') + 1), url: URL.createObjectURL(blob) }
  } finally { URL.revokeObjectURL(source) }
}
