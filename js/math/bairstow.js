/**
 * Double-precision (Float64) Bairstow's method engine.
 *
 * Implements both:
 *  - Standard (Mathews, 1987) remainder form: p(x) = (x^2 - rx - s)q(x) + u(x - r) + v
 *    Linear system: c1 * dr + c2 * ds = -b0,  c2 * dr + c3 * ds = -b1
 *  - Alternative (Fröberg, 1972) remainder form: p(x) = (x^2 - rx - s)q(x) + u'x + v'
 *    Linear system: (c1 - b1) * dr + c2 * ds = -b0,  c2 * dr + c3 * ds = -b1
 *
 * Supports both real (r, s) and complex (r, s) domains with zero heap allocations
 * in the hot iteration loops.
 */

export const STATUS_CONVERGED = 1;
export const STATUS_DIVERGED = 0;
export const STATUS_SINGULAR = -1;

// Reusable output object for single-point real/complex calls to avoid GC churn
const _realResult = { status: 0, iterations: 0, r: 0, s: 0, b0: 0, b1: 0 };
const _complexResult = {
  status: 0,
  iterations: 0,
  rRe: 0,
  rIm: 0,
  sRe: 0,
  sIm: 0,
};

/**
 * Evaluate synthetic division remainder (b0, b1) of real polynomial `coeffs`
 * (ascending powers: coeffs[k] is coeff of x^k) divided by x^2 - r*x - s.
 */
export function evalRemainderReal(coeffs, r, s) {
  const m = coeffs.length - 1;
  let bNext1 = 0;
  let bNext2 = 0;
  for (let k = m; k >= 1; k--) {
    const bk = coeffs[k] + r * bNext1 + s * bNext2;
    bNext2 = bNext1;
    bNext1 = bk;
  }
  const b0 = coeffs[0] + r * bNext1 + s * bNext2;
  return { b0, b1: bNext1 };
}

/**
 * Evaluate synthetic division remainder (b0, b1) of complex polynomial
 * divided by x^2 - r*x - s.
 */
export function evalRemainderComplex(coeffsRe, coeffsIm, rRe, rIm, sRe, sIm) {
  const m = coeffsRe.length - 1;
  let b1Re = 0, b1Im = 0;
  let b2Re = 0, b2Im = 0;
  for (let k = m; k >= 1; k--) {
    const bkRe = coeffsRe[k] + (rRe * b1Re - rIm * b1Im) + (sRe * b2Re - sIm * b2Im);
    const bkIm = coeffsIm[k] + (rRe * b1Im + rIm * b1Re) + (sRe * b2Im + sIm * b2Re);
    b2Re = b1Re; b2Im = b1Im;
    b1Re = bkRe; b1Im = bkIm;
  }
  const b0Re = coeffsRe[0] + (rRe * b1Re - rIm * b1Im) + (sRe * b2Re - sIm * b2Im);
  const b0Im = coeffsIm[0] + (rRe * b1Im + rIm * b1Re) + (sRe * b2Im + sIm * b2Re);
  return { b0Re, b0Im, b1Re, b1Im };
}

/**
 * Run Bairstow's iterative algorithm on a real polynomial starting from real (r0, s0).
 *
 * @param {Float64Array|number[]} coeffs - Ascending coefficients [a_0, a_1, ..., a_m]
 * @param {number} r0 - Initial r
 * @param {number} s0 - Initial s
 * @param {number} maxIter - Maximum iterations
 * @param {number} tol - Step convergence tolerance (|dr| + |ds| < tol)
 * @param {boolean} froberg - True for Fröberg alternative remainder form
 * @param {object} [out] - Optional reusable result object
 */
