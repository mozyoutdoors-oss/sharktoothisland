// Megalodon tooth stand, parametric. SharkToothIsland.org
// License: CC BY-NC 4.0 (see PRINT-NOTES.txt in this folder).
//
// Open this file at https://openjscad.xyz to change the size and export your own STL,
// or run tools/3d-print/build.js.
//
// Two parts, both print without supports:
//   base   - base with a dish for the tooth tip, a post, and a square peg on top
//   cradle - a C-shaped ring that prints flat and presses onto the peg
// The tooth drops into the C tip first. The tip rests in the dish and the ring
// holds the edges, with the open front of the C showing the face of the tooth.
//
// Why one cradle fits many teeth: megalodon crowns are roughly similar triangles,
// so the width of the blade at a given height above the tip is about the same for
// a 3 inch tooth and a 5 inch tooth. The ring is sized for that width.

const { primitives, booleans, extrusions, transforms, expansions, text, geometries, hulls } = require('@jscad/modeling')
const { roundedRectangle, rectangle, cuboid, sphere, polygon, ellipsoid } = primitives
const { union, subtract } = booleans
const { extrudeLinear } = extrusions
const { translate, rotateX, transform } = transforms
const { expand, offset } = expansions
const { hull } = hulls

const getParameterDefinitions = () => [
  { name: 'part', type: 'choice', values: ['both', 'base', 'cradle', 'assembled'], initial: 'both', caption: 'Part' },
  { name: 'slant', type: 'float', initial: 102, min: 40, max: 180, step: 1, caption: 'Largest tooth slant height (mm). 1 in = 25.4 mm' },
  { name: 'width', type: 'float', initial: 1.25, min: 1.0, max: 1.8, step: 0.05, caption: 'Cradle width factor. Raise it if a wide tooth does not reach the dish' },
  { name: 'label', type: 'text', initial: 'SHARKTOOTHISLAND.ORG', caption: 'Label on the front (blank for none)' }
]

const DEFAULTS = { part: 'both', slant: 102, width: 1.25, label: 'SHARKTOOTHISLAND.ORG' }

const dims = (p) => {
  const S = p.slant
  const h = 0.5 * S // height of the ring's middle above the base top, below the root even for the smallest tooth in range
  const ringW = p.width * h // inside width of the C
  const ringD = 0.28 * h + 4 // inside front to back
  const wall = 3.2
  const ringH = Math.max(8, 0.09 * S)
  const opening = 0.55 * ringW // open front of the C, narrower than the tooth so it cannot fall forward
  const peg = 7
  const fit = 0.15 // clearance per side between peg and socket
  const post = 12
  const baseH = 8 + 0.04 * S
  const bevel = baseH - 3
  const dishR = Math.max(4, 0.045 * S)
  const dishD = 2.5
  const dishY = bevel + dishR + 5
  const ringY = dishY + 2 // ring center a little behind the tip, so the tooth leans back onto the C
  const tab = peg + 9
  const postY = ringY + ringD / 2 + wall + tab / 2 - 1
  const D = postY + post / 2 + 12
  const W = Math.max(68, ringW + 2 * wall + 10)
  const ringZ = baseH + h - ringH / 2 // bottom of the ring when assembled
  return { S, h, ringW, ringD, wall, ringH, opening, peg, fit, post, baseH, bevel, dishR, dishD, dishY, ringY, tab, postY, D, W, ringZ }
}

// Map a 2D shape drawn in (y, z) and extruded along x, centered on x = 0.
const YZ = [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1]
const sideProfile = (shape2D, width) => translate([-width / 2, 0, 0], transform(YZ, extrudeLinear({ height: width }, shape2D)))

// Round text outlines to a 0.01 mm grid and drop tiny edges and slivers so the engraving cuts cleanly.
const tidy = (g) => {
  const sides = []
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.02
  let outlines
  try { outlines = geometries.geom2.toOutlines(g) } catch (e) { return g } // leave odd shapes as they are
  outlines.forEach((outline) => {
    const pts = []
    outline.forEach(([x, y]) => {
      const q = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]
      if (!pts.length || far(q, pts[pts.length - 1])) pts.push(q)
    })
    while (pts.length > 2 && !far(pts[0], pts[pts.length - 1])) pts.pop()
    let area = 0
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1] })
    if (pts.length < 3 || Math.abs(area / 2) < 0.4) return
    for (let i = 0; i < pts.length; i++) sides.push([pts[i], pts[(i + 1) % pts.length]])
  })
  return geometries.geom2.create(sides)
}

// One line of single-stroke text centered on the origin, fitted to maxW x maxH.
const label2D = (str, maxW, maxH) => {
  if (!str) return null
  let a = Infinity, b = -Infinity
  text.vectorText({ height: 10, input: str }).forEach((seg) => seg.forEach(([x]) => { a = Math.min(a, x); b = Math.max(b, x) }))
  const cap = Math.min(maxH, (15 * maxW) / (b - a)) // capitals stand 1.5 x the height option
  if (cap < 3) return null
  const segs = text.vectorText({ height: cap / 1.5, input: str })
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  segs.forEach((seg) => seg.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }))
  const stroke = Math.max(0.7, cap * 0.12)
  return tidy(union(segs.map((seg) => translate([-(x0 + x1) / 2, -(y0 + y1) / 2, 0],
    expand({ delta: stroke / 2, corners: 'chamfer' }, geometries.path2.fromPoints({}, seg))))))
}

