// Megalodon tooth stand, parametric. SharkToothIsland.org
// License: CC BY-NC 4.0 (see PRINT-NOTES.txt in this folder).
//
// Open this file at https://openjscad.xyz (drag it onto the page) to change the
// size with sliders and export your own STL. Or run tools/3d-print/build.js.
//
// The tooth stands tip down. The tip sits in a shallow dish in the base and the
// tooth leans back against a Y-shaped cradle on a short post. The website is cut
// into the sloped front of the base. One piece, prints standing up, no supports.

const { primitives, booleans, extrusions, transforms, expansions, text, geometries, hulls } = require('@jscad/modeling')
const { roundedRectangle, rectangle, cuboid, sphere, polygon } = primitives
const { union, subtract } = booleans
const { extrudeLinear } = extrusions
const { translate, rotateX, transform } = transforms
const { expand } = expansions

const getParameterDefinitions = () => [
  { name: 'slant', type: 'float', initial: 102, min: 40, max: 180, step: 1, caption: 'Largest tooth slant height (mm). 1 in = 25.4 mm' },
  { name: 'lean', type: 'float', initial: 10, min: 4, max: 20, step: 1, caption: 'Lean back angle (degrees)' },
  { name: 'cradle', type: 'float', initial: 0.55, min: 0.35, max: 0.8, step: 0.05, caption: 'Cradle height, as a share of slant height' },
  { name: 'label', type: 'text', initial: 'SHARKTOOTHISLAND.ORG', caption: 'Label on the front (blank for none)' }
]

const DEFAULTS = { slant: 102, lean: 10, cradle: 0.55, label: 'SHARKTOOTHISLAND.ORG' }

// Proportions from typical megalodon teeth: width about 0.8 x slant height,
// thickness about 0.15 x slant height where the cradle touches.
const dims = (p) => {
  const slant = p.slant
  const toothW = 0.8 * slant
  const toothT = 0.15 * slant
  const lean = (p.lean * Math.PI) / 180
  const baseH = 8 + 0.04 * slant // base height
  const bevel = baseH - 3 // sloped front face, 45 degrees
  const dishR = Math.max(4, 0.05 * slant) // dish for the tip
  const dishD = 2.5
  const h = p.cradle * slant // cradle tips above the base top
  const span = 0.3 * toothW // half the distance between cradle tips
  const armRise = span * Math.tan((50 * Math.PI) / 180) // arms rise at 50 degrees, printable
  const hj = Math.max(8, h - armRise) // where the arms leave the post
  const postW = Math.max(8, 0.08 * slant)
  const armW = Math.max(6, 0.06 * slant)
  const forkT = Math.max(6, 0.07 * slant) // front to back thickness of post and arms
  // Tip sits in front of the cradle so the tooth leans back onto it.
  const tipOff = h * Math.tan(lean) + toothT / 2
  const tipY = bevel + dishR + 4
  const forkY = tipY + tipOff // front face of the post
  const braceL = 0.35 * hj
  const D = forkY + forkT + braceL + 4
  const W = Math.max(68, 0.85 * toothW) // 68 mm leaves room for the website label
  return { slant, toothW, toothT, lean, baseH, bevel, dishR, dishD, h, span, hj, postW, armW, forkT, tipY, forkY, braceL, D, W }
}

// Map a 2D shape drawn in (y, z) and extruded along x, centered on x = 0.
// A cyclic swap of axes, so faces keep their outward direction.
const YZ = [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1]
const sideProfile = (shape2D, width) => translate([-width / 2, 0, 0], transform(YZ, extrudeLinear({ height: width }, shape2D)))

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

// One line of single-stroke text centered on the origin, fitted to maxW x maxH.
const label2D = (str, maxW, maxH) => {
  if (!str) return null
  let a = Infinity, b = -Infinity
  text.vectorText({ height: 10, input: str }).forEach((seg) => seg.forEach(([x]) => { a = Math.min(a, x); b = Math.max(b, x) }))
  // vectorText capitals stand 1.5 x the height option; work in real letter height.
  const cap = Math.min(maxH, (15 * maxW) / (b - a))
  if (cap < 3) return null // too small to print cleanly
  const segs = text.vectorText({ height: cap / 1.5, input: str })
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  segs.forEach((seg) => seg.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }))
  const stroke = Math.max(0.7, cap * 0.12)
  const shapes = segs.map((seg) => translate([-(x0 + x1) / 2, -(y0 + y1) / 2, 0],
    expand({ delta: stroke / 2, corners: 'chamfer' }, geometries.path2.fromPoints({}, seg))))
  return tidy(union(shapes))
}