export function iterateReal(coeffs, r0, s0, maxIter, tol, froberg = false, out = _realResult) {
  const m = coeffs.length - 1;
  let r = r0;
  let s = s0;

  // Estimate polynomial coefficient scale for machine-epsilon multiple-root check
  let polyScale = 0;
  for (let k = 0; k <= m; k++) {
    const ak = Math.abs(coeffs[k]);
    if (ak > polyScale) polyScale = ak;
  }
  const remEps = 1e-13 * (polyScale || 1);

  for (let iter = 1; iter <= maxIter; iter++) {
    let bNext1 = 0;
    let bNext2 = 0;
    let cNext1 = 0;
    let cNext2 = 0;
    let cNext3 = 0;

    for (let k = m; k >= 1; k--) {
      const bk = coeffs[k] + r * bNext1 + s * bNext2;
      const ck = bk + r * cNext1 + s * cNext2;
      bNext2 = bNext1;
      bNext1 = bk;
      cNext3 = cNext2;
      cNext2 = cNext1;
      cNext1 = ck;
    }

    const b1 = bNext1;
    const b0 = coeffs[0] + r * b1 + s * bNext2;
    const c1 = cNext1;
    const c2 = cNext2;
    const c3 = cNext3;

    const j00 = froberg ? c1 - b1 : c1;
    const D = j00 * c3 - c2 * c2;
    const remMag = Math.abs(b0) + Math.abs(b1);

    // Check singularity D = 0
    const dScale = Math.abs(j00 * c3) + c2 * c2;
    if (D === 0 || !Number.isFinite(D) || (dScale > 0 && Math.abs(D) <= 1e-14 * dScale && remMag > 1e-10)) {
      if (iter > 1 && remMag <= remEps) {
        out.status = STATUS_CONVERGED;
        out.iterations = iter;
        out.r = r;
        out.s = s;
        out.b0 = b0;
        out.b1 = b1;
        return out;
      }
      out.status = STATUS_SINGULAR;
      out.iterations = iter;
      out.r = r;
      out.s = s;
      out.b0 = b0;
      out.b1 = b1;
      return out;
    }

    const dr = (b1 * c2 - b0 * c3) / D;
    const ds = (b0 * c2 - b1 * j00) / D;
    const stepMag = Math.abs(dr) + Math.abs(ds);

    if (!Number.isFinite(dr) || !Number.isFinite(ds)) {
      out.status = STATUS_SINGULAR;
      out.iterations = iter;
      out.r = r;
      out.s = s;
      out.b0 = b0;
      out.b1 = b1;
      return out;
    }

    r += dr;
    s += ds;

    if (Math.abs(r) > 1e12 || Math.abs(s) > 1e12) {
      out.status = STATUS_DIVERGED;
      out.iterations = iter;
      out.r = r;
      out.s = s;
      out.b0 = b0;
      out.b1 = b1;
      return out;
    }

    // Converged either by small step or by hitting machine-epsilon remainder on high-multiplicity roots
    if (stepMag < tol || (iter >= 2 && remMag <= remEps && stepMag < 1e-2)) {
      out.status = STATUS_CONVERGED;
      out.iterations = iter;
      out.r = r;
      out.s = s;
      out.b0 = b0;
      out.b1 = b1;
      return out;
    }
  }

  // Final check for slow linear convergence on high-multiplicity roots
  const finalRem = evalRemainderReal(coeffs, r, s);
  if (Math.abs(finalRem.b0) + Math.abs(finalRem.b1) <= remEps * 100) {
    out.status = STATUS_CONVERGED;
    out.iterations = maxIter;
    out.r = r;
    out.s = s;
    out.b0 = finalRem.b0;
    out.b1 = finalRem.b1;
    return out;
  }

  out.status = STATUS_DIVERGED;
  out.iterations = maxIter;
  out.r = r;
  out.s = s;
  out.b0 = finalRem.b0;
  out.b1 = finalRem.b1;
  return out;
}

/**
 * Run Bairstow's iterative algorithm in complex arithmetic starting from (r0, s0) in C^2.
 *
 * @param {Float64Array|number[]} coeffsRe - Real parts of ascending coefficients
 * @param {Float64Array|number[]} coeffsIm - Imag parts of ascending coefficients
 * @param {number} r0Re
 * @param {number} r0Im
 * @param {number} s0Re
 * @param {number} s0Im
 * @param {number} maxIter
 * @param {number} tol
 * @param {boolean} froberg
 * @param {object} [out]
 */
