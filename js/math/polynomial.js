/**
 * Polynomial parsing, pretty-formatting, and automatic quadratic factor discovery
 * via the Aberth-Ehrlich simultaneous complex root-finding method.
 */

import { DEFAULT_FACTOR_COLORS } from './palettes.js';

/**
 * Parse a polynomial string into ascending Float64Array coefficients [a_0, a_1, ..., a_m].
 * Supports:
 *   - Standard form: "x^6 - 2x^4 + x^2", "x^4 - 5x^2 + 4", "-0.5x^3 + 2.5*x - 1"
 *   - Superscripts: "x⁴ - 1", "x⁶ - 3x⁴ + 3x² - 1"
 *   - Factored/parenthesized expressions with +, -, *, ^ (integer exponents):
 *     "(x^2 - 1)^4", "(x - 1)(x + 2)(x^2 + 1)"
 *   - Comma-separated descending coefficients: "1, 0, -5, 0, 4"
 */
export function parsePolynomial(input) {
  const raw = input.trim();
  if (!raw) throw new Error('Polynomial cannot be empty.');

  // Check comma-separated descending numeric coefficients, e.g. "1, 0, -5, 0, 4"
  if (raw.includes(',') && !/[xX]/.test(raw)) {
    const nums = raw.split(',').map((s) => Number(s.trim()));
    if (nums.some((n) => !Number.isFinite(n))) {
      throw new Error('Invalid coefficient list.');
    }
    const asc = nums.reverse();
    return trimPoly(asc);
  }

  // Normalize unicode superscripts & minus signs
  const superMap = {
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
    '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  };
  let expr = raw
    .replace(/[−–—]/g, '-')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => '^' + [...m].map((ch) => superMap[ch]).join(''))
    .replace(/\s+/g, '');

  // Tokenize recursive-descent polynomial arithmetic (+, -, *, ^, parentheses, x, numbers)
  const tokens = tokenize(expr);
  let pos = 0;

  function peek() {
    return tokens[pos] || null;
  }
  function consume() {
    return tokens[pos++];
  }

  function parseAddSub() {
    let left = parseMul();
    while (peek() && (peek().type === '+' || peek().type === '-')) {
      const op = consume().type;
      const right = parseMul();
      left = op === '+' ? polyAdd(left, right) : polySub(left, right);
    }
    return left;
  }

  function parseMul() {
    let left = parseUnary();
    while (peek()) {
      const t = peek();
      if (t.type === '*') {
        consume();
        left = polyMul(left, parseUnary());
      } else if (t.type === 'var' || t.type === '(') {
        // Implicit multiplication: 2x, 2(x+1), (x-1)(x+1)
        left = polyMul(left, parseUnary());
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary() {
    if (peek() && peek().type === '+') {
      consume();
      return parseUnary();
    }
    if (peek() && peek().type === '-') {
      consume();
      return polyScale(parseUnary(), -1);
    }
    return parsePow();
  }

  function parsePow() {
    let base = parseAtom();
    if (peek() && peek().type === '^') {
      consume();
      const expTok = consume();
      if (!expTok || expTok.type !== 'num' || !Number.isInteger(expTok.value) || expTok.value < 0) {
        throw new Error('Exponents must be non-negative integers.');
      }
      if (expTok.value > 20) {
        throw new Error('Exponent too large (max degree 20).');
      }
      base = polyPow(base, expTok.value);
    }
    return base;
  }

  function parseAtom() {
    const t = peek();
    if (!t) throw new Error('Unexpected end of polynomial.');
    if (t.type === 'num') {
      consume();
      return [t.value];
    }
    if (t.type === 'var') {
      consume();
      return [0, 1];
    }
    if (t.type === '(') {
      consume();
      const inner = parseAddSub();
      if (!peek() || peek().type !== ')') {
        throw new Error('Missing closing parenthesis.');
      }
      consume();
      return inner;
    }
    throw new Error(`Unexpected token "${t.type}" in polynomial.`);
  }

  const result = trimPoly(parseAddSub());
  if (pos < tokens.length) {
    throw new Error(`Unexpected trailing input near "${tokens[pos].raw || tokens[pos].type}".`);
  }
  if (result.length - 1 < 2) {
    throw new Error('Polynomial must have degree at least 2 for quadratic factors.');
  }
  if (result.length - 1 > 16) {
    throw new Error('Please keep custom polynomials to degree 16 or lower.');
  }
  return result;
}

function tokenize(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if ('+-*^()'.includes(ch)) {
      tokens.push({ type: ch, raw: ch });
      i++;
    } else if (ch === 'x' || ch === 'X') {
      tokens.push({ type: 'var', raw: ch });
      i++;
    } else if ((ch >= '0' && ch <= '9') || ch === '.') {
      let j = i;
      while (j < expr.length && ((expr[j] >= '0' && expr[j] <= '9') || expr[j] === '.')) j++;
      // Optional scientific notation (e.g. 1e-8)
      if (j < expr.length && (expr[j] === 'e' || expr[j] === 'E')) {
        let k = j + 1;
        if (k < expr.length && (expr[k] === '+' || expr[k] === '-')) k++;
        let digits = 0;
        while (k < expr.length && expr[k] >= '0' && expr[k] <= '9') {
          k++;
          digits++;
        }
        if (digits > 0) j = k;
      }
      const val = Number(expr.slice(i, j));
      if (!Number.isFinite(val)) throw new Error(`Invalid number "${expr.slice(i, j)}".`);
      tokens.push({ type: 'num', value: val, raw: expr.slice(i, j) });
      i = j;
    } else {
      throw new Error(`Unsupported character "${ch}" in polynomial.`);
    }
  }
  return tokens;
}

function trimPoly(arr) {
  let end = arr.length - 1;
  while (end > 0 && Math.abs(arr[end]) < 1e-15) end--;
  return Float64Array.from(arr.slice(0, end + 1));
}

function polyAdd(a, b) {
  const n = Math.max(a.length, b.length);
  const out = new Array(n).fill(0);
  for (let i = 0; i < a.length; i++) out[i] += a[i];
  for (let i = 0; i < b.length; i++) out[i] += b[i];
  return out;
}

function polySub(a, b) {
  const n = Math.max(a.length, b.length);
  const out = new Array(n).fill(0);
  for (let i = 0; i < a.length; i++) out[i] += a[i];
  for (let i = 0; i < b.length; i++) out[i] -= b[i];
  return out;
}

function polyScale(a, c) {
  return a.map((v) => v * c);
}

function polyMul(a, b) {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      out[i + j] += a[i] * b[j];
    }
  }
  return out;
}

