/**
 * Complete catalogue of Examples 1–42 from:
 *   Alan R. Glasson (February 1993)
 *   "Visualisations of Bairstow's Basins"
 *   Technical Report 25 MATH 4, Department of Computer and Mathematical Sciences,
 *   Victoria University of Technology, Victoria, Australia.
 */

const SQRT2 = Math.SQRT2;
const SQRT3 = Math.sqrt(3);
const SQRT5 = Math.sqrt(5);
const PHI_POS = 0.5 * (SQRT5 - 1);   // ≈  0.6180339887498949
const PHI_NEG = -0.5 * (1 + SQRT5);  // ≈ -1.618033988749895

function rf(label, r, s, color, starred = false) {
  return { label, rRe: r, rIm: 0, sRe: s, sIm: 0, color, starred };
}

function cf(label, rRe, rIm, sRe, sIm, color) {
  return { label, rRe, rIm, sRe, sIm, color, starred: false };
}

/**
 * Dynamically build the polynomial & exact 6 quadratic factors for Example 35:
 *   p(x) = x^4 - (2 + 4ε + ε^2)x^2 + 1
 * Roots are ±α, ±1/α where α + 1/α = 2 + ε.
 */
export function buildExample35Params(eps) {
  const e = Math.max(1e-12, Math.min(2, eps));
  const halfE = 0.5 * e;
  const alpha = 1 + halfE + Math.sqrt(e + halfE * halfE);
  const invAlpha = 1 / alpha;
  const alphaSq = alpha * alpha;
  const invAlphaSq = invAlpha * invAlpha;
  const diff = alpha - invAlpha; // ≈ 2√ε

  const c2 = -(2 + 4 * e + e * e);
  const coeffsRe = [1, 0, c2, 0, 1];
  const approx2SqrtE = 2 * Math.sqrt(e);

  const factors = [
    rf(`x² - (2 + ε)x + 1`, 2 + e, -1, 'blue'),
    rf(`x² + (2 + ε)x + 1`, -(2 + e), -1, 'green'),
    rf(`x² - (1 + 2√ε)*`, 0, alphaSq, 'white'),
    rf(`x² - (1 - 2√ε)*`, 0, invAlphaSq, 'lightBlue'),
    rf(`x² + 2√εx - 1*`, -diff, 1, 'red'),
    rf(`x² - 2√εx - 1*`, diff, 1, 'purple'),
  ];

  // Ensure matching radius cleanly separates the 4 clustered points around (0, 1)
  const sep = Math.min(Math.abs(alphaSq - 1), diff);
  const matchRadius = Math.max(1e-9, Math.min(0.15, sep * 0.42));
  const tol = Math.max(1e-12, Math.min(1e-7, sep * 1e-4));

  return {
    coeffsRe,
    factors,
    matchRadius,
    tol,
    epsLabel: e < 1e-3 ? `ε = ${e.toExponential(1)}` : `ε = ${Number(e.toPrecision(3))}`,
    approx2SqrtE,
  };
}

export const CHAPTERS = [
  { id: 'bw-real', label: 'Ex 1–13 · Two-Basin Real (B&W)' },
  { id: 'color-real', label: 'Ex 14–35 · Multi-Basin Real & Zooms' },
  { id: 'complex', label: 'Ex 36–41 · Complex Plane Slices' },
  { id: 'froberg', label: 'Ex 42 · Fröberg Alternative Form' },
];

const FACTORS_X3_MINUS_1_COMPLEX = [
  cf('x² + x + 1', -1, 0, -1, 0, 'white'),
  cf('x² - 0.5(1 + i√3)x - 0.5(1 - i√3)', 0.5, 0.5 * SQRT3, 0.5, -0.5 * SQRT3, 'blue'),
  cf('x² - 0.5(1 - i√3)x - 0.5(1 + i√3)', 0.5, -0.5 * SQRT3, 0.5, 0.5 * SQRT3, 'red'),
];

const FACTORS_X4_MINUS_1_COMPLEX = [
  cf('x² - 1', 0, 0, 1, 0, 'white'),
  cf('x² + 1', 0, 0, -1, 0, 'yellow'),
  cf('x² - (1 + i)x + i', 1, 1, 0, -1, 'blue'),
  cf('x² + (1 + i)x + i', -1, -1, 0, -1, 'green'),
  cf('x² - (1 - i)x - i', 1, -1, 0, 1, 'red'),
  cf('x² + (1 - i)x - i', -1, 1, 0, 1, 'purple'),
];

