// Static landscape geometry, computed once. All in the same 1000x900 world as
// the tree, but extended far left/right so any screen shape stays filled.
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

function ridge(base, layers, bottom = 1400) {
  let d = `M-2200 ${bottom}L-2200 ${f(base)}`
  for (let x = -2200; x <= 3200; x += 25) {
    let y = base
    for (const [amp, freq, ph] of layers) y += amp * Math.sin(x * freq + ph)
    d += `L${x} ${f(y)}`
  }
  return d + `L3200 ${bottom}Z`
}

export const farHills = ridge(718, [[22, 0.0042, 1.1], [10, 0.011, 0.3]])
export const midHills = ridge(752, [[16, 0.0051, 4.2], [7, 0.013, 2.0]])
export const nearHills = ridge(784, [[9, 0.0037, 0.6], [4, 0.012, 3.1]])

// A soft, Fuji-like cone far in the distance (left of centre)
export const mountain =
  'M-30 725C60 705 150 640 205 596C228 578 240 566 252 562C264 566 278 578 300 596C355 640 450 705 540 725L540 820L-30 820Z'
export const mountainSnow =
  'M205 596C228 578 240 566 252 562C264 566 278 578 300 596C286 604 276 598 266 606C258 598 250 606 242 598C232 606 222 598 205 596Z'

// Petals already resting on the grass
const rnd = mulberry32(5)
export const groundPetals = Array.from({ length: 70 }, () => {
  const spread = (rnd() + rnd() + rnd() - 1.5) * 2
  return {
    x: f(500 + spread * 230),
    y: f(802 + Math.pow(rnd(), 0.8) * 86),
    rx: f(2.2 + rnd() * 3),
    a: f(rnd() * 180),
    c: (rnd() * 3) | 0,
  }
})