function polyPow(base, exp) {
  let res = [1];
  let cur = base;
  let e = exp;
  while (e > 0) {
    if (e & 1) res = polyMul(res, cur);
    e >>= 1;
    if (e > 0) cur = polyMul(cur, cur);
  }
  return res;
}

/**
 * Pretty-format ascending polynomial coefficients using Unicode superscripts.
 */
export function formatPolynomial(coeffs) {
  const sup = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
  const toSup = (n) => [...String(n)].map((d) => sup[Number(d)]).join('');

  const parts = [];
  for (let k = coeffs.length - 1; k >= 0; k--) {
    const c = coeffs[k];
    if (Math.abs(c) < 1e-14) continue;
    const neg = c < 0;
    const absC = Math.abs(c);
    const numStr =
      k > 0 && Math.abs(absC - 1) < 1e-12
        ? ''
        : Number.isInteger(absC)
        ? String(absC)
        : Number(absC.toPrecision(5)).toString();
    const xStr = k === 0 ? '' : k === 1 ? 'x' : `x${toSup(k)}`;
    if (parts.length === 0) {
      parts.push(`${neg ? '-' : ''}${numStr}${xStr}`);
    } else {
      parts.push(`${neg ? ' - ' : ' + '}${numStr}${xStr}`);
    }
  }
  return parts.length ? parts.join('') : '0';
}

/**
 * Format a quadratic factor x^2 - r*x - s into readable math text.
 */
export function formatQuadraticFactor(rRe, rIm, sRe, sIm) {
  const fmtNum = (v) => {
    if (Math.abs(v) < 1e-7) return '0';
    if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
    return Number(v.toFixed(4)).toString();
  };

  // Real factor
  if (Math.abs(rIm) < 1e-6 && Math.abs(sIm) < 1e-6) {
    let out = 'x²';
    const b = -rRe;
    const c = -sRe;
    if (Math.abs(b) >= 1e-6) {
      const sign = b < 0 ? ' - ' : ' + ';
      const mag = Math.abs(b);
      out += sign + (Math.abs(mag - 1) < 1e-6 ? '' : fmtNum(mag)) + 'x';
    }
    if (Math.abs(c) >= 1e-6) {
      const sign = c < 0 ? ' - ' : ' + ';
      out += sign + fmtNum(Math.abs(c));
    }
    return out;
  }

  // Complex factor: x² + (-r)x + (-s)
  const fmtComplex = (re, im) => {
    const hasRe = Math.abs(re) >= 1e-5;
    const hasIm = Math.abs(im) >= 1e-5;
    if (!hasRe && !hasIm) return null;
    if (!hasIm) return fmtNum(re);
    if (!hasRe) {
      const m = Math.abs(im);
      return `${im < 0 ? '-' : ''}${Math.abs(m - 1) < 1e-5 ? '' : fmtNum(m)}i`;
    }
    const m = Math.abs(im);
    return `(${fmtNum(re)}${im < 0 ? ' - ' : ' + '}${Math.abs(m - 1) < 1e-5 ? '' : fmtNum(m)}i)`;
  };

  let out = 'x²';
  const bx = fmtComplex(-rRe, -rIm);
  if (bx) out += (bx.startsWith('-') ? ` - ${bx.slice(1)}` : ` + ${bx}`) + 'x';
  const cx = fmtComplex(-sRe, -sIm);
  if (cx) out += cx.startsWith('-') ? ` - ${cx.slice(1)}` : ` + ${cx}`;
  return out;
}

