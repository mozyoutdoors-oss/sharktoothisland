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
const caliper = require(path.join(OUT, 'shark-tooth-caliper.jscad.js'))
const { booleans } = require('@jscad/modeling')

const STAND_SIZES = [
  { name: 'small', slant: 76, note: 'teeth 2 to 3 in' },
  { name: 'medium', slant: 102, note: 'teeth 3 to 4 in' },
  { name: 'large', slant: 127, note: 'teeth 4 to 5 in' }
]
const BOXES = [
  { name: '3x3', cols: 3, rows: 3, cell: 28, depth: 14, note: '9 cells 28 mm, teeth under 1 in' },
  { name: '5x4', cols: 5, rows: 4, cell: 20, depth: 12, note: '20 cells 20 mm, teeth under 3/4 in' }
]

const parts = []
STAND_SIZES.forEach((s) => {
  const p = Object.assign({}, stand.DEFAULTS, { slant: s.slant })
  parts.push({ file: 'megalodon-tooth-stand-' + s.name + '-base', note: s.note, make: () => stand.main({ slant: s.slant, part: 'base' }) })
  parts.push({ file: 'megalodon-tooth-stand-' + s.name + '-cradle', note: s.note, make: () => stand.main({ slant: s.slant, part: 'cradle' }) })
  // Previews only, no STL: the stand put together, with and without a tooth (sized to the top of the range).
  parts.push({ file: 'megalodon-tooth-stand-' + s.name, previewOnly: true, make: () => stand.main({ slant: s.slant, part: 'assembled' }),
    tooth: () => stand.previewTooth(p, stand.dims(p)) })
})
BOXES.forEach((b) => {
  const p = { cols: b.cols, rows: b.rows, cell: b.cell, depth: b.depth }
  parts.push({ file: 'shark-tooth-box-' + b.name + '-box', note: b.note, make: () => box.main(Object.assign({ part: 'box' }, p)) })
  parts.push({ file: 'shark-tooth-box-' + b.name + '-lid', note: 'lid for ' + b.name, flip: true, make: () => box.main(Object.assign({ part: 'lid' }, p)) })
})

parts.push({ file: 'shark-tooth-caliper-beam', note: 'caliper beam, 6 in', make: () => caliper.main({ part: 'beam' }) })
parts.push({ file: 'shark-tooth-caliper-slider', note: 'caliper slider', make: () => caliper.main({ part: 'slider' }) })
parts.push({ file: 'shark-tooth-caliper', previewOnly: true, make: () => booleans.union(caliper.main({ part: 'assembled', at: 60 })) })

const key = (v) => v.join(',') // vertices are welded, so exact match is right

// Triangles from a geom3. JSCAD polygons are convex, so a fan is enough.
// Vertices are welded to a 0.001 mm grid.
const triangles = (g) => {
  // Weld: points closer than 0.002 mm become one point (plain rounding can split a pair across a rounding boundary).
  const grid = new Map()
  const cell = (n) => Math.floor(n / 0.01)
  const weld = (v) => {
    const [cx, cy, cz] = v.map(cell)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      for (const w of grid.get((cx + i) + ',' + (cy + j) + ',' + (cz + k)) || []) {
        if (Math.abs(w[0] - v[0]) < 0.002 && Math.abs(w[1] - v[1]) < 0.002 && Math.abs(w[2] - v[2]) < 0.002) return w
      }
    }
    const w = v.map((n) => Math.round(n * 10000) / 10000)
    const kk = cx + ',' + cy + ',' + cz
    if (!grid.has(kk)) grid.set(kk, [])
    grid.get(kk).push(w)
    return w
  }
  const tris = []
  ;[].concat(g).flatMap((one) => geometries.geom3.toPolygons(one)).forEach((poly) => {
    const v = poly.vertices.map(weld)
    for (let i = 1; i + 1 < v.length; i++) {
      const t = [v[0], v[i], v[i + 1]]
      if (key(t[0]) !== key(t[1]) && key(t[1]) !== key(t[2]) && key(t[0]) !== key(t[2])) tris.push(t)
    }
  })
  return dropFins(fixTjunctions(tris))
}

// Clean up doubled triangles left by CSG.
const dropFins = (tris) => {
  const seen = new Map()
  tris.forEach((t, i) => {
    const k = t.map(key).sort().join('/')
    if (!seen.has(k)) seen.set(k, [])
    seen.get(k).push(i)
  })
  const drop = new Set()
  // Same three points twice: facing opposite ways is a fin (drop both), same way is a duplicate (drop one).
  const sameWay = (t, u) => { const k = t.map(key), m = u.map(key); const i = m.indexOf(k[0]); return m[(i + 1) % 3] === k[1] }
  seen.forEach((ids) => {
    if (ids.length !== 2) return
    if (sameWay(tris[ids[0]], tris[ids[1]])) drop.add(ids[1])
    else { drop.add(ids[0]); drop.add(ids[1]) }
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
  if (part.previewOnly) {
    renderPNG(path.join(OUT, part.file + '.png'), tris)
    if (part.tooth) renderPNG(path.join(OUT, part.file + '-with-tooth.png'), tris, { extra: triangles(part.tooth()), extraColor: [96, 88, 78] })
    continue
  }
  const [[x0, y0, z0], [x1, y1, z1]] = measurements.measureBoundingBox(g)
  const size = [x1 - x0, y1 - y0, z1 - z0]
  const vol = measurements.measureVolume(g) / 1000
  const open = checkClosed(tris)
  const fits = size[0] <= 220 && size[1] <= 220
  writeSTL(path.join(OUT, part.file + '.stl'), tris)
  // Lids print upside down; show them right side up in the preview.
  const shown = part.flip ? tris.map((t) => t.map(([x, y, z]) => [-x, y, -z])) : tris
  renderPNG(path.join(OUT, part.file + '.png'), shown)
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
  ...STAND_SIZES.flatMap((s) => ['megalodon-tooth-stand-' + s.name + '-base.stl', 'megalodon-tooth-stand-' + s.name + '-cradle.stl']),
  'megalodon-tooth-stand.jscad.js', 'PRINT-NOTES.txt'
]))
writeZip(path.join(OUT, 'sti-shark-tooth-box.zip'), inOut([
  'shark-tooth-box-3x3-box.stl', 'shark-tooth-box-3x3-lid.stl', 'shark-tooth-box-5x4-box.stl', 'shark-tooth-box-5x4-lid.stl',
  'shark-tooth-box.jscad.js', 'PRINT-NOTES.txt'
]))
console.log('zips written')