export function iterateComplex(
  coeffsRe,
  coeffsIm,
  r0Re,
  r0Im,
  s0Re,
  s0Im,
  maxIter,
  tol,
  froberg = false,
  out = _complexResult
) {
  const m = coeffsRe.length - 1;
  let rRe = r0Re, rIm = r0Im;
  let sRe = s0Re, sIm = s0Im;

  let polyScale = 0;
  for (let k = 0; k <= m; k++) {
    const mag = Math.abs(coeffsRe[k]) + Math.abs(coeffsIm[k]);
    if (mag > polyScale) polyScale = mag;
  }
  const remEps = 1e-13 * (polyScale || 1);

  for (let iter = 1; iter <= maxIter; iter++) {
    let b1Re = 0, b1Im = 0;
    let b2Re = 0, b2Im = 0;
    let c1Re = 0, c1Im = 0;
    let c2Re = 0, c2Im = 0;
    let c3Re = 0, c3Im = 0;

    for (let k = m; k >= 1; k--) {
      const bkRe = coeffsRe[k] + (rRe * b1Re - rIm * b1Im) + (sRe * b2Re - sIm * b2Im);
      const bkIm = coeffsIm[k] + (rRe * b1Im + rIm * b1Re) + (sRe * b2Im + sIm * b2Re);

      const ckRe = bkRe + (rRe * c1Re - rIm * c1Im) + (sRe * c2Re - sIm * c2Im);
      const ckIm = bkIm + (rRe * c1Im + rIm * c1Re) + (sRe * c2Im + sIm * c2Re);

      b2Re = b1Re; b2Im = b1Im;
      b1Re = bkRe; b1Im = bkIm;

      c3Re = c2Re; c3Im = c2Im;
      c2Re = c1Re; c2Im = c1Im;
      c1Re = ckRe; c1Im = ckIm;
    }

    const b0Re = coeffsRe[0] + (rRe * b1Re - rIm * b1Im) + (sRe * b2Re - sIm * b2Im);
    const b0Im = coeffsIm[0] + (rRe * b1Im + rIm * b1Re) + (sRe * b2Im + sIm * b2Re);

    const j00Re = froberg ? c1Re - b1Re : c1Re;
    const j00Im = froberg ? c1Im - b1Im : c1Im;

    // D = j00 * c3 - c2 * c2
    const p1Re = j00Re * c3Re - j00Im * c3Im;
    const p1Im = j00Re * c3Im + j00Im * c3Re;
    const p2Re = c2Re * c2Re - c2Im * c2Im;
    const p2Im = 2 * c2Re * c2Im;

    const dRe = p1Re - p2Re;
    const dIm = p1Im - p2Im;
    const dAbs = Math.abs(dRe) + Math.abs(dIm);
    const dScale = Math.abs(p1Re) + Math.abs(p1Im) + Math.abs(p2Re) + Math.abs(p2Im);
    const remMag = Math.abs(b0Re) + Math.abs(b0Im) + Math.abs(b1Re) + Math.abs(b1Im);

    if (dAbs === 0 || !Number.isFinite(dAbs) || (dScale > 0 && dAbs <= 1e-14 * dScale && remMag > 1e-10)) {
      if (iter > 1 && remMag <= remEps) {
        out.status = STATUS_CONVERGED;
        out.iterations = iter;
        out.rRe = rRe; out.rIm = rIm;
        out.sRe = sRe; out.sIm = sIm;
        return out;
      }
      out.status = STATUS_SINGULAR;
      out.iterations = iter;
      out.rRe = rRe; out.rIm = rIm;
      out.sRe = sRe; out.sIm = sIm;
      return out;
    }

    // numR = b1 * c2 - b0 * c3
    const nrRe = (b1Re * c2Re - b1Im * c2Im) - (b0Re * c3Re - b0Im * c3Im);
    const nrIm = (b1Re * c2Im + b1Im * c2Re) - (b0Re * c3Im + b0Im * c3Re);

    // numS = b0 * c2 - b1 * j00
    const nsRe = (b0Re * c2Re - b0Im * c2Im) - (b1Re * j00Re - b1Im * j00Im);
    const nsIm = (b0Re * c2Im + b0Im * c2Re) - (b1Re * j00Im + b1Im * j00Re);

    // Smith's overflow-safe complex division
    let drRe, drIm, dsRe, dsIm;
    if (Math.abs(dRe) >= Math.abs(dIm)) {
      const q = dIm / dRe;
      const den = dRe + dIm * q;
      drRe = (nrRe + nrIm * q) / den;
      drIm = (nrIm - nrRe * q) / den;
      dsRe = (nsRe + nsIm * q) / den;
      dsIm = (nsIm - nsRe * q) / den;
    } else {
      const q = dRe / dIm;
      const den = dIm + dRe * q;
      drRe = (nrRe * q + nrIm) / den;
      drIm = (nrIm * q - nrRe) / den;
      dsRe = (nsRe * q + nsIm) / den;
      dsIm = (nsIm * q - nsRe) / den;
    }

    if (!Number.isFinite(drRe) || !Number.isFinite(drIm) || !Number.isFinite(dsRe) || !Number.isFinite(dsIm)) {
      out.status = STATUS_SINGULAR;
      out.iterations = iter;
      out.rRe = rRe; out.rIm = rIm;
      out.sRe = sRe; out.sIm = sIm;
      return out;
    }

    rRe += drRe; rIm += drIm;
    sRe += dsRe; sIm += dsIm;

    if (Math.abs(rRe) > 1e12 || Math.abs(rIm) > 1e12 || Math.abs(sRe) > 1e12 || Math.abs(sIm) > 1e12) {
      out.status = STATUS_DIVERGED;
      out.iterations = iter;
      out.rRe = rRe; out.rIm = rIm;
      out.sRe = sRe; out.sIm = sIm;
      return out;
    }

    const stepMag = Math.abs(drRe) + Math.abs(drIm) + Math.abs(dsRe) + Math.abs(dsIm);
    if (stepMag < tol || (iter >= 2 && remMag <= remEps && stepMag < 1e-2)) {
      out.status = STATUS_CONVERGED;
      out.iterations = iter;
      out.rRe = rRe; out.rIm = rIm;
      out.sRe = sRe; out.sIm = sIm;
      return out;
    }
  }

  out.status = STATUS_DIVERGED;
  out.iterations = maxIter;
  out.rRe = rRe; out.rIm = rIm;
  out.sRe = sRe; out.sIm = sIm;
  return out;
}