/**
 * Find all complex roots of a real or complex polynomial via Aberth-Ehrlich iteration.
 * Handles exact zero roots cleanly by factoring out x^k first.
 */
export function findRoots(coeffsRe, coeffsIm = null) {
  const n = coeffsRe.length - 1;
  const cRe = Array.from(coeffsRe);
  const cIm = coeffsIm ? Array.from(coeffsIm) : new Array(n + 1).fill(0);

  // Strip trailing zero leading coefficients
  while (cRe.length > 1 && Math.hypot(cRe[cRe.length - 1], cIm[cIm.length - 1]) < 1e-15) {
    cRe.pop();
    cIm.pop();
  }

  const roots = [];

  // Factor out x = 0 roots exactly
  let zeroCount = 0;
  while (cRe.length > 1 && Math.hypot(cRe[0], cIm[0]) < 1e-15) {
    cRe.shift();
    cIm.shift();
    roots.push({ re: 0, im: 0 });
    zeroCount++;
  }

  const deg = cRe.length - 1;
  if (deg === 0) return roots;
  if (deg === 1) {
    // a1*x + a0 = 0 => x = -a0/a1
    const den = cRe[1] * cRe[1] + cIm[1] * cIm[1];
    roots.push({
      re: -(cRe[0] * cRe[1] + cIm[0] * cIm[1]) / den,
      im: -(cIm[0] * cRe[1] - cRe[0] * cIm[1]) / den,
    });
    return roots;
  }

  // Normalize to monic polynomial
  const leadRe = cRe[deg], leadIm = cIm[deg];
  const leadDen = leadRe * leadRe + leadIm * leadIm;
  const mRe = new Float64Array(deg + 1);
  const mIm = new Float64Array(deg + 1);
  for (let k = 0; k <= deg; k++) {
    mRe[k] = (cRe[k] * leadRe + cIm[k] * leadIm) / leadDen;
    mIm[k] = (cIm[k] * leadRe - cRe[k] * leadIm) / leadDen;
  }

  // Cauchy root bound for initial circle radius
  let maxCoeff = 0;
  for (let k = 0; k < deg; k++) {
    const mag = Math.hypot(mRe[k], mIm[k]);
    if (mag > maxCoeff) maxCoeff = mag;
  }
  const radius = 1 + maxCoeff;

  // Center at -a_{n-1}/n and place roots on asymmetric circle
  const cenRe = -mRe[deg - 1] / deg;
  const cenIm = -mIm[deg - 1] / deg;
  const zRe = new Float64Array(deg);
  const zIm = new Float64Array(deg);
  for (let i = 0; i < deg; i++) {
    const angle = (2 * Math.PI * i) / deg + 0.1234567;
    const r = radius * (0.85 + 0.3 * ((i * 0.6180339) % 1));
    zRe[i] = cenRe + r * Math.cos(angle);
    zIm[i] = cenIm + r * Math.sin(angle);
  }

  // Aberth-Ehrlich simultaneous iteration
  for (let iter = 0; iter < 500; iter++) {
    let maxStep = 0;
    for (let i = 0; i < deg; i++) {
      const xr = zRe[i], xi = zIm[i];
      // Evaluate p(z) and p'(z) via Horner
      let pRe = mRe[deg], pIm = mIm[deg];
      let dpRe = 0, dpIm = 0;
      for (let k = deg - 1; k >= 0; k--) {
        const ndpRe = dpRe * xr - dpIm * xi + pRe;
        const ndpIm = dpRe * xi + dpIm * xr + pIm;
        dpRe = ndpRe; dpIm = ndpIm;

        const npRe = pRe * xr - pIm * xi + mRe[k];
        const npIm = pRe * xi + pIm * xr + mIm[k];
        pRe = npRe; pIm = npIm;
      }

      const pMag = Math.hypot(pRe, pIm);
      if (pMag < 1e-14) continue;

      const dpDen = dpRe * dpRe + dpIm * dpIm;
      if (dpDen < 1e-30) continue;

      // Newton step w = p / p'
      const wRe = (pRe * dpRe + pIm * dpIm) / dpDen;
      const wIm = (pIm * dpRe - pRe * dpIm) / dpDen;

      // Sum_{j != i} 1 / (z_i - z_j)
      let sRe = 0, sIm = 0;
      for (let j = 0; j < deg; j++) {
        if (j === i) continue;
        const dr = xr - zRe[j];
        const di = xi - zIm[j];
        const d2 = dr * dr + di * di;
        if (d2 > 1e-30) {
          sRe += dr / d2;
          sIm -= di / d2;
        }
      }

      // denom = 1 - w * sum
      const dRe = 1 - (wRe * sRe - wIm * sIm);
      const dIm = -(wRe * sIm + wIm * sRe);
      const d2 = dRe * dRe + dIm * dIm;
      if (d2 < 1e-30) continue;

      const stepRe = (wRe * dRe + wIm * dIm) / d2;
      const stepIm = (wIm * dRe - wRe * dIm) / d2;

      zRe[i] -= stepRe;
      zIm[i] -= stepIm;
      const st = Math.hypot(stepRe, stepIm);
      if (st > maxStep) maxStep = st;
    }
    if (maxStep < 1e-13) break;
  }

  for (let i = 0; i < deg; i++) {
    roots.push({
      re: Math.abs(zRe[i]) < 1e-11 ? 0 : zRe[i],
      im: Math.abs(zIm[i]) < 1e-11 ? 0 : zIm[i],
    });
  }
  return roots;
}

