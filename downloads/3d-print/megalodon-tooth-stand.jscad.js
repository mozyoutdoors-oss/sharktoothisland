// Megalodon tooth stand, parametric. SharkToothIsland.org
// License: CC BY-NC 4.0 (see PRINT-NOTES.txt in this folder).
//
// Open this file at https://openjscad.xyz (drag it onto the page) to change the
// size with sliders and export your own STL. Or run tools/3d-print/build.js.
//
// The tooth stands root down in a slot, leaning back on a rest.
// Prints flat on its base with no supports.

const { primitives, booleans, extrusions, transforms, expansions, text, geometries } = require('@jscad/modeling')
const { roundedRectangle, cuboid } = primitives
const { union, subtract } = booleans
const { extrudeLinear } = extrusions
const { translate, rotateX } = transforms
const { expand } = expansions

const getParameterDefinitions = () => [
  { name: 'slant', type: 'float', initial: 102, min: 40, max: 180, step: 1, caption: 'Largest tooth slant height (mm). 1 in = 25.4 mm' },
  { name: 'thick', type: 'float', initial: 0, min: 0, max: 40, step: 0.5, caption: 'Root thickness (mm), 0 = estimate from slant height' },
  { name: 'lean', type: 'float', initial: 15, min: 5, max: 30, step: 1, caption: 'Lean back angle (degrees)' },
  { name: 'label', type: 'text', initial: 'SHARKTOOTH|ISLAND.ORG', caption: 'Label on the front, | starts a new line (blank for none)' }
]

// Proportions from typical megalodon teeth: width about 0.8 x slant height,
// root thickness about 0.17 x slant height at the large end.
const dims = (p) => {
  const slant = p.slant
  const toothW = 0.8 * slant
  const thick = p.thick > 0 ? p.thick : 0.17 * slant
  const slot = thick + 2 // clearance
  const baseH = 6
  const lipH = Math.max(5, 0.07 * slant)
  const lipT = 4
  const apron = 16 // flat strip in front of the lip, carries the label
  const restT = 5
  const restH = 0.5 * slant
  const restW = Math.max(30, 0.6 * toothW)
  const W = Math.max(56, 0.8 * toothW)
  const lean = (p.lean * Math.PI) / 180
  const restBack = restH * Math.sin(lean) + restT / Math.cos(lean)
  const D = apron + lipT + slot + restBack + 6
  return { slant, toothW, thick, slot, baseH, lipH, lipT, apron, restT, restH, restW, W, D, lean }
}

// Round text outlines to a 0.01 mm grid and drop tiny edges and slivers so the engraving cuts cleanly.
const tidy = (g) => {
  const sides = []
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.02
  geometries.geom2.toOutlines(g).forEach((outline) => {
    const pts = []
    outline.forEach(([x, y]) => {
      const p = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]
      if (!pts.length || far(p, pts[pts.length - 1])) pts.push(p)
    })
    while (pts.length > 2 && !far(pts[0], pts[pts.length - 1])) pts.pop()
    let area = 0
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1] })
    if (pts.length < 3 || Math.abs(area / 2) < 0.4) return // slivers too small to print
    for (let i = 0; i < pts.length; i++) sides.push([pts[i], pts[(i + 1) % pts.length]])
  })
  return geometries.geom2.create(sides)
}

// Engraved single-stroke label, centered at (cx, cy). "|" starts a new line.
// Each line is sized to fit maxW; lines smaller than 3 mm are dropped.
const label2D = (str, cx, cy, maxW, maxH) => {
  const lines = (str || '').split('|').map((s) => s.trim()).filter(Boolean)
  if (!lines.length) return null
  const widthAt10 = (s) => {
    let a = Infinity, b = -Infinity
    text.vectorText({ height: 10, input: s }).forEach((seg) => seg.forEach(([x]) => { a = Math.min(a, x); b = Math.max(b, x) }))
    return b - a
  }
  const gapK = 0.5
  // vectorText capitals stand 1.5 x the height option; work in real letter height.
  const capFit = maxH / (lines.length + (lines.length - 1) * gapK)
  const cap = Math.min(capFit, ...lines.map((s) => (15 * maxW) / widthAt10(s)))
  if (cap < 3) return null // too small to print cleanly
  const h = cap / 1.5
  const stroke = Math.max(0.7, cap * 0.11)
  const pitch = cap * (1 + gapK)
  const shapes = []
  lines.forEach((s, i) => {
    const segs = text.vectorText({ height: h, input: s })
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    segs.forEach((seg) => seg.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }))
    const lineY = cy + ((lines.length - 1) / 2 - i) * pitch
    segs.forEach((seg) => shapes.push(translate([cx - (x0 + x1) / 2, lineY - (y0 + y1) / 2, 0],
      expand({ delta: stroke / 2, corners: 'chamfer' }, geometries.path2.fromPoints({}, seg)))))
  })
  return tidy(union(shapes))
}

const main = (params) => {
  const p = Object.assign({ slant: 102, thick: 0, lean: 15, label: 'SHARKTOOTH|ISLAND.ORG' }, params)
  const d = dims(p)
  // Front edge of the base is at y = 0, the stand grows toward +y. Width is centered on x = 0.
  const base = translate([0, d.D / 2, 0], extrudeLinear({ height: d.baseH }, roundedRectangle({ size: [d.W, d.D], roundRadius: 4, segments: 32 })))

  const lipY = d.apron
  const lip = translate([0, lipY + d.lipT / 2, d.baseH + d.lipH / 2 - 1], cuboid({ size: [d.restW, d.lipT, d.lipH + 2] }))

  // Rest: a slab with rounded top corners, leaning back.
  const slabLen = d.restH + 10 // extra length sinks into the base
  const slab2D = roundedRectangle({ size: [d.restW, slabLen], roundRadius: Math.min(10, d.restW / 4), segments: 32 })
  let rest = extrudeLinear({ height: d.restT }, translate([0, slabLen / 2, 0], slab2D)) // in XY, thickness along +z
  rest = rotateX(Math.PI / 2, rest) // now height along +z, thickness along -y
  rest = translate([0, d.restT, 0], rest) // thickness spans y 0..restT, front face at y = 0
  rest = rotateX(-d.lean, rest) // lean the top back toward +y
  const restY = lipY + d.lipT + d.slot
  rest = translate([0, restY, d.baseH - 10 * Math.cos(d.lean)], rest)
  // Trim the part of the rest that pokes below the bed.
  rest = subtract(rest, translate([0, restY, -50], cuboid({ size: [d.W * 2, d.D * 4, 100] })))

  // Engrave the label into the plain base first, then add the lip and rest.
  let plate = base
  const lbl = label2D(p.label, 0, d.apron / 2, d.W - 12, d.apron - 5)
  if (lbl) {
    const depth = 0.6
    plate = subtract(base, translate([0, 0, d.baseH - depth], extrudeLinear({ height: depth + 1 }, lbl)))
  }
  return union(plate, lip, rest)
}

module.exports = { main, getParameterDefinitions, dims }
