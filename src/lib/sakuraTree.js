// Procedural sakura tree. Deterministic (seeded) so it looks identical on every
// visit, and built once at startup into a handful of SVG paths: it stays light.
//
// World space: 1000 wide, 900 tall. Ground line sits around y = 790.

function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n) => Math.round(n * 10) / 10

export const WORLD = { w: 1000, h: 900, groundY: 790, baseX: 500 }
// The whole tree is drawn at this scale around its foot.
export const TREE_SCALE = 1.14

export const BLOSSOM_COLORS = ['#fbe3e8', '#f7cdd6', '#f2b6c4', '#eba0b3', '#f9d9df']

export function buildTree(seed = 11) {
  const rnd = mulberry32(seed)
  const R = (a, b) => a + (b - a) * rnd()
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 1.15

  const polys = []
  const tips = [] // { x, y, depth }

  function branch(x, y, ang, len, w0, w1, depth, curve) {
    const steps = Math.max(5, Math.round(len / 16))
    const seg = len / steps
    const left = []
    const right = []
    let px = x
    let py = y
    let a = ang
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const w = (w0 + (w1 - w0) * t) / 2
      const nx = Math.cos(a + Math.PI / 2)
      const ny = Math.sin(a + Math.PI / 2)
      left.push([px + nx * w, py + ny * w])
      right.push([px - nx * w, py - ny * w])
      if (i < steps) {
        a += curve / steps + R(-0.05, 0.05)
        px += Math.cos(a) * seg
        py += Math.sin(a) * seg
      }
    }
    polys.push(left.concat(right.reverse()))
    return { x: px, y: py, a }
  }

  function grow(x, y, ang, len, w, depth, curve, maxDepth) {
    const end = branch(x, y, ang, len, w, w * 0.72, depth, curve)
    if (depth >= maxDepth) {
      tips.push({ x: end.x, y: end.y, depth })
      return
    }
    // twigs near the end of every limb also carry blossom
    if (depth >= 2) tips.push({ x: end.x, y: end.y, depth })
    const kids = depth <= 1 ? 3 : rnd() < 0.2 ? 3 : 2
    for (let k = 0; k < kids; k++) {
      let spread = (k - (kids - 1) / 2) * R(0.42, 0.7) + R(-0.12, 0.12)
      // cherry limbs reach outward and sag a little: bias toward horizontal
      let na = end.a + spread
      const horiz = Math.cos(na) >= 0 ? 0 : Math.PI
      na += (horiz - na) * 0 // keep natural; sag handled via curve below
      const sag = Math.cos(na) > 0 ? 0.16 : -0.16
      grow(
        end.x,
        end.y,
        na,
        len * R(0.6, 0.72),
        w * 0.7,
        depth + 1,
        sag * R(0.4, 1.2) * (depth >= 2 ? 1.4 : 0.6),
        maxDepth,
      )
    }
  }

  const bx = WORLD.baseX
  const by = WORLD.groundY - 6

  // Trunk: slight S curve, flared at the foot
  const trunk = branch(bx, by, -Math.PI / 2 - 0.04, 120, 56, 40, 0, 0.16)
  // flared roots
  polys.push([
    [bx + 58, by + 14],
    [bx + 32, by - 12],
    [bx + 26, by - 46],
    [bx - 26, by - 46],
    [bx - 30, by - 14],
    [bx - 52, by + 14],
  ])
  const t2 = branch(trunk.x, trunk.y, trunk.a - 0.05, 70, 40, 34, 0, -0.18)

  // Main limbs
  grow(t2.x, t2.y, t2.a - 0.95, 150, 26, 1, 0.5, 4)
  grow(t2.x, t2.y, t2.a + 0.85, 145, 25, 1, -0.45, 4)
  grow(t2.x, t2.y, t2.a - 0.2, 135, 24, 1, 0.08, 4)
  grow(t2.x, t2.y, t2.a + 0.28, 120, 20, 1, -0.1, 4)
  // a lower side limb each side, sweeping out (gives the umbrella shape)
  grow(trunk.x, trunk.y, trunk.a - 1.25, 125, 20, 1, 0.55, 3)
  grow(trunk.x, trunk.y, trunk.a + 1.2, 118, 19, 1, -0.5, 3)

  const toPath = (pts) => 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z'
  const branchesD = polys.map(toPath).join('')

  // Blossom puffs, grouped by colour so the whole crown is ~10 <path> elements.
  const back = BLOSSOM_COLORS.map(() => [])
  const front = BLOSSOM_COLORS.map(() => [])
  const flowers = []
  const circle = (c, x, y, r) =>
    c.push(`M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0`)

  // dense inner fill so the canopy reads as one soft mass, not dots
  for (const tip of tips) {
    const rad = tip.depth >= 4 ? 44 : 34
    const nBack = 9
    for (let i = 0; i < nBack; i++) {
      const x = tip.x + gauss() * rad * 0.72
      const y = tip.y + gauss() * rad * 0.56 - 4
      circle(back[(rnd() * 3) | 0], x, y, R(10, 17))
    }
    const nFront = 13
    for (let i = 0; i < nFront; i++) {
      const x = tip.x + gauss() * rad * 0.85
      const y = tip.y + gauss() * rad * 0.66 - 6
      const ci = rnd() < 0.55 ? (rnd() * 2) | 0 : (rnd() * BLOSSOM_COLORS.length) | 0
      circle(front[ci], x, y, R(5, 12))
    }
    if (rnd() < 0.8) {
      for (let i = 0; i < 2; i++) {
        flowers.push({
          x: tip.x + gauss() * rad * 0.8,
          y: tip.y + gauss() * rad * 0.6 - 6,
          r: R(6, 10),
          a: R(0, 72),
        })
      }
    }
  }

  const k = TREE_SCALE
  const spawnPoints = tips.map((t) => ({
    x: WORLD.baseX + (t.x - WORLD.baseX) * k,
    y: WORLD.groundY + (t.y - 4 - WORLD.groundY) * k,
  }))
  return {
    branchesD,
    back: back.map((p) => p.join('')),
    front: front.map((p) => p.join('')),
    flowers,
    spawnPoints,
    bounds: tips.reduce(
      (b, t) => ({
        minX: Math.min(b.minX, t.x),
        maxX: Math.max(b.maxX, t.x),
        minY: Math.min(b.minY, t.y),
      }),
      { minX: 1e9, maxX: -1e9, minY: 1e9 },
    ),
  }
}