/**
 * Trace the full sequence of Bairstow iterates for the interactive orbit visualizer.
 *
 * @param {object} params
 * @returns {{ points: Array<{rRe, rIm, sRe, sIm}>, status: number, iterations: number }}
 */
export function traceOrbit({
  coeffsRe,
  coeffsIm,
  sliceMode,
  x0,
  y0,
  fixedRe = 0,
  fixedIm = 0,
  maxIter = 80,
  tol = 1e-8,
  froberg = false,
}) {
  const isComplex = sliceMode !== 'real-rs';
  const points = [];

  if (!isComplex) {
    let r = x0;
    let s = y0;
    points.push({ rRe: r, rIm: 0, sRe: s, sIm: 0 });
    const m = coeffsRe.length - 1;

    let polyScale = 0;
    for (let k = 0; k <= m; k++) {
      const ak = Math.abs(coeffsRe[k]);
      if (ak > polyScale) polyScale = ak;
    }
    const remEps = 1e-13 * (polyScale || 1);

    for (let iter = 1; iter <= maxIter; iter++) {
      let b1 = 0, b2 = 0, c1 = 0, c2 = 0, c3 = 0;
      for (let k = m; k >= 1; k--) {
        const bk = coeffsRe[k] + r * b1 + s * b2;
        const ck = bk + r * c1 + s * c2;
        b2 = b1; b1 = bk;
        c3 = c2; c2 = c1; c1 = ck;
      }
      const b0 = coeffsRe[0] + r * b1 + s * b2;
      const j00 = froberg ? c1 - b1 : c1;
      const D = j00 * c3 - c2 * c2;
      const remMag = Math.abs(b0) + Math.abs(b1);
      const dScale = Math.abs(j00 * c3) + c2 * c2;

      if (D === 0 || !Number.isFinite(D) || (dScale > 0 && Math.abs(D) <= 1e-14 * dScale && remMag > 1e-10)) {
        return { points, status: iter > 1 && remMag <= remEps ? STATUS_CONVERGED : STATUS_SINGULAR, iterations: iter };
      }

      const dr = (b1 * c2 - b0 * c3) / D;
      const ds = (b0 * c2 - b1 * j00) / D;
      if (!Number.isFinite(dr) || !Number.isFinite(ds)) {
        return { points, status: STATUS_SINGULAR, iterations: iter };
      }
      r += dr;
      s += ds;
      points.push({ rRe: r, rIm: 0, sRe: s, sIm: 0 });

      if (Math.abs(r) > 1e12 || Math.abs(s) > 1e12) {
        return { points, status: STATUS_DIVERGED, iterations: iter };
      }
      const stepMag = Math.abs(dr) + Math.abs(ds);
      if (stepMag < tol || (iter >= 2 && remMag <= remEps && stepMag < 1e-2)) {
        return { points, status: STATUS_CONVERGED, iterations: iter };
      }
    }
    return { points, status: STATUS_DIVERGED, iterations: maxIter };
  }

  // Complex slice
  let rRe = sliceMode === 'complex-r' ? x0 : fixedRe;
  let rIm = sliceMode === 'complex-r' ? y0 : fixedIm;
  let sRe = sliceMode === 'complex-s' ? x0 : fixedRe;
  let sIm = sliceMode === 'complex-s' ? y0 : fixedIm;
  points.push({ rRe, rIm, sRe, sIm });

  const m = coeffsRe.length - 1;
  let polyScale = 0;
  for (let k = 0; k <= m; k++) {
    const mag = Math.abs(coeffsRe[k]) + Math.abs(coeffsIm[k]);
    if (mag > polyScale) polyScale = mag;
  }
  const remEps = 1e-13 * (polyScale || 1);

  for (let iter = 1; iter <= maxIter; iter++) {
    let b1Re = 0, b1Im = 0, b2Re = 0, b2Im = 0;
    let c1Re = 0, c1Im = 0, c2Re = 0, c2Im = 0, c3Re = 0, c3Im = 0;
    for (let k = m; k >= 1; k--) {
      const bkRe = coeffsRe[k] + (rRe * b1Re - rIm * b1Im) + (sRe * b2Re - sIm * b2Im);
      const bkIm = coeffsIm[k] + (rRe * b1Im + rIm * b1Re) + (sRe * b2Im + sIm * b2Re);
      const ckRe = bkRe + (rRe * c1Re - rIm * c1Im) + (sRe * c2Re - sIm * c2Im);
      const ckIm = bkIm + (rRe * c1Im + rIm * c1Re) + (sRe * c2Im + sIm * c2Re);
      b2Re = b1Re; b2Im = b1Im;
      b1Re = bkRe; b1Im = bkIm;
      c3Re = c2Re; c3Im = c2Im;
      c2Re = c1Re; c2Im = c1Im;
      c1Re = ckRe; c1Im = ckIm;
    }
    const b0Re = coeffsRe[0] + (rRe * b1Re - rIm * b1Im) + (sRe * b2Re - sIm * b2Im);
    const b0Im = coeffsIm[0] + (rRe * b1Im + rIm * b1Re) + (sRe * b2Im + sIm * b2Re);

    const j00Re = froberg ? c1Re - b1Re : c1Re;
    const j00Im = froberg ? c1Im - b1Im : c1Im;
    const p1Re = j00Re * c3Re - j00Im * c3Im;
    const p1Im = j00Re * c3Im + j00Im * c3Re;
    const p2Re = c2Re * c2Re - c2Im * c2Im;
    const p2Im = 2 * c2Re * c2Im;
    const dRe = p1Re - p2Re;
    const dIm = p1Im - p2Im;
    const dAbs = Math.abs(dRe) + Math.abs(dIm);
    const dScale = Math.abs(p1Re) + Math.abs(p1Im) + Math.abs(p2Re) + Math.abs(p2Im);
    const remMag = Math.abs(b0Re) + Math.abs(b0Im) + Math.abs(b1Re) + Math.abs(b1Im);

    if (dAbs === 0 || !Number.isFinite(dAbs) || (dScale > 0 && dAbs <= 1e-14 * dScale && remMag > 1e-10)) {
      return { points, status: iter > 1 && remMag <= remEps ? STATUS_CONVERGED : STATUS_SINGULAR, iterations: iter };
    }

    const nrRe = (b1Re * c2Re - b1Im * c2Im) - (b0Re * c3Re - b0Im * c3Im);
    const nrIm = (b1Re * c2Im + b1Im * c2Re) - (b0Re * c3Im + b0Im * c3Re);
    const nsRe = (b0Re * c2Re - b0Im * c2Im) - (b1Re * j00Re - b1Im * j00Im);
    const nsIm = (b0Re * c2Im + b0Im * c2Re) - (b1Re * j00Im + b1Im * j00Re);

    let drRe, drIm, dsRe, dsIm;
    if (Math.abs(dRe) >= Math.abs(dIm)) {
      const q = dIm / dRe;
      const den = dRe + dIm * q;
      drRe = (nrRe + nrIm * q) / den;
      drIm = (nrIm - nrRe * q) / den;
      dsRe = (nsRe + nsIm * q) / den;
      dsIm = (nsIm - nsRe * q) / den;
    } else {
      const q = dRe / dIm;
      const den = dIm + dRe * q;
      drRe = (nrRe * q + nrIm) / den;
      drIm = (nrIm * q - nrRe) / den;
      dsRe = (nsRe * q + nsIm) / den;
      dsIm = (nsIm * q - nsRe) / den;
    }

    rRe += drRe; rIm += drIm;
    sRe += dsRe; sIm += dsIm;
    points.push({ rRe, rIm, sRe, sIm });

    if (Math.abs(rRe) > 1e12 || Math.abs(rIm) > 1e12 || Math.abs(sRe) > 1e12 || Math.abs(sIm) > 1e12) {
      return { points, status: STATUS_DIVERGED, iterations: iter };
    }
    const stepMag = Math.abs(drRe) + Math.abs(drIm) + Math.abs(dsRe) + Math.abs(dsIm);
    if (stepMag < tol || (iter >= 2 && remMag <= remEps && stepMag < 1e-2)) {
      return { points, status: STATUS_CONVERGED, iterations: iter };
    }
  }
  return { points, status: STATUS_DIVERGED, iterations: maxIter };
}

/**
 * Match a converged (r, s) point against a list of known quadratic factors.
 * Returns the index of the closest factor within `matchRadius`, or -1 if unmatched.
 */
export function matchFactorReal(r, s, factors, matchRadius = 1e-3) {
  let bestIdx = -1;
  let bestDistSq = matchRadius * matchRadius;
  for (let i = 0; i < factors.length; i++) {
    const f = factors[i];
    const dr = r - f.rRe;
    const ds = s - f.sRe;
    const d2 = dr * dr + ds * ds;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function matchFactorComplex(rRe, rIm, sRe, sIm, factors, matchRadius = 1e-3) {
  let bestIdx = -1;
  let bestDistSq = matchRadius * matchRadius;
  for (let i = 0; i < factors.length; i++) {
    const f = factors[i];
    const drRe = rRe - f.rRe;
    const drIm = rIm - f.rIm;
    const dsRe = sRe - f.sRe;
    const dsIm = sIm - f.sIm;
    const d2 = drRe * drRe + drIm * drIm + dsRe * dsRe + dsIm * dsIm;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }
  return bestIdx;
}
