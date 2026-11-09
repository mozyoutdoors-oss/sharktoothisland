// Tiny software renderer: shaded 3/4 view of a triangle list, saved as PNG.
// No dependencies beyond Node's zlib.
const fs = require('fs')
const zlib = require('zlib')

const W = 1000, H = 750, SS = 2 // output size, supersampling
const BG = [245, 240, 232] // field-cream, so previews sit flush on the site
const BASE = [214, 196, 160] // sand colored filament
const LIGHT = norm([-0.45, -0.6, 0.66])

function norm (v) { const l = Math.hypot(...v) || 1; return v.map((n) => n / l) }

function crcTable () {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 }
  return t
}
const CRC = crcTable()
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

function renderPNG (file, tris, opts = {}) {
  // opts.extra: more triangles drawn in opts.extraColor (for example a tooth for scale).
  const colors = tris.map(() => BASE)
  if (opts.extra) { tris = tris.concat(opts.extra); opts.extra.forEach(() => colors.push(opts.extraColor || [120, 110, 100])) }
  const yaw = opts.yaw ?? (-35 * Math.PI) / 180
  const pitch = opts.pitch ?? (32 * Math.PI) / 180
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
  // World to view: rotate about z (yaw), then tilt so we look down from the front.
  const view = ([x, y, z]) => {
    const x1 = x * cy - y * sy, y1 = x * sy + y * cy
    return [x1, y1 * sp + z * cp, -y1 * cp + z * sp] // screen x, screen up, depth toward viewer
  }
  const vt = tris.map((t) => t.map(view))
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  vt.forEach((t) => t.forEach(([x, y]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y) }))
  const w = W * SS, h = H * SS
  const scale = Math.min((w * 0.84) / (maxX - minX), (h * 0.84) / (maxY - minY))
  const ox = w / 2 - ((minX + maxX) / 2) * scale, oy = h / 2 + ((minY + maxY) / 2) * scale
  const zbuf = new Float32Array(w * h).fill(-Infinity)
  const col = new Uint8Array(w * h * 3)
  for (let i = 0; i < w * h; i++) col.set(BG, i * 3)

  tris.forEach((t, i) => {
    const [a, b, c] = t
    const n = norm([
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    ])
    const lit = 0.38 + 0.62 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2])
    const rgb = colors[i].map((ch) => Math.min(255, Math.round(ch * lit)))
    const p = vt[i].map(([x, y, z]) => [ox + x * scale, oy - y * scale, z])
    const x0 = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0])))
    const x1 = Math.min(w - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0])))
    const y0 = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1])))
    const y1 = Math.min(h - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1])))
    const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1])
    if (Math.abs(area) < 1e-9) return
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5
        const w0 = ((p[1][0] - px) * (p[2][1] - py) - (p[2][0] - px) * (p[1][1] - py)) / area
        const w1 = ((p[2][0] - px) * (p[0][1] - py) - (p[0][0] - px) * (p[2][1] - py)) / area
        const w2 = 1 - w0 - w1
        if (w0 < 0 || w1 < 0 || w2 < 0) continue
        const z = w0 * p[0][2] + w1 * p[1][2] + w2 * p[2][2]
        const k = y * w + x
        if (z > zbuf[k]) { zbuf[k] = z; col.set(rgb, k * 3) }
      }
    }
  })

  // Downsample and encode.
  const raw = Buffer.alloc((W * 3 + 1) * H)
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0
    for (let x = 0; x < W; x++) {
      for (let ch = 0; ch < 3; ch++) {
        let s = 0
        for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) s += col[((y * SS + dy) * w + x * SS + dx) * 3 + ch]
        raw[y * (W * 3 + 1) + 1 + x * 3 + ch] = Math.round(s / (SS * SS))
      }
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]))
}

module.exports = { renderPNG }