const FACTORS_EX16_17_18 = [
  rf('x² - 1', 0, 1, 'white'),
  rf('x² - x', 1, 0, 'blue'),
  rf('x² + x', -1, 0, 'green'),
  rf('x²', 0, 0, 'yellow'),
];

const FACTORS_EX19_20_21 = [
  rf('x² - 1', 0, 1, 'white'),
  rf('x² - x', 1, 0, 'blue'),
  rf('x² + x', -1, 0, 'green'),
  rf('x²', 0, 0, 'yellow'),
  rf('x² + 1', 0, -1, 'red'),
];

const FACTORS_EX22_24_25 = [
  rf('x² - 1', 0, 1, 'white'),
  rf('x² - 2x + 1', 2, -1, 'blue'),
  rf('x² + 2x + 1', -2, -1, 'green'),
];

const FACTORS_EX28_29 = [
  rf('x² - x', 1, 0, 'white'),
  rf('x²', 0, 0, 'lightBlue'),
  rf('x² + x + 1', -1, -1, 'purple'),
];

const FACTORS_EX32_33 = [
  rf('x² - 4', 0, 4, 'white'),
  rf('x² - 1', 0, 1, 'lightBlue'),
  rf('x² - x - 2', 1, 2, 'purple'),
  rf('x² + x - 2', -1, 2, 'red'),
  rf('x² - 3x + 2', 3, -2, 'blue'),
  rf('x² + 3x + 2', -3, -2, 'green'),
];

const ex35Default = buildExample35Params(1e-8);

