// Builds the STL files and preview PNGs in downloads/3d-print/ from the
// parametric designs there. Not published (tools/ is excluded in _config.yml).
//
//   cd tools/3d-print && npm i && node build.js
//
// Checks each mesh is closed (every edge shared by exactly two triangles) and
// that every part fits a 220 x 220 mm bed.

const fs = require('fs')
const path = require('path')
const Module = require('module')

// Let the design files in downloads/ find @jscad/modeling installed here.
process.env.NODE_PATH = path.join(__dirname, 'node_modules')
Module._initPaths()

const { geometries, measurements } = require('@jscad/modeling')
const { renderPNG } = require('./render')

const OUT = path.join(__dirname, '..', '..', 'downloads', '3d-print')
const stand = require(path.join(OUT, 'megalodon-tooth-stand.jscad.js'))
const box = require(path.join(OUT, 'shark-tooth-box.jscad.js'))

const parts = [
  { file: 'megalodon-tooth-stand-small', note: 'teeth 2 to 3 in', tooth: { slant: 76 }, make: () => stand.main({ slant: 76 }) },
  { file: 'megalodon-tooth-stand-medium', note: 'teeth 3 to 4 in', tooth: { slant: 102 }, make: () => stand.main({ slant: 102 }) },
  { file: 'megalodon-tooth-stand-large', note: 'teeth 4 to 5 in', tooth: { slant: 127 }, make: () => stand.main({ slant: 127 }) },
  { file: 'shark-tooth-box-3x3-box', note: '9 cells 28 mm, teeth under 1 in', make: () => box.main({ part: 'box', cols: 3, rows: 3, cell: 28, depth: 14 }) },
  { file: 'shark-tooth-box-3x3-lid', note: 'lid for 3x3', flip: true, make: () => box.main({ part: 'lid', cols: 3, rows: 3, cell: 28, depth: 14 }) },
  { file: 'shark-tooth-box-5x4-box', note: '20 cells 20 mm, teeth under 3/4 in', make: () => box.main({ part: 'box', cols: 5, rows: 4, cell: 20, depth: 10 }) },
  { file: 'shark-tooth-box-5x4-lid', note: 'lid for 5x4', flip: true, make: () => box.main({ part: 'lid', cols: 5, rows: 4, cell: 20, depth: 10 }) }
]

const key = (v) => v.map((n) => n.toFixed(3)).join(',')

// Triangles from a geom3. JSCAD polygons are convex, so a fan is enough.
// Vertices are welded to a 0.001 mm grid.
const triangles = (g) => {
  const q = (n) => Math.round(n * 1000) / 1000
  const tris = []
  geometries.geom3.toPolygons(g).forEach((poly) => {
    const v = poly.vertices.map((p) => p.map(q))
    for (let i = 1; i + 1 < v.length; i++) {
      const t = [v[0], v[i], v[i + 1]]
      if (key(t[0]) !== key(t[1]) && key(t[1]) !== key(t[2]) && key(t[0]) !== key(t[2])) tris.push(t)
    }
  })
  return dropFins(fixTjunctions(tris))
}

// Remove zero-thickness fins: pairs of triangles on the same three points facing opposite ways.
const dropFins = (tris) => {
  const seen = new Map()
  tris.forEach((t, i) => {
    const k = t.map(key).sort().join('/')
    if (!seen.has(k)) seen.set(k, [])
    seen.get(k).push(i)
  })
  const drop = new Set()
  seen.forEach((ids) => {
    if (ids.length === 2) { drop.add(ids[0]); drop.add(ids[1]) }
  })
  return tris.filter((t, i) => !drop.has(i))
}

// CSG leaves T-junctions: a vertex of one face sitting in the middle of a
// neighbour's edge. Split the neighbour's triangle at that vertex so every
// edge is shared by exactly two triangles.
const fixTjunctions = (tris) => {
  for (let pass = 0; pass < 20; pass++) {
    const count = new Map()
    const ek = (a, b) => { const ka = key(a), kb = key(b); return ka < kb ? ka + '|' + kb : kb + '|' + ka }
    tris.forEach((t) => { for (let i = 0; i < 3; i++) { const k = ek(t[i], t[(i + 1) % 3]); count.set(k, (count.get(k) || 0) + 1) } })
    const openVerts = new Map()
    tris.forEach((t) => { for (let i = 0; i < 3; i++) { if (count.get(ek(t[i], t[(i + 1) % 3])) === 1) { openVerts.set(key(t[i]), t[i]); openVerts.set(key(t[(i + 1) % 3]), t[(i + 1) % 3]) } } })
    if (!openVerts.size) return tris
    const verts = [...openVerts.values()]
    let changed = 0
    const out = []
    tris.forEach((t) => {
      for (let i = 0; i < 3; i++) {
        const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3]
        if (count.get(ek(a, b)) !== 1) continue
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
        const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2
        const on = []
        verts.forEach((p) => {
          const s = ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / len2
          if (s <= 1e-6 || s >= 1 - 1e-6) return
          const d = Math.hypot(a[0] + ab[0] * s - p[0], a[1] + ab[1] * s - p[1], a[2] + ab[2] * s - p[2])
          if (d < 0.003) on.push([s, p])
        })
        if (!on.length) continue
        on.sort((x, y) => x[0] - y[0])
        const chain = [a, ...on.map((x) => x[1]), b]
        for (let j = 0; j + 1 < chain.length; j++) out.push([chain[j], chain[j + 1], c])
        changed++
        return
      }
      out.push(t)
    })
    tris = out
    if (!changed) return tris
  }
  return tris
}