const makeBase = (p, d) => {
  // Front edge at y = 0, back toward +y, centered on x = 0.
  let base = translate([0, d.D / 2, 0], extrudeLinear({ height: d.baseH }, roundedRectangle({ size: [d.W, d.D], roundRadius: 6, segments: 32 })))
  base = subtract(base, sideProfile(polygon({ points: [[-1, d.baseH - d.bevel - 1], [d.bevel, d.baseH], [d.bevel, d.baseH + 5], [-1, d.baseH + 5]] }), d.W + 2))
  const r = (d.dishR * d.dishR + d.dishD * d.dishD) / (2 * d.dishD)
  base = subtract(base, translate([0, d.dishY, d.baseH + r - d.dishD], sphere({ radius: r, segments: 48 })))
  const lbl = label2D(p.label, d.W - 14, d.bevel * Math.SQRT2 - 3.5)
  if (lbl) {
    // Cut it in a frame where the slope is flat, so the cut walls line up with the axes.
    const toFlat = (g) => rotateX(-Math.PI / 4, translate([0, -d.bevel / 2, -(d.baseH - d.bevel / 2)], g))
    const fromFlat = (g) => translate([0, d.bevel / 2, d.baseH - d.bevel / 2], rotateX(Math.PI / 4, g))
    base = fromFlat(subtract(toFlat(base), translate([0, 0, -0.6], extrudeLinear({ height: 2.6 }, lbl))))
  }
  // Post with a sloped foot (27 degrees from vertical, prints clean) and a keyed square peg.
  const foot = hull(
    translate([0, d.postY, d.baseH - 1.5], cuboid({ size: [d.post + 12, d.post + 12, 1] })), // starts inside the base, never flush with its top
    translate([0, d.postY, d.baseH + 10], cuboid({ size: [d.post, d.post, 0.01] }))
  )
  const post = translate([0, d.postY, (d.baseH - 1 + d.ringZ) / 2], cuboid({ size: [d.post, d.post, d.ringZ - d.baseH + 1] }))
  const pegTop = d.ringZ + d.ringH - 0.4
  const peg = hull(
    translate([0, d.postY, (d.ringZ - 0.5 + pegTop - 1) / 2], cuboid({ size: [d.peg, d.peg, pegTop - 1 - d.ringZ + 0.5] })),
    translate([0, d.postY, pegTop - 0.005], cuboid({ size: [d.peg - 1.6, d.peg - 1.6, 0.01] }))
  )
  return union(base, foot, post, peg)
}

// The C, drawn flat (z = 0 up), centered on the ring.
const makeCradle = (p, d) => {
  const round = (g, r) => offset({ delta: r, corners: 'round', segments: 24 }, offset({ delta: -r, corners: 'round', segments: 24 }, g))
  const inner = roundedRectangle({ size: [d.ringW, d.ringD], roundRadius: Math.min(d.ringD / 2 - 0.1, 12), segments: 48 })
  const outer = roundedRectangle({ size: [d.ringW + 2 * d.wall, d.ringD + 2 * d.wall], roundRadius: Math.min(d.ringD / 2 - 0.1, 12) + d.wall, segments: 48 })
  let c = subtract(outer, inner, translate([0, -d.ringD / 2, 0], rectangle({ size: [d.opening, d.ringD] })))
  c = round(c, 1.2) // soften the lip ends
  const tabBack = d.postY - d.ringY + d.tab / 2
  const tabFront = d.ringD / 2
  const tab = translate([0, (tabFront + tabBack) / 2, 0], roundedRectangle({ size: [d.tab, tabBack - tabFront], roundRadius: 3, segments: 24 }))
  const socket = translate([0, d.postY - d.ringY, 0], rectangle({ size: [d.peg + 2 * d.fit, d.peg + 2 * d.fit] }))
  return extrudeLinear({ height: d.ringH }, subtract(union(c, tab), socket))
}

// A rough tooth for preview images only: thin lens-shaped blade, root with a notch.
const previewTooth = (p, d, slant) => {
  const S = slant || d.S
  const tipZ = d.baseH - d.dishD + 0.6
  const crownZ = tipZ + 0.72 * S
  const y = d.dishY
  const blade = hull(
    translate([0, y, tipZ + 1], sphere({ radius: 1, segments: 12 })),
    translate([0, y, crownZ], ellipsoid({ radius: [0.4 * S, 0.07 * S, 0.5], segments: 48 }))
  )
  const rootOutline = polygon({ points: [
    [-0.4 * S, 0], [0.4 * S, 0], [0.38 * S, 0.12 * S], [0.3 * S, 0.2 * S], [0.13 * S, 0.18 * S],
    [0, 0.1 * S], [-0.13 * S, 0.18 * S], [-0.3 * S, 0.2 * S], [-0.38 * S, 0.12 * S]
  ] })
  let root = extrudeLinear({ height: 0.12 * S }, rootOutline)
  root = rotateX(Math.PI / 2, root) // stand it up; thickness along -y
  root = translate([0, y + 0.06 * S, crownZ - 0.5], root)
  return union(blade, root)
}

const cradleInPlace = (p, d) => translate([0, d.ringY, d.ringZ], makeCradle(p, d))

const main = (params) => {
  const p = Object.assign({}, DEFAULTS, params)
  const d = dims(p)
  if (p.part === 'base') return makeBase(p, d)
  if (p.part === 'cradle') return makeCradle(p, d)
  if (p.part === 'assembled') return [makeBase(p, d), cradleInPlace(p, d)]
  // Both parts side by side, ready to print.
  return [makeBase(p, d), translate([d.W / 2 + d.ringW / 2 + d.wall + 10, d.D / 2, 0], makeCradle(p, d))]
}

module.exports = { main, getParameterDefinitions, dims, previewTooth, cradleInPlace, DEFAULTS }