const makeBase = (p, d) => {
  // Front edge at y = 0, back toward +y, centered on x = 0.
  let base = translate([0, d.D / 2, 0], extrudeLinear({ height: d.baseH }, roundedRectangle({ size: [d.W, d.D], roundRadius: 5, segments: 32 })))
  // 45 degree slope across the front top edge.
  const cut = polygon({ points: [[-1, d.baseH - d.bevel - 1], [d.bevel, d.baseH], [d.bevel, d.baseH + 5], [-1, d.baseH + 5]] })
  base = subtract(base, sideProfile(cut, d.W + 2))
  // Dish for the tooth tip.
  const r = (d.dishR * d.dishR + d.dishD * d.dishD) / (2 * d.dishD) // sphere radius giving that dish
  base = subtract(base, translate([0, d.tipY, d.baseH + r - d.dishD], sphere({ radius: r, segments: 48 })))
  // Website cut into the slope.
  const face = d.bevel * Math.SQRT2
  const lbl = label2D(p.label, d.W - 14, face - 3.5)
  if (lbl) {
    const depth = 0.6
    let cutter = translate([0, 0, -depth], extrudeLinear({ height: depth + 2 }, lbl))
    cutter = rotateX(Math.PI / 4, cutter) // lay it on the slope, letters reading upward
    base = subtract(base, translate([0, d.bevel / 2, d.baseH - d.bevel / 2], cutter))
  }
  return base
}

const makeCradle = (p, d) => {
  // Drawn flat in (x, height), then stood up and given its front to back thickness.
  const arms = expand({ delta: d.armW / 2, corners: 'round', segments: 32 },
    geometries.path2.fromPoints({}, [[-d.span, d.h], [0, d.hj], [d.span, d.h]]))
  const post = translate([0, (d.hj - 1) / 2, 0], rectangle({ size: [d.postW, d.hj + 1] }))
  let fork = extrudeLinear({ height: d.forkT }, union(arms, post))
  fork = rotateX(Math.PI / 2, fork) // height now along +z, thickness along -y
  fork = translate([0, d.forkY + d.forkT, d.baseH - 1], fork)
  // Brace behind the post, 45 degrees, so it prints without support and stays stiff.
  const braceH = d.braceL
  const brace = sideProfile(polygon({ points: [
    [d.forkY + d.forkT - 1, d.baseH - 1], [d.forkY + d.forkT + d.braceL, d.baseH - 1], [d.forkY + d.forkT - 1, d.baseH + braceH]
  ] }), d.postW)
  return union(fork, brace)
}

// A rough tooth shape for preview images only (not part of the print).
const previewTooth = (p, d) => {
  const s = d.slant
  const w = d.toothW
  const outline = polygon({ points: [
    [0, 0], [w * 0.36, s * 0.62], [w * 0.5, s * 0.78], [w * 0.42, s * 0.95], [w * 0.15, s * 0.9], [0, s * 0.83],
    [-w * 0.15, s * 0.9], [-w * 0.42, s * 0.95], [-w * 0.5, s * 0.78], [-w * 0.36, s * 0.62]
  ] })
  let tooth = extrudeLinear({ height: d.toothT }, outline)
  tooth = rotateX(Math.PI / 2, tooth) // stands up, thickness along -y
  tooth = translate([0, d.toothT / 2, 0], tooth) // centered on y = 0
  tooth = rotateX(-d.lean, tooth) // lean back
  return translate([0, d.tipY, d.baseH - d.dishD + 0.5], tooth)
}

const main = (params) => {
  const p = Object.assign({}, DEFAULTS, params)
  const d = dims(p)
  return union(makeBase(p, d), makeCradle(p, d))
}

module.exports = { main, getParameterDefinitions, dims, previewTooth, DEFAULTS }
