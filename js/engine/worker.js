/**
 * Module Web Worker for parallel Float64 Bairstow tile rendering.
 * Computes a horizontal strip [yStart, yEnd) and transfers RGBA pixels +
 * raw (basinIdx, iterations) buffers back to the main thread with zero copy.
 */

import {
  iterateReal,
  iterateComplex,
  matchFactorReal,
  matchFactorComplex,
  STATUS_CONVERGED,
  STATUS_SINGULAR,
} from '../math/bairstow.js';
import { mapPixelColor, preparePaletteContext } from '../math/palettes.js';

const realOut = { status: 0, iterations: 0, r: 0, s: 0, b0: 0, b1: 0 };
const complexOut = { status: 0, iterations: 0, rRe: 0, rIm: 0, sRe: 0, sIm: 0 };

self.onmessage = function (ev) {
  const {
    jobId,
    pass,
    tileId,
    width,
    height,
    yStart,
    yEnd,
    window: win,
    coeffsRe,
    coeffsIm,
    sliceMode,
    fixedRe,
    fixedIm,
    factors,
    algorithm,
    renderMode,
    colorScheme,
    shadedBasinIdx,
    maxIter,
    tol,
    matchRadius,
  } = ev.data;

  const stripH = yEnd - yStart;
  const count = width * stripH;
  const pixels = new Uint32Array(count);
  const basins = new Int8Array(count);
  const iters = new Uint16Array(count);

  const [xMin, xMax, yMin, yMax] = win;
  const dx = (xMax - xMin) / width;
  const dy = (yMax - yMin) / height;

  const froberg = algorithm === 'froberg';
  const paletteCtx = preparePaletteContext(factors, colorScheme || 'vga');
  const mRadius = matchRadius || 1e-2;

  const aRe = coeffsRe instanceof Float64Array ? coeffsRe : Float64Array.from(coeffsRe);
  const aIm = coeffsIm
    ? coeffsIm instanceof Float64Array
      ? coeffsIm
      : Float64Array.from(coeffsIm)
    : new Float64Array(aRe.length);

  let idx = 0;

  if (sliceMode === 'real-rs') {
    for (let py = yStart; py < yEnd; py++) {
      const s0 = yMax - (py + 0.5) * dy;
      for (let px = 0; px < width; px++) {
        const r0 = xMin + (px + 0.5) * dx;
        iterateReal(aRe, r0, s0, maxIter, tol, froberg, realOut);

        let basinIdx;
        if (realOut.status === STATUS_CONVERGED) {
          basinIdx = matchFactorReal(realOut.r, realOut.s, factors, mRadius);
          if (basinIdx < 0) basinIdx = -3;
        } else if (realOut.status === STATUS_SINGULAR) {
          basinIdx = -2;
        } else {
          basinIdx = -1;
        }

        const it = realOut.iterations;
        basins[idx] = basinIdx;
        iters[idx] = it;
        pixels[idx] = mapPixelColor(basinIdx, it, maxIter, paletteCtx, renderMode, shadedBasinIdx);
        idx++;
      }
    }
  } else if (sliceMode === 'complex-r') {
    const sRe = fixedRe || 0;
    const sIm = fixedIm || 0;
    for (let py = yStart; py < yEnd; py++) {
      const rIm = yMax - (py + 0.5) * dy;
      for (let px = 0; px < width; px++) {
        const rRe = xMin + (px + 0.5) * dx;
        iterateComplex(aRe, aIm, rRe, rIm, sRe, sIm, maxIter, tol, froberg, complexOut);

        let basinIdx;
        if (complexOut.status === STATUS_CONVERGED) {
          basinIdx = matchFactorComplex(
            complexOut.rRe,
            complexOut.rIm,
            complexOut.sRe,
            complexOut.sIm,
            factors,
            mRadius
          );
          if (basinIdx < 0) basinIdx = -3;
        } else if (complexOut.status === STATUS_SINGULAR) {
          basinIdx = -2;
        } else {
          basinIdx = -1;
        }

        const it = complexOut.iterations;
        basins[idx] = basinIdx;
        iters[idx] = it;
        pixels[idx] = mapPixelColor(basinIdx, it, maxIter, paletteCtx, renderMode, shadedBasinIdx);
        idx++;
      }
    }
  } else {
    // complex-s slice: fixed r, varying s = (sRe, sIm)
    const rRe = fixedRe || 0;
    const rIm = fixedIm || 0;
    for (let py = yStart; py < yEnd; py++) {
      const sIm = yMax - (py + 0.5) * dy;
      for (let px = 0; px < width; px++) {
        const sRe = xMin + (px + 0.5) * dx;
        iterateComplex(aRe, aIm, rRe, rIm, sRe, sIm, maxIter, tol, froberg, complexOut);

        let basinIdx;
        if (complexOut.status === STATUS_CONVERGED) {
          basinIdx = matchFactorComplex(
            complexOut.rRe,
            complexOut.rIm,
            complexOut.sRe,
            complexOut.sIm,
            factors,
            mRadius
          );
          if (basinIdx < 0) basinIdx = -3;
        } else if (complexOut.status === STATUS_SINGULAR) {
          basinIdx = -2;
        } else {
          basinIdx = -1;
        }

        const it = complexOut.iterations;
        basins[idx] = basinIdx;
        iters[idx] = it;
        pixels[idx] = mapPixelColor(basinIdx, it, maxIter, paletteCtx, renderMode, shadedBasinIdx);
        idx++;
      }
    }
  }

  self.postMessage(
    {
      jobId,
      pass,
      tileId,
      width,
      yStart,
      yEnd,
      pixels,
      basins,
      iters,
    },
    [pixels.buffer, basins.buffer, iters.buffer]
  );
};
