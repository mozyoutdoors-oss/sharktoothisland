// Shark tooth box with compartments and a press-fit lid, parametric. SharkToothIsland.org
// License: CC BY-NC 4.0 (see PRINT-NOTES.txt in this folder).
//
// Open this file at https://openjscad.xyz to change the grid and export your own STL,
// or run tools/3d-print/build.js.
//
// The dividers run all the way up to the lid, so small teeth stay in their own cell.
// Cells are numbered on the floor, to match a find log (the free field guide has one).
// The box walls carry the rulers: centimeters on the front wall, inches on the back
// wall. Lay a tooth along one to measure. Rulers on the lid are optional: the fine
// engraving sits on the first layer and can keep it from sticking to the plate.
// The lid's skirt slides over a thin step at the top of the box wall. A pull tab on the
// front edge of the lid gives your thumb something to push up on.
// Box prints open side up, lid prints top face down. No supports.

const { primitives, booleans, extrusions, transforms, expansions, text, geometries, measurements } = require('@jscad/modeling')
const { roundedRectangle, cylinder, rectangle } = primitives
const { union, subtract } = booleans
const { extrudeLinear } = extrusions
const { translate, rotateX, rotateY, rotateZ } = transforms
const { expand } = expansions

const getParameterDefinitions = () => [
  { name: 'part', type: 'choice', values: ['both', 'box', 'lid'], initial: 'both', caption: 'Part' },
  { name: 'cols', type: 'int', initial: 3, min: 1, max: 10, step: 1, caption: 'Columns' },
  { name: 'rows', type: 'int', initial: 3, min: 1, max: 10, step: 1, caption: 'Rows' },
  { name: 'cell', type: 'float', initial: 28, min: 10, max: 120, step: 1, caption: 'Cell size, inside (mm). Teeth under 1 in: 28' },
  { name: 'depth', type: 'float', initial: 14, min: 6, max: 60, step: 1, caption: 'Cell depth (mm)' },
  { name: 'ruler', type: 'checkbox', checked: true, caption: 'Rulers on the box walls' },
  { name: 'lidRuler', type: 'checkbox', checked: false, caption: 'Rulers on the lid too (fine engraving on the first layer)' },
  { name: 'numbers', type: 'checkbox', checked: true, caption: 'Number the cells' },
  { name: 'tab', type: 'checkbox', checked: true, caption: 'Pull tab on the lid' },
  { name: 'fit', type: 'float', initial: 0.15, min: 0, max: 0.6, step: 0.05, caption: 'Lid clearance per side (mm). Raise if too tight' },
  { name: 'title', type: 'text', initial: 'SHARK TEETH', caption: 'Lid title (blank for none)' },
  { name: 'subtitle', type: 'text', initial: 'SHARKTOOTHISLAND.ORG', caption: 'Lid second line (blank for none)' }
]

