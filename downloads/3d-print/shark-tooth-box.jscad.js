// Shark tooth box with compartments and a press-fit lid, parametric. SharkToothIsland.org
// License: CC BY-NC 4.0 (see PRINT-NOTES.txt in this folder).
//
// Open this file at https://openjscad.xyz (drag it onto the page) to change the
// grid with sliders and export your own STL. Or run tools/3d-print/build.js.
//
// The dividers run all the way up to the lid, so small teeth stay in their own cell.
// The lid's skirt slides over a thin step at the top of the box wall.
// Box prints open side up, lid prints top face down. No supports.

const { primitives, booleans, extrusions, transforms, expansions, text, geometries } = require('@jscad/modeling')
const { roundedRectangle, cylinder } = primitives
const { union, subtract } = booleans
const { extrudeLinear } = extrusions
const { translate, rotateX, rotateY } = transforms
const { expand } = expansions

const getParameterDefinitions = () => [
  { name: 'part', type: 'choice', values: ['both', 'box', 'lid'], initial: 'both', caption: 'Part' },
  { name: 'cols', type: 'int', initial: 3, min: 1, max: 10, step: 1, caption: 'Columns' },
  { name: 'rows', type: 'int', initial: 3, min: 1, max: 10, step: 1, caption: 'Rows' },
  { name: 'cell', type: 'float', initial: 28, min: 10, max: 120, step: 1, caption: 'Cell size, inside (mm). Teeth under 1 in: 28' },
  { name: 'depth', type: 'float', initial: 14, min: 6, max: 60, step: 1, caption: 'Cell depth (mm)' },
  { name: 'fit', type: 'float', initial: 0.15, min: 0, max: 0.6, step: 0.05, caption: 'Lid clearance per side (mm). Raise if too tight' },
  { name: 'title', type: 'text', initial: 'SHARK TEETH', caption: 'Lid title (blank for none)' },
  { name: 'subtitle', type: 'text', initial: 'SHARKTOOTHISLAND.ORG', caption: 'Lid second line (blank for none)' }
]

const DEFAULTS = { part: 'both', cols: 3, rows: 3, cell: 28, depth: 14, fit: 0.15, title: 'SHARK TEETH', subtitle: 'SHARKTOOTHISLAND.ORG' }

const dims = (p) => {
  const wall = 3.0 // full wall
  const rim = 1.4 // wall left at the top step, the lid skirt covers the rest
  const div = 1.2 // divider thickness
  const floor = 1.6
  const skirtH = 6
  const lidT = 2.0
  const W = p.cols * p.cell + (p.cols - 1) * div + 2 * wall
  const D = p.rows * p.cell + (p.rows - 1) * div + 2 * wall
  const H = floor + p.depth
  return { wall, rim, div, floor, skirtH, lidT, W, D, H, r: 4 }
}

// Rounded outline of the box, grown (or shrunk, if negative) on every side.
const outline = (d, grow = 0) => roundedRectangle({ size: [d.W + 2 * grow, d.D + 2 * grow], roundRadius: d.r + grow, segments: 48 })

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

const textLine = (str, cx, cy, maxW, maxH) => {
  if (!str) return null
  const probe = text.vectorText({ height: 10, input: str })
  let minX = Infinity, maxX = -Infinity
  probe.forEach((seg) => seg.forEach(([x]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x) }))
  // vectorText capitals stand 1.5 x the height option; work in real letter height.
  const cap = Math.min(maxH, (15 * maxW) / (maxX - minX))
  if (cap < 3) return null
  const h = cap / 1.5
  const segs = text.vectorText({ height: h, input: str })
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  segs.forEach((seg) => seg.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }))
  const stroke = Math.max(0.8, cap * 0.1)
  const shapes = segs.map((seg) => expand({ delta: stroke / 2, corners: 'chamfer' }, geometries.path2.fromPoints({}, seg)))
  return { shape: translate([cx - (x0 + x1) / 2, cy - (y0 + y1) / 2, 0], tidy(union(shapes))), h: cap }
}

const makeBox = (p, d) => {
  // Lower body at full width, upper rim stepped in so the lid skirt can slide over it.
  const stepH = d.skirtH + 0.4
  const inset = -(d.wall - d.rim)
  let box = union(
    extrudeLinear({ height: d.H - stepH }, outline(d)),
    translate([0, 0, d.H - stepH - 1], extrudeLinear({ height: stepH + 1 }, outline(d, inset)))
  )
  const cells = []
  for (let c = 0; c < p.cols; c++) {
    for (let r = 0; r < p.rows; r++) {
      const x = -d.W / 2 + d.wall + p.cell / 2 + c * (p.cell + d.div)
      const y = -d.D / 2 + d.wall + p.cell / 2 + r * (p.cell + d.div)
      cells.push(translate([x, y, d.floor], extrudeLinear({ height: d.H }, roundedRectangle({ size: [p.cell, p.cell], roundRadius: Math.min(3, p.cell / 5), segments: 24 }))))
    }
  }
  return subtract(box, union(cells))
}

// Lid modeled the way it sits on the box (top up), then flipped to print.
const makeLid = (p, d) => {
  // Solid block, then hollow out the skirt from below.
  let lid = extrudeLinear({ height: d.skirtH + d.lidT }, outline(d))
  lid = subtract(lid, translate([0, 0, -1], extrudeLinear({ height: d.skirtH + 1 }, outline(d, -(d.wall - d.rim) + p.fit))))
  // Thumb notch on the front edge of the skirt.
  const notch = translate([0, -d.D / 2, 0], rotateX(Math.PI / 2, cylinder({ radius: 5, height: 20, segments: 32 })))
  lid = subtract(lid, notch)
  // Engraved text on top.
  const top = d.skirtH + d.lidT
  const depth = 0.6
  const lines = []
  const t1 = textLine(p.title, 0, 0, d.W - 16, Math.min(12, d.D * 0.18))
  const t2 = textLine(p.subtitle, 0, 0, d.W - 16, Math.min(6, d.D * 0.08))
  if (t1 && t2) {
    const gap = t1.h * 0.6
    lines.push(translate([0, (t2.h + gap) / 2, 0], t1.shape), translate([0, -(t1.h + gap) / 2, 0], t2.shape))
  } else if (t1 || t2) lines.push((t1 || t2).shape)
  if (lines.length) lid = subtract(lid, translate([0, 0, top - depth], extrudeLinear({ height: depth + 1 }, union(lines))))
  // Flip for printing: top face on the bed.
  return translate([0, 0, top], rotateY(Math.PI, lid))
}

const main = (params) => {
  const p = Object.assign({}, DEFAULTS, params)
  const d = dims(p)
  if (p.part === 'box') return makeBox(p, d)
  if (p.part === 'lid') return makeLid(p, d)
  return [makeBox(p, d), translate([d.W + 10, 0, 0], makeLid(p, d))]
}

module.exports = { main, getParameterDefinitions, dims }