/**
 * Enumerate all distinct quadratic factors x^2 - r*x - s of a polynomial
 * from its complex roots.
 *
 * @param {Float64Array|number[]} coeffsRe
 * @param {boolean} realOnly - If true, keep only real quadratic factors
 */
export function discoverQuadraticFactors(coeffsRe, realOnly = true) {
  const roots = findRoots(coeffsRe);
  const candidates = [];

  for (let i = 0; i < roots.length; i++) {
    for (let j = i + 1; j < roots.length; j++) {
      // (x - z_i)(x - z_j) = x^2 - (z_i + z_j)x + z_i*z_j => r = z_i + z_j, s = -z_i*z_j
      let rRe = roots[i].re + roots[j].re;
      let rIm = roots[i].im + roots[j].im;
      let sRe = -(roots[i].re * roots[j].re - roots[i].im * roots[j].im);
      let sIm = -(roots[i].re * roots[j].im + roots[i].im * roots[j].re);

      if (Math.abs(rRe) < 1e-8) rRe = 0;
      if (Math.abs(rIm) < 1e-8) rIm = 0;
      if (Math.abs(sRe) < 1e-8) sRe = 0;
      if (Math.abs(sIm) < 1e-8) sIm = 0;

      if (realOnly && (Math.abs(rIm) > 1e-4 || Math.abs(sIm) > 1e-4)) {
        continue;
      }
      if (realOnly) {
        rIm = 0;
        sIm = 0;
      }

      // Deduplicate closely clustered factors (arising from multiple roots)
      const dup = candidates.some((c) => {
        const d = Math.hypot(c.rRe - rRe, c.rIm - rIm, c.sRe - sRe, c.sIm - sIm);
        return d < 1e-3;
      });
      if (!dup) {
        candidates.push({ rRe, rIm, sRe, sIm });
      }
    }
  }

  // Sort deterministically: highest s first (sky factor first), then by |r|, then r
  candidates.sort((a, b) => {
    if (Math.abs(b.sRe - a.sRe) > 1e-4) return b.sRe - a.sRe;
    if (Math.abs(Math.abs(a.rRe) - Math.abs(b.rRe)) > 1e-4) return Math.abs(a.rRe) - Math.abs(b.rRe);
    if (Math.abs(b.rRe - a.rRe) > 1e-4) return b.rRe - a.rRe;
    return b.rIm - a.rIm;
  });

  // Assign colors (white for the highest axial factor if > 2 factors, or B&W if exactly 2)
  return candidates.map((f, idx) => {
    let color;
    if (candidates.length === 2) {
      color = idx === 0 ? 'white' : 'black';
    } else {
      color = DEFAULT_FACTOR_COLORS[idx % DEFAULT_FACTOR_COLORS.length];
    }
    return {
      ...f,
      label: formatQuadraticFactor(f.rRe, f.rIm, f.sRe, f.sIm),
      color,
    };
  });
}