const DEFAULTS = { part: 'both', cols: 3, rows: 3, cell: 28, depth: 14, ruler: true, lidRuler: false, numbers: true, tab: true, fit: 0.15, title: 'SHARK TEETH', subtitle: 'SHARKTOOTHISLAND.ORG' }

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
  let outlines
  try { outlines = geometries.geom2.toOutlines(g) } catch (e) { return g } // leave odd shapes as they are
  outlines.forEach((outline) => {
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

// Block digits made only of straight bars, like a seven segment display. Square
// shapes cut cleanly, which matters for the many small numbers on the rulers.
const SEGS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }
const digits2D = (str, cx, cy, cap) => {
  const w = Math.round(cap * 0.55 * 20) / 20
  const t = Math.max(0.6, Math.round(cap * 0.16 * 20) / 20)
  const gap = Math.max(0.8, cap * 0.25)
  const bars = []
  const total = str.length * w + (str.length - 1) * gap
  str.split('').forEach((ch, i) => {
    const x0 = i * (w + gap)
    const bar = (x, y, bw, bh) => bars.push(translate([x0 + x + bw / 2, y + bh / 2, 0], rectangle({ size: [bw, bh] })))
    const h2 = cap / 2
    for (const s of SEGS[ch] || '') {
      if (s === 'a') bar(0, cap - t, w, t)
      if (s === 'g') bar(0, h2 - t / 2, w, t)
      if (s === 'd') bar(0, 0, w, t)
      if (s === 'f') bar(0, h2 - t / 2, t, h2 + t / 2)
      if (s === 'b') bar(w - t, h2 - t / 2, t, h2 + t / 2)
      if (s === 'e') bar(0, 0, t, h2 + t / 2)
      if (s === 'c') bar(w - t, 0, t, h2 + t / 2)
    }
  })
  return { shape: translate([cx - total / 2, cy - cap / 2, 0], union(bars)), width: total }
}

// Ruler marks as 2D shapes along the x axis, starting at x = 0 on the line y = 0.
// marks: list of [spacing in mm, tick length]. Ticks grow toward +y, or toward -y
// with down. Numbers go past the long ticks, or beside them (left aligned) with beside.
// Numbers always read upright.
const ENGRAVE_W = 0.6 // narrowest groove a 0.4 mm nozzle leaves clean
const ruler2D = (length, marks, numberEvery, opts = {}) => {
  const sign = opts.down ? -1 : 1
  const shapes = []
  const done = new Set()
  marks.slice().sort((a, b) => b[0] - a[0]).forEach(([step, len]) => {
    for (let i = 0; i * step <= length + 1e-6; i++) {
      const x = Math.round(i * step * 1000) / 1000
      if (done.has(x)) continue
      done.add(x)
      shapes.push(translate([x, sign * len / 2, 0], rectangle({ size: [ENGRAVE_W, len] })))
    }
  })
  const longest = Math.max(...marks.map((m) => m[1]))
  const numY = sign * (opts.beside ? longest - 1.5 : longest + 1.2 + 1.5)
  for (let n = 0; n * numberEvery <= length + 1e-6; n++) {
    const x = n * numberEvery
    if (n === 0 && opts.unit) {
      // Unit name in place of the zero, starting just left of the zero tick.
      const u = textLine(opts.unit, 0, numY, 12, 3)
      if (u) {
        const [[ux0]] = measurements.measureBoundingBox(u.shape)
        shapes.push(translate([-1.5 - ux0, 0, 0], u.shape))
      }
      continue
    }
    const t = digits2D(String(n), 0, numY, 3)
    shapes.push(opts.beside ? translate([x + ENGRAVE_W / 2 + 0.9 + t.width / 2, 0, 0], t.shape) : translate([x, 0, 0], t.shape))
  }
  return union(shapes)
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
  box = subtract(box, union(cells))
  // Cell numbers on the floors, in reading order (back row first, left to right).
  if (p.numbers) {
    const nums = []
    const cap = Math.min(5, p.cell * 0.2)
    for (let c = 0; c < p.cols; c++) {
      for (let r = 0; r < p.rows; r++) {
        const n = (p.rows - 1 - r) * p.cols + c + 1
        const x = -d.W / 2 + d.wall + c * (p.cell + d.div) + 2.5
        const y = -d.D / 2 + d.wall + r * (p.cell + d.div) + 2.5
        const t = digits2D(String(n), 0, 0, cap)
        nums.push(translate([x + t.width / 2, y + cap / 2, 0], t.shape))
      }
    }
    if (nums.length) box = subtract(box, translate([0, 0, d.floor - 0.6], extrudeLinear({ height: 1.2 }, union(nums))))
  }
  // Centimeter scale on the outside of the front wall, below where the lid skirt ends.
  if (p.ruler) {
    const x0 = -d.W / 2 + d.r + 1
    const length = Math.floor(d.W - 2 * (d.r + 1) - 5)
    // Numbers sit beside the long ticks rather than above, so the scale fits a short wall.
    const marks = ruler2D(length, [[10, 4.2], [5, 2.8], [2, 1.8]], 10, { beside: true })
    let cutter = extrudeLinear({ height: 1.2 }, translate([x0, 1.2, 0], marks))
    cutter = rotateX(Math.PI / 2, cutter) // drawn upright on the wall, cut into it
    box = subtract(box, translate([0, -d.D / 2 + 0.6, 0], cutter))
    // Inch scale on the back wall, drawn to read from behind the box.
    const inLen = Math.floor(length / 25.4) * 25.4
    if (inLen > 0) {
      const inMarks = ruler2D(inLen, [[25.4, 4.2], [12.7, 3.0], [6.35, 1.8]], 25.4, { beside: true })
      let back = extrudeLinear({ height: 1.2 }, translate([x0, 1.2, 0], inMarks))
      back = rotateZ(Math.PI, rotateX(Math.PI / 2, back))
      box = subtract(box, translate([0, d.D / 2 - 0.6, 0], back))
    }
  }
  return box
}

// Lid modeled the way it sits on the box (top up), then flipped to print.
const makeLid = (p, d) => {
  // Solid block, then hollow out the skirt from below.
  let lid = extrudeLinear({ height: d.skirtH + d.lidT }, outline(d))
  lid = subtract(lid, translate([0, 0, -1], extrudeLinear({ height: d.skirtH + 1 }, outline(d, -(d.wall - d.rim) + p.fit))))
  // Thumb notch on the front edge of the skirt.
  const notch = translate([0, -d.D / 2, 0], rotateX(Math.PI / 2, cylinder({ radius: 5, height: 20, segments: 32 })))
  lid = subtract(lid, notch)
  // Pull tab: a flat lip that sticks out past the front edge, flush with the top plate.
  // It prints flat on the bed with the rest of the lid, so it needs no support.
  if (p.tab) {
    const tabOut = 9
    const tabW = 26
    lid = union(lid, translate([0, -d.D / 2, d.skirtH], extrudeLinear({ height: d.lidT }, roundedRectangle({ size: [tabW, 2 * tabOut], roundRadius: 4, segments: 24 }))))
  }
  // Engraved text on top.
  const top = d.skirtH + d.lidT
  const depth = 0.6
  const lines = []
  // Rulers along the front edge (inches) and back edge (centimeters), both reading from the front.
  const edge = 2.5
  const x0 = -d.W / 2 + d.r + 2
  const usable = d.W - 2 * (d.r + 2)
  if (p.lidRuler) {
    const inches = Math.floor(usable / 25.4) * 25.4
    lines.push(translate([x0, -d.D / 2 + edge, 0], ruler2D(inches, [[25.4, 5], [12.7, 3.8], [6.35, 2.8], [3.175, 1.8]], 25.4, { unit: 'IN' })))
    const cm = Math.floor(usable / 10) * 10
    lines.push(translate([x0, d.D / 2 - edge, 0], ruler2D(cm, [[10, 5], [5, 2.8], [2, 1.8]], 10, { down: true, unit: 'CM' })))
  }
  const band = p.lidRuler ? d.D - 2 * (edge + 5 + 1.2 + 3 + 3) : d.D - 16
  const t1 = textLine(p.title, 0, 0, d.W - 16, Math.min(12, band * 0.4))
  const t2 = textLine(p.subtitle, 0, 0, d.W - 16, Math.min(6, band * 0.2))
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
