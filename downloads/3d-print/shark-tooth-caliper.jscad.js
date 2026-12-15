// Shark tooth caliper, parametric. SharkToothIsland.org
// License: CC BY-NC 4.0 (see PRINT-NOTES.txt in this folder).
//
// Open this file at https://openjscad.xyz to change it and export your own STL,
// or run tools/3d-print/build.js.
//
// Measures slant height: the longest straight line from the tooth tip to a root
// corner. Close the jaws on the tooth and read the scale at the slider's left edge.
// Centimeters (to 1 mm) run along the lower edge of the beam, inches (to 1/8 in)
// along the upper edge, both cut into the top face, which prints facing up.
//
// Two parts. The beam prints flat. The slider prints standing on its measuring face.
// Slide it on from the open end of the beam. A thin spring strip inside the slider
// presses on the beam so the reading stays put when you lift it off the tooth.
// No supports.

const { primitives, booleans, extrusions, transforms, expansions, text, geometries, measurements } = require('@jscad/modeling')
const { cuboid, polygon, rectangle } = primitives
const { union, subtract } = booleans
const { extrudeLinear } = extrusions
const { translate, rotateY, rotateZ } = transforms
const { expand } = expansions

const getParameterDefinitions = () => [
  { name: 'part', type: 'choice', values: ['both', 'beam', 'slider', 'assembled'], initial: 'both', caption: 'Part' },
  { name: 'range', type: 'float', initial: 152.4, min: 60, max: 160, step: 1, caption: 'Range (mm). 152.4 = 6 in, fits a 220 mm bed' },
  { name: 'jaw', type: 'float', initial: 45, min: 20, max: 80, step: 1, caption: 'Jaw depth (mm)' },
  { name: 'fit', type: 'float', initial: 0.3, min: 0.1, max: 0.6, step: 0.05, caption: 'Slider clearance per side (mm). Raise if too tight' },
  { name: 'grip', type: 'float', initial: 0.35, min: 0, max: 0.8, step: 0.05, caption: 'Spring press (mm). Raise if the slider moves too easily' },
  { name: 'label', type: 'text', initial: 'SHARKTOOTHISLAND.ORG', caption: 'Text on the beam (blank for none)' },
  { name: 'at', type: 'float', initial: 60, min: 0, max: 160, step: 1, caption: 'Slider position in the assembled preview (mm)' }
]

const DEFAULTS = { part: 'both', range: 152.4, jaw: 45, fit: 0.3, grip: 0.35, label: 'SHARKTOOTHISLAND.ORG', at: 60 }

const dims = (p) => {
  const B = 20 // beam width
  const T = 5 // beam thickness
  const J = 12 // fixed jaw width at the beam
  const tip = 4 // jaw tip width
  const S = 24 // slider length along the beam
  const w = 2.4 // slider wall
  const back = 3.6 // slider back wall, holds the spring strip
  const L = p.range + S + 4 // beam length past the zero
  return { B, T, J, tip, S, w, back, L, c: p.fit, jaw: p.jaw }
}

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


const ENGRAVE = 0.6 // depth of the scale lines

const makeBeam = (p, d) => {
  const bar = translate([d.L / 2, d.B / 2, d.T / 2], cuboid({ size: [d.L, d.B, d.T] }))
  // Fixed jaw: straight measuring face at x = 0, outside edge tapering to the tip.
  const jaw2D = polygon({ points: [[0, d.B], [-d.J, d.B], [-d.J, 0], [-d.tip, -d.jaw], [0, -d.jaw]] })
  let beam = union(bar, extrudeLinear({ height: d.T }, jaw2D))
  const cm = ruler2D(Math.floor(p.range / 10) * 10, [[10, 4.5], [5, 3.2], [1, 2]], 10, { beside: true, unit: 'CM' })
  const inch = ruler2D(Math.floor(p.range / 25.4 + 1e-6) * 25.4, [[25.4, 4.5], [12.7, 3.4], [6.35, 2.6], [3.175, 1.8]], 25.4, { beside: true, down: true, unit: 'IN' })
  const marks = [cm, translate([0, d.B, 0], inch)]
  const lab = textLine(p.label, 0, d.B / 2, Math.min(90, p.range - 40), 4.5)
  if (lab) {
    marks.push(translate([p.range / 2, 0, 0], lab.shape))
  }
  const cut = translate([0, 0, d.T - ENGRAVE], extrudeLinear({ height: 1 }, union(marks)))
  return subtract(beam, cut)
}

// Slider in its working position, measuring face at x = 0.
const makeSliderAssembled = (p, d) => {
  const c = d.c
  const y0 = -c - d.w, y1 = d.B + c + d.back
  const z0 = -c - d.w, z1 = d.T + c + d.w
  const H = z1 - z0
  const outer = translate([d.S / 2, (y0 + y1) / 2, (z0 + z1) / 2], cuboid({ size: [d.S, y1 - y0, H] }))
  const channel = translate([d.S / 2, d.B / 2, d.T / 2], cuboid({ size: [d.S + 2, d.B + 2 * c, d.T + 2 * c] }))
  // Moving jaw: measuring face at x = 0, back edge tapering to the tip.
  const jaw2D = polygon({ points: [[0, -d.jaw], [d.tip, -d.jaw], [d.S, y0 + 0.01], [0, y0 + 0.01]] })
  const jaw = translate([0, 0, z0], extrudeLinear({ height: H }, jaw2D))
  let s = subtract(union(outer, jaw), channel)
  // Spring strip: a slot in the back wall leaves a thin strip, held at both ends,
  // with a bump in the middle that presses on the beam's upper edge.
  const skin = 1.2, gap = 0.8, end = 3
  const slotY = d.B + c + skin + gap / 2
  s = subtract(s, translate([d.S / 2, slotY, d.T / 2], cuboid({ size: [d.S - 2 * end, gap, H + 2] })))
  const bumpW = 4
  const bump = translate([d.S / 2, d.B + c - (c + p.grip) / 2, d.T / 2], cuboid({ size: [bumpW, c + p.grip + 0.02, d.T + 2 * c] }))
  s = union(s, bump)
  // Thumb ridges on top, near the back end.
  const ridges = []
  for (let i = 0; i < 4; i++) ridges.push(translate([d.S - 4 - i * 3, d.B / 2, z1 + 0.4], cuboid({ size: [1.2, d.B * 0.6, 0.8] })))
  return union(s, ...ridges)
}

const toBed = (g) => {
  const [[x0, y0, z0]] = measurements.measureBoundingBox(g)
  return translate([-x0, -y0, -z0], g)
}

// Print pose: standing on the measuring face.
const makeSlider = (p, d) => toBed(rotateY(-Math.PI / 2, makeSliderAssembled(p, d)))

const main = (params) => {
  const p = Object.assign({}, DEFAULTS, params)
  const d = dims(p)
  if (p.part === 'beam') return makeBeam(p, d)
  if (p.part === 'slider') return makeSlider(p, d)
  if (p.part === 'assembled') return [makeBeam(p, d), translate([p.at, 0, 0], makeSliderAssembled(p, d))]
  return [makeBeam(p, d), translate([0, -d.jaw - 30, 0], makeSlider(p, d))]
}

module.exports = { main, getParameterDefinitions, DEFAULTS, dims }