const checkClosed = (tris) => {
  const edges = new Map()
  tris.forEach((t) => {
    for (let i = 0; i < 3; i++) {
      const a = key(t[i]), b = key(t[(i + 1) % 3])
      const k = a < b ? a + '|' + b : b + '|' + a
      edges.set(k, (edges.get(k) || 0) + 1)
    }
  })
  let bad = 0
  edges.forEach((n) => { if (n !== 2) bad++ })
  return bad
}

const writeSTL = (file, tris) => {
  const buf = Buffer.alloc(84 + tris.length * 50)
  buf.write('SharkToothIsland.org CC BY-NC 4.0', 0, 'ascii')
  buf.writeUInt32LE(tris.length, 80)
  let o = 84
  tris.forEach(([a, b, c]) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const len = Math.hypot(...n) || 1
    ;[n[0] / len, n[1] / len, n[2] / len, ...a, ...b, ...c].forEach((f) => { buf.writeFloatLE(f, o); o += 4 })
    o += 2
  })
  fs.writeFileSync(file, buf)
}

const summary = []
for (const part of parts) {
  const g = part.make()
  const tris = triangles(g)
  const [[x0, y0, z0], [x1, y1, z1]] = measurements.measureBoundingBox(g)
  const size = [x1 - x0, y1 - y0, z1 - z0]
  const vol = measurements.measureVolume(g) / 1000
  const open = checkClosed(tris)
  const fits = size[0] <= 220 && size[1] <= 220
  writeSTL(path.join(OUT, part.file + '.stl'), tris)
  // Lids print upside down; show them right side up in the preview.
  const shown = part.flip ? tris.map((t) => t.map(([x, y, z]) => [-x, y, -z])) : tris
  renderPNG(path.join(OUT, part.file + '.png'), shown)
  if (part.tooth) {
    // Second preview with a rough tooth in place, to show how it sits.
    const p = Object.assign({}, stand.DEFAULTS, part.tooth)
    const toothTris = triangles(stand.previewTooth(p, stand.dims(p)))
    renderPNG(path.join(OUT, part.file + '-with-tooth.png'), tris, { extra: toothTris, extraColor: [96, 88, 78] })
  }
  const line = `${part.file}: ${size.map((n) => n.toFixed(1)).join(' x ')} mm, ${vol.toFixed(1)} cm3, ${tris.length} triangles, ` +
    `${open ? open + ' OPEN EDGES' : 'closed'}, ${fits ? 'fits 220 bed' : 'TOO BIG'}, min z ${z0.toFixed(2)} (${part.note})`
  console.log(line)
  summary.push(line)
}
fs.writeFileSync(path.join(__dirname, 'last-build.txt'), summary.join('\n') + '\n')

// One zip per item for the download buttons: STLs, source, and print notes.
const { writeZip } = require('./zip')
const inOut = (names) => names.map((n) => path.join(OUT, n))
writeZip(path.join(OUT, 'sti-megalodon-tooth-stand.zip'), inOut([
  'megalodon-tooth-stand-small.stl', 'megalodon-tooth-stand-medium.stl', 'megalodon-tooth-stand-large.stl',
  'megalodon-tooth-stand.jscad.js', 'PRINT-NOTES.txt'
]))
writeZip(path.join(OUT, 'sti-shark-tooth-box.zip'), inOut([
  'shark-tooth-box-3x3-box.stl', 'shark-tooth-box-3x3-lid.stl', 'shark-tooth-box-5x4-box.stl', 'shark-tooth-box-5x4-lid.stl',
  'shark-tooth-box.jscad.js', 'PRINT-NOTES.txt'
]))
console.log('zips written')