export const EXAMPLES = [
  // ===================== CHAPTER 1: TWO-BASIN REAL (B&W) =====================
  {
    id: 1,
    chapter: 'bw-real',
    polynomialText: 'x⁴ - 1',
    coeffsRe: [-1, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2, 2, -3, 1],
    factors: [
      rf('x² - 1', 0, 1, 'white'),
      rf('x² + 1', 0, -1, 'black', true),
    ],
    renderMode: 'report-flat',
    maxIter: 120,
    tol: 1e-7,
    related: [2, 38],
    comment:
      'Points in the black region belong to the basin of attraction for the fixed point (0, -1), converging to x² + 1. Under magnification the boundary appears to be a smooth curve except at cusps.',
  },
  {
    id: 2,
    chapter: 'bw-real',
    polynomialText: 'x⁴ - 1',
    coeffsRe: [-1, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-4, 4, -4, 4],
    factors: [
      rf('x² - 1', 0, 1, 'white'),
      rf('x² + 1', 0, -1, 'black', true),
    ],
    renderMode: 'report-shaded-basin',
    shadedBasinIdx: 0,
    maxIter: 120,
    tol: 1e-6,
    related: [1],
    comment:
      'A wider window to Example 1. The shaded parts in the previously all-white basin of (0, 1) illustrate how the number of iterations required for convergence varies with the initial point (white → light grey → dark grey → white).',
  },
  {
    id: 3,
    chapter: 'bw-real',
    polynomialText: 'x⁵ - 1',
    coeffsRe: [-1, 0, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-4, 4, -6, 2],
    factors: [
      rf('x² + 0.5(1 - √5)x + 1', PHI_POS, -1, 'black', true),
      rf('x² + 0.5(1 + √5)x + 1', PHI_NEG, -1, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 150,
    tol: 1e-7,
    related: [4, 26, 27],
    comment:
      'In common with Examples 4–7 the two fixed points lie on the line s = -1 and the basin for the fixed point with positive r is shown in black. Unlike Examples 5–7 the fixed points are not symmetrically placed about the vertical axis.',
    errata: 'Exact golden-ratio r-coordinates are 0.5(√5 − 1) ≈ 0.6180 and −0.5(1 + √5) ≈ −1.6180 (printed as 0.616 / −1.616 in the 1993 caption).',
  },
  {
    id: 4,
    chapter: 'bw-real',
    polynomialText: 'x⁴ + x³ + x² + x + 1',
    coeffsRe: [1, 1, 1, 1, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-4, 4, -6, 2],
    factors: [
      rf('x² + 0.5(1 - √5)x + 1', PHI_POS, -1, 'black', true),
      rf('x² + 0.5(1 + √5)x + 1', PHI_NEG, -1, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 150,
    tol: 1e-7,
    related: [3],
    comment:
      'Removing the linear factor (x - 1) from Example 3 does not alter the fixed points and similar basins are obtained, but the number of iterations required for convergence is generally less.',
  },
  {
    id: 5,
    chapter: 'bw-real',
    polynomialText: 'x⁴ + x² + 1',
    coeffsRe: [1, 0, 1, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-4, 4, -4, 4],
    factors: [
      rf('x² - x + 1', 1, -1, 'black', true),
      rf('x² + x + 1', -1, -1, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 200,
    tol: 1e-7,
    related: [6, 7, 39],
    comment:
      'The basin for (1, -1) is shown in black. Like Examples 6 and 7, the s-axis (r = 0) does not belong to either basin, successive iterates remaining on the axis without converging.',
  },
  {
    id: 6,
    chapter: 'bw-real',
    polynomialText: 'x⁴ + 1',
    coeffsRe: [1, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-4, 4, -4, 4],
    factors: [
      rf('x² - √2x + 1', SQRT2, -1, 'black', true),
      rf('x² + √2x + 1', -SQRT2, -1, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 250,
    tol: 1e-7,
    related: [5, 7],
    comment:
      'The number of iterations required for convergence is generally more than in Example 5 and less than in Example 7, with increasingly intricate chaotic filaments.',
  },
  {
    id: 7,
    chapter: 'bw-real',
    polynomialText: 'x⁴ - x² + 1',
    coeffsRe: [1, 0, -1, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-4, 4, -4, 4],
    factors: [
      rf('x² - √3x + 1', SQRT3, -1, 'black', true),
      rf('x² + √3x + 1', -SQRT3, -1, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 300,
    tol: 1e-7,
    related: [5, 6, 30, 31],
    comment:
      'As the fixed points get further from the vertical axis while remaining on s = -1, the basins become more chaotic. Example 31 adds a third fixed point at (0, -1).',
  },
  {
    id: 8,
    chapter: 'bw-real',
    polynomialText: 'x⁴ - x',
    coeffsRe: [0, -1, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3, 1, -3.5, 0.5],
    factors: [
      rf('x² - x', 1, 0, 'white'),
      rf('x² + x + 1', -1, -1, 'black', true),
    ],
    renderMode: 'report-flat',
    maxIter: 150,
    tol: 1e-7,
    related: [26],
    comment:
      'Asymmetric two-basin portrait for x⁴ - x. Has noticeable similarities with the green basin in Example 26.',
  },
  {
    id: 9,
    chapter: 'bw-real',
    polynomialText: 'x³ - 2x² + x',
    coeffsRe: [0, 1, -2, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-4, 4, -4, 4],
    factors: [
      rf('x² - x', 1, 0, 'white'),
      rf('x² - 2x + 1', 2, -1, 'black', true),
    ],
    renderMode: 'report-flat',
    maxIter: 200,
    tol: 1e-7,
    related: [10],
    comment:
      'Taking the initial point as (1 - ε, ε), arbitrarily close to the fixed point (1, 0), gives successive iterates (2, 2ε + ε²) and (2, -1) — convergence to the other fixed point in two steps.',
  },
  {
    id: 10,
    chapter: 'bw-real',
    polynomialText: 'x³ - x²',
    coeffsRe: [0, 0, -1, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-4, 4, -4, 4],
    factors: [
      rf('x²', 0, 0, 'black', true),
      rf('x² - x', 1, 0, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 200,
    tol: 1e-7,
    related: [9, 11, 12, 13],
    comment:
      'Examples 11–13 have the same two fixed points as here, but the basins change dramatically as the multiplicity of the linear x-factor increases. Starting at (1 + ε, 0) converges to (0, 0) in two steps.',
  },
  {
    id: 11,
    chapter: 'bw-real',
    polynomialText: 'x⁴ - x³',
    coeffsRe: [0, 0, 0, -1, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2, 2, -2, 2],
    factors: [
      rf('x²', 0, 0, 'black', true),
      rf('x² - x', 1, 0, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 250,
    tol: 1e-7,
    related: [10, 12, 13, 29],
    comment:
      'Multiplicity-3 root at x = 0 produces narrow white intrusions slicing into the black basin. A similar shape occurs in Example 29.',
  },
  {
    id: 12,
    chapter: 'bw-real',
    polynomialText: 'x⁵ - x⁴',
    coeffsRe: [0, 0, 0, 0, -1, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2, 2, -2, 2],
    factors: [
      rf('x²', 0, 0, 'black', true),
      rf('x² - x', 1, 0, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 350,
    tol: 1e-7,
    related: [10, 11, 13, 17],
    comment:
      'The mountain-shaped part of the basin for x² is similar, although not symmetric, to the basin for x² in Example 17. In both examples the polynomial has x⁴ as a factor.',
  },
  {
    id: 13,
    chapter: 'bw-real',
    polynomialText: 'x⁶ - x⁵',
    coeffsRe: [0, 0, 0, 0, 0, -1, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2, 2, -2, 2],
    factors: [
      rf('x²', 0, 0, 'black', true),
      rf('x² - x', 1, 0, 'white'),
    ],
    renderMode: 'report-flat',
    maxIter: 400,
    tol: 1e-7,
    related: [10, 11, 12],
    comment:
      'The same fixed points as Examples 10–12, now with a multiplicity-5 factor x⁵ creating dense feathered filaments.',
  },

  // ===================== CHAPTER 2: MULTI-BASIN REAL & ZOOMS =====================
  {
    id: 14,
    chapter: 'color-real',
    polynomialText: 'x³ - x',
    coeffsRe: [0, -1, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.4, 2.4],
    factors: [
      rf('x² - 1', 0, 1, 'white'),
      rf('x² - x', 1, 0, 'blue'),
      rf('x² + x', -1, 0, 'green'),
    ],
    renderMode: 'report-flat',
    maxIter: 150,
    tol: 1e-7,
    related: [15, 16],
    comment:
      'Typical of odd-degree polynomials with symmetric fixed points: off-axis basins extend indefinitely upward and downward. Bairstow fails on the parabola r² + 1 = 2s where D = 0 (colored black on exact pixel hits).',
  },
  {
    id: 15,
    chapter: 'color-real',
    polynomialText: 'x⁵ - x',
    coeffsRe: [0, -1, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.4, 2.4],
    factors: [
      rf('x² - 1', 0, 1, 'white'),
      rf('x² - x', 1, 0, 'blue'),
      rf('x² + x', -1, 0, 'green'),
      rf('x² + 1', 0, -1, 'red'),
    ],
    renderMode: 'report-flat',
    maxIter: 180,
    tol: 1e-7,
    related: [14, 16, 19],
    comment:
      'Adding a second fixed point on the vertical axis at (0, -1) creates the lower red basin extending only downward, contrasting with the chaotic outer bands of the off-axis blue and green basins.',
  },
  {
    id: 16,
    chapter: 'color-real',
    polynomialText: 'x⁵ - x³',
    coeffsRe: [0, 0, 0, -1, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2.56, 2.56, -1.92, 1.92],
    factors: FACTORS_EX16_17_18,
    renderMode: 'report-flat',
    maxIter: 250,
    tol: 1e-7,
    related: [14, 15, 17, 18],
    comment:
      'The same three fixed points as Example 14 plus an additional one at the origin gives narrow intrusions of other basins into the lower yellow axial basin (characteristic of multiplicity-3 linear factors).',
    errata: 'The 1993 caption printed (0, 0) for x² − 1; its actual fixed point is (0, 1).',
  },
  {
    id: 17,
    chapter: 'color-real',
    polynomialText: 'x⁶ - x⁴',
    coeffsRe: [0, 0, 0, 0, -1, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2.56, 2.56, -1.92, 1.92],
    factors: FACTORS_EX16_17_18,
    renderMode: 'report-flat',
    maxIter: 320,
    tol: 1e-7,
    related: [12, 16, 18],
    comment:
      'Even-degree counterpart to Example 16: the basin for the upper axial fixed point (0, 1) becomes the "sky" surrounding the other basins, and the off-axis basins only extend downward.',
  },
  {
    id: 18,
    chapter: 'color-real',
    polynomialText: 'x⁴ - x²',
    coeffsRe: [0, 0, -1, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2.56, 2.56, -1.92, 1.92],
    factors: FACTORS_EX16_17_18,
    renderMode: 'report-flat',
    maxIter: 200,
    tol: 1e-7,
    related: [16, 17, 19],
    comment:
      'The "necks" of the green and blue basins correspond to the fixed points (±1, 0). Starting arbitrarily close to (±1, 0) along the horizontal axis s = 0 converges to the upper fixed point (0, 1).',
  },
  {
    id: 19,
    chapter: 'color-real',
    polynomialText: 'x⁶ - x²',
    coeffsRe: [0, 0, -1, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2.56, 2.56, -1.92, 1.92],
    factors: FACTORS_EX19_20_21,
    renderMode: 'report-flat',
    maxIter: 220,
    tol: 1e-7,
    related: [18, 20, 21, 15],
    comment:
      'Three fixed points on the vertical axis: the top one gives the white "sky", while the lower red basin intrudes into the yellow middle basin with intricate "nodules" attached to its cusps.',
  },
  {
    id: 20,
    chapter: 'color-real',
    polynomialText: 'x⁶ - x² (30× Zoom)',
    coeffsRe: [0, 0, -1, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-0.072, 0.072, 0.438, 0.582],
    factors: FACTORS_EX19_20_21,
    renderMode: 'report-flat',
    maxIter: 260,
    tol: 1e-8,
    related: [19, 21],
    comment:
      '~30× magnification of the apex of the yellow basin in Example 19. Inside the cusp of the lowest nodule sits another miniature red copy — magnifying it produces an endless self-similar sequence.',
  },
  {
    id: 21,
    chapter: 'color-real',
    polynomialText: 'x⁶ - x² (200× Zoom)',
    coeffsRe: [0, 0, -1, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-0.0108, 0.0108, -0.4672, -0.4456],
    factors: FACTORS_EX19_20_21,
    renderMode: 'report-flat',
    maxIter: 300,
    tol: 1e-9,
    related: [19, 20],
    comment:
      '~200× magnification inside the cusp of the nodule at the apex of the large red basin in Example 19. An inverted self-similar red basin appears with yet another miniature copy above it.',
  },
  {
    id: 22,
    chapter: 'color-real',
    polynomialText: 'x⁴ - 2x² + 1',
    coeffsRe: [1, 0, -2, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.6, 2.2],
    factors: FACTORS_EX22_24_25,
    renderMode: 'report-flat',
    maxIter: 220,
    tol: 1e-7,
    related: [23, 24, 25, 35],
    comment:
      'Transition between chaotic two-basin shapes (Ex. 7) and six-basin shapes (Ex. 35). Bairstow breaks down (D = 0, black dots) on the curves r² = 2[s ± √(2s - 1)].',
  },
  {
    id: 23,
    chapter: 'color-real',
    polynomialText: 'x⁶ - x⁴ - x² + 1',
    coeffsRe: [1, 0, -1, 0, -1, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.6, 2.2],
    factors: [
      rf('x² - 1', 0, 1, 'white'),
      rf('x² - 2x + 1', 2, -1, 'blue'),
      rf('x² + 2x + 1', -2, -1, 'green'),
      rf('x² + 1', 0, -1, 'red'),
    ],
    renderMode: 'report-flat',
    maxIter: 240,
    tol: 1e-7,
    related: [22, 31],
    comment:
      'Adding a fixed point at (0, -1) on the same horizontal line s = -1 as (±2, -1) produces the central red basin extending downward, contrasting with Example 31 which has no upper axial point.',
  },
  {
    id: 24,
    chapter: 'color-real',
    polynomialText: 'x⁶ - 3x⁴ + 3x² - 1',
    coeffsRe: [-1, 0, 3, 0, -3, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.6, 2.2],
    factors: FACTORS_EX22_24_25,
    renderMode: 'report-flat',
    maxIter: 320,
    tol: 1e-7,
    related: [22, 25, 11, 16, 29],
    comment:
      'Expansion of (x² - 1)³ with linear factors of multiplicity three, creating narrow white intrusions inside the green and blue basins (shared with Examples 11, 16, and 29).',
  },
  {
    id: 25,
    chapter: 'color-real',
    polynomialText: 'x⁸ - 4x⁶ + 6x⁴ - 4x² + 1',
    coeffsRe: [1, 0, -4, 0, 6, 0, -4, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.6, 2.2],
    factors: FACTORS_EX22_24_25,
    renderMode: 'report-flat',
    maxIter: 420,
    tol: 1e-7,
    related: [22, 24],
    comment:
      'Expansion of (x² - 1)⁴, an even power like Example 22. Narrow blue and green bands reach right up to the axial fixed point (0, 1).',
    errata: 'The 1993 caption had a typo "6x²" for the degree-4 term of (x² − 1)⁴; exact expansion has +6x⁴.',
  },
  {
    id: 26,
    chapter: 'color-real',
    polynomialText: 'x⁶ - x',
    coeffsRe: [0, -1, 0, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.4, 2.4],
    factors: [
      rf('x² - x', 1, 0, 'white'),
      rf('x² + 0.5(1 - √5)x + 1', PHI_POS, -1, 'blue'),
      rf('x² + 0.5(1 + √5)x + 1', PHI_NEG, -1, 'green'),
    ],
    renderMode: 'report-flat',
    maxIter: 200,
    tol: 1e-7,
    related: [3, 8, 27],
    comment:
      'The three fixed points have no obvious symmetries, distorting the colored basins into an iconic shape Alan Glasson nicknamed "Battle of the Bugs".',
  },
  {
    id: 27,
    chapter: 'color-real',
    polynomialText: 'x⁶ + x⁵ - x - 1',
    coeffsRe: [-1, -1, 0, 0, 0, 1, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.4, 2.4],
    factors: [
      rf('x² - 1', 0, 1, 'white'),
      rf('x² + 0.5(1 - √5)x + 1', PHI_POS, -1, 'blue'),
      rf('x² + 0.5(1 + √5)x + 1', PHI_NEG, -1, 'green'),
    ],
    renderMode: 'report-flat',
    maxIter: 200,
    tol: 1e-7,
    related: [3, 26],
    comment:
      'Shares two fixed points with Example 26, but moves the third to (0, 1) on the vertical axis. If Example 26 is "Battle of the Bugs", this is "After the Battle".',
  },
  {
    id: 28,
    chapter: 'color-real',
    polynomialText: 'x⁵ - x²',
    coeffsRe: [0, 0, -1, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.4, 2.4],
    factors: FACTORS_EX28_29,
    renderMode: 'report-flat',
    maxIter: 220,
    tol: 1e-7,
    related: [29],
    comment:
      'Same fixed points as Example 29, exhibiting the open upward-and-downward rays characteristic of odd-degree polynomials with asymmetric fixed points.',
  },
  {
    id: 29,
    chapter: 'color-real',
    polynomialText: 'x⁶ - x³',
    coeffsRe: [0, 0, 0, -1, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.4, 2.4],
    factors: FACTORS_EX28_29,
    renderMode: 'report-flat',
    maxIter: 320,
    tol: 1e-7,
    related: [11, 28],
    comment:
      'Even-degree counterpart to Example 28 with a multiplicity-3 factor x³, producing sweeping curled intrusions into the light-blue basin.',
  },
  {
    id: 30,
    chapter: 'color-real',
    polynomialText: 'x⁶ - x⁴ + x²',
    coeffsRe: [0, 0, 1, 0, -1, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.4, 2.4],
    factors: [
      rf('x²', 0, 0, 'white'),
      rf('x² - √3x + 1', SQRT3, -1, 'purple'),
      rf('x² + √3x + 1', -SQRT3, -1, 'lightBlue'),
    ],
    renderMode: 'report-flat',
    maxIter: 220,
    tol: 1e-7,
    related: [7, 31],
    comment:
      'Examples 7 and 31 share the same two lower fixed points on s = -1, but adding the higher axial fixed point at (0, 0) dramatically "stabilises" their basins.',
  },
  {
    id: 31,
    chapter: 'color-real',
    polynomialText: 'x⁶ + 1',
    coeffsRe: [1, 0, 0, 0, 0, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.4, 2.4],
    factors: [
      rf('x² + 1', 0, -1, 'white'),
      rf('x² - √3x + 1', SQRT3, -1, 'purple'),
      rf('x² + √3x + 1', -SQRT3, -1, 'lightBlue'),
    ],
    renderMode: 'report-flat',
    maxIter: 280,
    tol: 1e-7,
    related: [7, 23, 30],
    comment:
      'All three fixed points lie on s = -1, so no "sky" effect occurs. Where Example 7 turns chaotic, the third factor x² + 1 fills the gaps with sweeping white ribbons.',
  },
  {
    id: 32,
    chapter: 'color-real',
    polynomialText: 'x⁴ - 5x² + 4',
    coeffsRe: [4, 0, -5, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-6.4, 6.4, -6.0, 6.0],
    factors: FACTORS_EX32_33,
    renderMode: 'report-flat',
    maxIter: 200,
    tol: 1e-8,
    related: [33, 34, 35],
    comment:
      'Two axial and two pairs of off-axis fixed points for (x² - 1)(x² - 4) give six distinct real basins with rich parallel filaments along the boundaries (see 20,000× zoom in Example 33).',
    errata: 'Color labels for (3, −2) and (−3, −2) were swapped in the 1993 caption; here blue (+3, −2) and green (−3, −2) match the plotted figure.',
  },
  {
    id: 33,
    chapter: 'color-real',
    polynomialText: 'x⁴ - 5x² + 4 (20,000× Zoom)',
    coeffsRe: [4, 0, -5, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-0.00790, -0.00726, 2.4394, 2.4400],
    factors: FACTORS_EX32_33,
    renderMode: 'report-flat',
    maxIter: 260,
    tol: 1e-9,
    related: [32],
    comment:
      'A 20,000× magnification adjacent to the left edge of the light-blue basin in Example 32, revealing a densely packed rainbow of razor-thin parallel basin bands.',
  },
  {
    id: 34,
    chapter: 'color-real',
    polynomialText: 'x⁶ - 2x⁴ + x²',
    coeffsRe: [0, 0, 1, 0, -2, 0, 1],
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-2.56, 2.56, -1.92, 1.92],
    factors: [
      rf('x² - 1', 0, 1, 'white'),
      rf('x²', 0, 0, 'lightBlue'),
      rf('x² - x', 1, 0, 'purple'),
      rf('x² + x', -1, 0, 'red'),
      rf('x² - 2x + 1', 2, -1, 'blue'),
      rf('x² + 2x + 1', -2, -1, 'green'),
    ],
    renderMode: 'report-flat',
    maxIter: 260,
    tol: 1e-7,
    related: [18, 19, 32],
    comment:
      'Six basins for x²(x² - 1)². At the red and purple fixed points (±1, 0), arbitrarily close points along two distinct directions converge instead to the upper axial point (0, 1).',
    errata: 'Color labels for (2, −1) and (−2, −1) were swapped in the 1993 caption; here blue (+2, −1) and green (−2, −1) match the plotted figure.',
  },
  {
    id: 35,
    chapter: 'color-real',
    polynomialText: 'x⁴ - (2 + 4ε + ε²)x² + 1',
    coeffsRe: ex35Default.coeffsRe,
    sliceMode: 'real-rs',
    algorithm: 'mathews',
    window: [-3.2, 3.2, -2.6, 2.2],
    factors: ex35Default.factors,
    renderMode: 'report-flat',
    maxIter: 260,
    tol: ex35Default.tol,
    matchRadius: ex35Default.matchRadius,
    epsilonParam: {
      defaultExp: -8, // 10^-8
      minExp: -10,
      maxExp: 0,      // 10^0 = 1 (morphs toward Ex 32!)
    },
    related: [22, 32],
    comment:
      'Generated with ε = 10⁻⁸, splitting the single fixed point (0, 1) of Example 22 into four nearby points separated by 2√ε. Drag the ε slider to morph smoothly toward Example 32!',
  },

  // ===================== CHAPTER 3: COMPLEX COEFFICIENT SLICES =====================
  {
    id: 36,
    chapter: 'complex',
    polynomialText: 'x³ - 1 (Complex r-plane)',
    coeffsRe: [-1, 0, 0, 1],
    sliceMode: 'complex-r',
    fixedRe: 0,
    fixedIm: 0,
    algorithm: 'mathews',
    window: [-2.4, 2.4, -2.4, 2.4],
    factors: FACTORS_X3_MINUS_1_COMPLEX,
    renderMode: 'report-flat',
    maxIter: 160,
    tol: 1e-7,
    related: [37, 41],
    comment:
      'In ℝ there is only one quadratic factor of x³ - 1, but over ℂ there are three. Starting with x² - rx (s = 0) in the complex r-plane produces classic Newton-like fractal boundaries.',
  },
  {
    id: 37,
    chapter: 'complex',
    polynomialText: 'x³ - 1 (Complex s-plane)',
    coeffsRe: [-1, 0, 0, 1],
    sliceMode: 'complex-s',
    fixedRe: 0,
    fixedIm: 0,
    algorithm: 'mathews',
    window: [-1.2, 1.2, -1.2, 1.2],
    factors: FACTORS_X3_MINUS_1_COMPLEX,
    renderMode: 'report-flat',
    maxIter: 160,
    tol: 1e-7,
    related: [36, 40],
    comment:
      'Starting quadratic is x² - s (r = 0), where complex values of s are sampled over the window in the complex s-plane.',
  },
  {
    id: 38,
    chapter: 'complex',
    polynomialText: 'x⁴ - 1 (Complex r-plane)',
    coeffsRe: [-1, 0, 0, 0, 1],
    sliceMode: 'complex-r',
    fixedRe: 0,
    fixedIm: 0,
    algorithm: 'mathews',
    window: [-1.92, 1.92, -1.92, 1.92],
    factors: FACTORS_X4_MINUS_1_COMPLEX,
    renderMode: 'report-flat',
    maxIter: 180,
    tol: 1e-7,
    related: [1, 39, 42],
    comment:
      'While x⁴ - 1 has only two real quadratic factors (Ex. 1), over ℂ it has six. Starting with x² - rx (s = 0) reveals an ornate four-fold fractal necklace.',
  },
  {
    id: 39,
    chapter: 'complex',
    polynomialText: 'x⁴ + x² + 1 (Complex r-plane)',
    coeffsRe: [1, 0, 1, 0, 1],
    sliceMode: 'complex-r',
    fixedRe: 0,
    fixedIm: 0,
    algorithm: 'mathews',
    window: [-1.92, 1.92, -1.92, 1.92],
    factors: [
      cf('x² - x + 1', 1, 0, -1, 0, 'blue'),
      cf('x² + x + 1', -1, 0, -1, 0, 'green'),
      cf('x² + 0.5(1 + i√3)', 0, 0, -0.5, -0.5 * SQRT3, 'yellow'),
      cf('x² + 0.5(1 - i√3)', 0, 0, -0.5, 0.5 * SQRT3, 'white'),
      cf('x² - i√3x - 1', 0, SQRT3, 1, 0, 'red'),
      cf('x² + i√3x - 1', 0, -SQRT3, 1, 0, 'purple'),
    ],
    renderMode: 'report-flat',
    maxIter: 180,
    tol: 1e-7,
    related: [5, 38],
    comment:
      'Same starting quadratic x² - rx (s = 0) and domain as Example 38, showing all six complex quadratic factor basins of x⁴ + x² + 1 (compare with real slice in Example 5).',
  },
  {
    id: 40,
    chapter: 'complex',
    polynomialText: 'x³ - 1 (s-plane Iterations)',
    coeffsRe: [-1, 0, 0, 1],
    sliceMode: 'complex-s',
    fixedRe: 0,
    fixedIm: 0,
    algorithm: 'mathews',
    window: [-2.4, 2.4, -2.4, 2.4],
    factors: FACTORS_X3_MINUS_1_COMPLEX,
    renderMode: 'report-iter-bw',
    maxIter: 160,
    tol: 1e-6,
    related: [37, 41],
    comment:
      'Variation of the number of iterations required for convergence to any factor of x³ - 1 in the complex s-plane (r = 0), rendered as alternating black/white parity contours.',
  },
  {
    id: 41,
    chapter: 'complex',
    polynomialText: 'x³ - 1 (r-plane Iterations)',
    coeffsRe: [-1, 0, 0, 1],
    sliceMode: 'complex-r',
    fixedRe: 0,
    fixedIm: 0,
    algorithm: 'mathews',
    window: [-2.4, 2.4, -2.4, 2.4],
    factors: FACTORS_X3_MINUS_1_COMPLEX,
    renderMode: 'report-iter-bw',
    maxIter: 160,
    tol: 1e-6,
    related: [36, 40],
    comment:
      'Variation of the number of iterations required for convergence to any factor of x³ - 1 in the complex r-plane (s = 0), revealing concentric "eyes" and lacy fractal filaments.',
  },

  // ===================== CHAPTER 4: FRÖBERG ALTERNATIVE REMAINDER =====================
  {
    id: 42,
    chapter: 'froberg',
    polynomialText: 'x⁴ - 1 (Fröberg Form)',
    coeffsRe: [-1, 0, 0, 0, 1],
    sliceMode: 'complex-r',
    fixedRe: 0,
    fixedIm: 0,
    algorithm: 'froberg',
    window: [-1.92, 1.92, -1.92, 1.92],
    factors: FACTORS_X4_MINUS_1_COMPLEX,
    renderMode: 'report-flat',
    maxIter: 180,
    tol: 1e-7,
    related: [38],
    comment:
      'Uses Fröberg\'s (1972) alternative remainder u\'x + v\' instead of u(x - r) + v, replacing c₁ with (c₁ - b₁). Compare with Example 38 on the exact same polynomial and window!',
  },
];

export function getExampleById(id) {
  return EXAMPLES.find((e) => e.id === Number(id)) || EXAMPLES[0];
}
