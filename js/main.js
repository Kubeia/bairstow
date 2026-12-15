/**
 * Main application entry point: manages state, URL hash serialization,
 * keyboard shortcuts, and coordinates Viewport, Overlay, Renderer, and UIControls.
 */

import { EXAMPLES, getExampleById, buildExample35Params } from './presets/examples.js';
import {
  parsePolynomial,
  formatPolynomial,
  discoverQuadraticFactors,
} from './math/polynomial.js';
import {
  traceOrbit,
  matchFactorReal,
  matchFactorComplex,
  STATUS_CONVERGED,
  STATUS_SINGULAR,
} from './math/bairstow.js';
import { COLOR_SCHEMES, COLOR_SCHEME_LIST, resolveRGB, rgbToHex } from './math/palettes.js';
import { FractalRenderer } from './engine/renderer.js';
import { ViewportController } from './ui/viewport.js';
import { OverlayRenderer, formatCoord } from './ui/overlay.js';
import { UIControls } from './ui/controls.js';

const fractalCanvas = document.getElementById('fractal-canvas');
const overlayCanvas = document.getElementById('overlay-canvas');
const stageEl = document.getElementById('stage');
const frameEl = document.getElementById('canvas-frame');

const state = {
  presetId: 1,
  polynomialText: '',
  coeffsRe: [-1, 0, 0, 0, 1],
  coeffsIm: null,
  sliceMode: 'real-rs',
  fixedRe: 0,
  fixedIm: 0,
  algorithm: 'mathews',
  window: [-2, 2, -3, 1],
  baseWindow: [-2, 2, -3, 1],
  factors: [],
  colorScheme: 'vga',
  renderMode: 'report-flat',
  shadedBasinIdx: 0,
  maxIter: 120,
  tol: 1e-7,
  matchRadius: 1e-2,
  epsilon: 1e-8,
  comment: '',
  errata: null,
  related: [],

  // View & Overlay toggles
  showFixedPoints: false,
  showAxes: false,
  vgaMode: false,
  frameMode: 'report', // 'report' | 'full'
  interactionMode: 'pan', // 'pan' | 'box' | 'orbit'

  // Live & pinned orbit
  hoverOrbit: null,
  pinnedOrbit: null,

  // Zoom history
  history: [],
  historyIdx: -1,
};

let renderer;
let viewport;
let overlay;
let ui;
let exportAbortController = null;

function cloneFactors(list) {
  return list.map((f) => ({ ...f, baseColor: f.baseColor || f.color }));
}

function pushHistory(win) {
  const prev = state.history[state.historyIdx];
  if (prev && prev.every((v, i) => v === win[i])) return;
  state.history = state.history.slice(0, state.historyIdx + 1);
  state.history.push([...win]);
  if (state.history.length > 50) {
    state.history.shift();
  }
  state.historyIdx = state.history.length - 1;
}

function getRenderConfig(widthOverride = null, heightOverride = null) {
  return {
    width: widthOverride || viewport.pixelWidth,
    height: heightOverride || viewport.pixelHeight,
    window: [...state.window],
    coeffsRe: state.coeffsRe,
    coeffsIm: state.coeffsIm,
    sliceMode: state.sliceMode,
    fixedRe: state.fixedRe,
    fixedIm: state.fixedIm,
    factors: state.factors,
    algorithm: state.algorithm,
    renderMode: state.renderMode,
    colorScheme: state.colorScheme,
    shadedBasinIdx: state.shadedBasinIdx,
    maxIter: state.maxIter,
    tol: state.tol,
    matchRadius: state.matchRadius,
  };
}

function triggerRender(opts = {}) {
  renderer.render(getRenderConfig(), opts);
  drawOverlay();
}

function drawOverlay() {
  const activeOrbit = state.pinnedOrbit || (state.interactionMode === 'orbit' ? state.hoverOrbit : null);
  overlay.draw({
    factors: state.factors,
    sliceMode: state.sliceMode,
    showAxes: state.showAxes,
    showFixedPoints: state.showFixedPoints,
    colorScheme: state.colorScheme,
    orbit: activeOrbit,
    boxRect: viewport.getBoxRect(),
  });
}

function syncUI() {
  ui.syncState({
    ...state,
    historyLen: state.history.length,
  });
}

function applyCustomSwatchColors(colorsParam) {
  if (!colorsParam) return;
  for (const pair of colorsParam.split(',')) {
    const [idxStr, hex] = pair.split(':');
    const idx = Number(idxStr);
    if (
      Number.isInteger(idx) &&
      idx >= 0 &&
      idx < state.factors.length &&
      /^[0-9a-fA-F]{6}$/.test(hex || '')
    ) {
      state.factors[idx].color = `#${hex.toLowerCase()}`;
    }
  }
}

function loadExample(id, opts = {}) {
  const ex = getExampleById(id);
  state.presetId = ex.id;
  state.polynomialText = ex.polynomialText;
  state.coeffsRe = [...ex.coeffsRe];
  state.coeffsIm = null;
  state.sliceMode = ex.sliceMode;
  state.fixedRe = ex.fixedRe ?? 0;
  state.fixedIm = ex.fixedIm ?? 0;
  state.algorithm = ex.algorithm;
  state.window = opts.window ? [...opts.window] : [...ex.window];
  state.baseWindow = [...ex.window];
  state.factors = cloneFactors(ex.factors);
  state.renderMode = opts.renderMode || ex.renderMode;
  state.shadedBasinIdx = ex.shadedBasinIdx ?? 0;
  state.maxIter = ex.maxIter;
  state.tol = ex.tol;
  state.matchRadius = ex.matchRadius || 1e-2;
  state.epsilon = 1e-8;
  state.comment = ex.comment;
  state.errata = ex.errata || null;
  state.related = ex.related || [];
  state.pinnedOrbit = null;
  state.hoverOrbit = null;

  state.history = [[...state.window]];
  state.historyIdx = 0;

  viewport.setWindow(state.baseWindow, true);
  if (opts.window) {
    viewport.setWindow(state.window, false);
  }
  viewport.resize(state.frameMode === 'full');
  state.window = [...viewport.window];

  ui.setPolyError('');
  ui.els.customPolyInput.value =
    ex.id === 35
      ? formatPolynomial(ex.coeffsRe)
      : ex.polynomialText.replace(/\s*\(.*\)$/, '');
  syncUI();
  if (!opts.skipRender) triggerRender();
  if (!opts.skipHash) updateUrlHash();
}

function applyCustomPolynomial(exprText, opts = {}) {
  try {
    const coeffs = parsePolynomial(exprText);
    const realOnly = state.sliceMode === 'real-rs';
    const factors = discoverQuadraticFactors(coeffs, realOnly);
    if (factors.length === 0) {
      ui.setPolyError(
        realOnly
          ? 'No real quadratic factors found. Try switching to Complex r-plane or s-plane.'
          : 'No quadratic factors found.'
      );
      return false;
    }

    // Compute sensible auto-window containing all discovered fixed points
    let maxCoord = 1.8;
    for (const f of factors) {
      const a =
        state.sliceMode === 'real-rs'
          ? Math.max(Math.abs(f.rRe), Math.abs(f.sRe))
          : Math.max(Math.abs(f.rRe), Math.abs(f.rIm), Math.abs(f.sRe), Math.abs(f.sIm));
      if (a > maxCoord) maxCoord = a;
    }
    const r = Math.ceil(maxCoord * 1.6 * 10) / 10;
    const win = state.sliceMode === 'real-rs' ? [-r * (4 / 3), r * (4 / 3), -r, r] : [-r, r, -r, r];

    state.presetId = null;
    state.coeffsRe = Array.from(coeffs);
    state.coeffsIm = null;
    state.polynomialText = formatPolynomial(coeffs);
    state.factors = cloneFactors(factors);
    state.window = opts.window ? [...opts.window] : win;
    state.baseWindow = [...win];
    state.matchRadius = 1e-2;
    state.renderMode =
      opts.renderMode ||
      (factors.length === 2
        ? 'report-flat'
        : state.renderMode === 'report-shaded-basin'
        ? 'report-flat'
        : state.renderMode);
    state.comment = `Custom degree-${coeffs.length - 1} polynomial with ${factors.length} discovered ${realOnly ? 'real' : 'complex'} quadratic factor${factors.length === 1 ? '' : 's'}.`;
    state.errata = null;
    state.related = [];
    state.pinnedOrbit = null;
    state.hoverOrbit = null;

    state.history = [[...state.window]];
    state.historyIdx = 0;

    viewport.setWindow(state.baseWindow, true);
    if (opts.window) {
      viewport.setWindow(state.window, false);
    }
    viewport.resize(state.frameMode === 'full');
    state.window = [...viewport.window];

    ui.setPolyError('');
    syncUI();
    if (!opts.skipRender) triggerRender();
    if (!opts.skipHash) updateUrlHash();
    return true;
  } catch (err) {
    ui.setPolyError(err.message || 'Could not parse polynomial.');
    return false;
  }
}

function inspectPoint(x, y, computeFullOrbit = false) {
  const orb = traceOrbit({
    coeffsRe: state.coeffsRe,
    coeffsIm: state.coeffsIm || new Float64Array(state.coeffsRe.length),
    sliceMode: state.sliceMode,
    x0: x,
    y0: y,
    fixedRe: state.fixedRe,
    fixedIm: state.fixedIm,
    maxIter: computeFullOrbit ? Math.min(state.maxIter, 120) : state.maxIter,
    tol: state.tol,
    froberg: state.algorithm === 'froberg',
  });

  const last = orb.points[orb.points.length - 1];
  let factorIdx = -1;
  if (orb.status === STATUS_CONVERGED && last) {
    factorIdx =
      state.sliceMode === 'real-rs'
        ? matchFactorReal(last.rRe, last.sRe, state.factors, state.matchRadius)
        : matchFactorComplex(last.rRe, last.rIm, last.sRe, last.sIm, state.factors, state.matchRadius);
  }

  const [xMin, xMax, yMin, yMax] = state.window;
  const xName =
    state.sliceMode === 'real-rs' ? 'r₀' : state.sliceMode === 'complex-r' ? 'Re(r₀)' : 'Re(s₀)';
  const yName =
    state.sliceMode === 'real-rs' ? 's₀' : state.sliceMode === 'complex-r' ? 'Im(r₀)' : 'Im(s₀)';
  const xStr = formatCoord(x, xMax - xMin);
  const yStr = formatCoord(y, yMax - yMin);

  if (factorIdx >= 0) {
    const f = state.factors[factorIdx];
    ui.updateCursorReadout({
      xName,
      yName,
      xStr,
      yStr,
      factorLabel: f.label,
      colorHex: rgbToHex(resolveRGB(f.color, state.colorScheme)),
      iterations: orb.iterations,
    });
  } else {
    ui.updateCursorReadout({
      xName,
      yName,
      xStr,
      yStr,
      factorLabel: null,
      statusText:
        orb.status === STATUS_SINGULAR
          ? 'Singular (D = 0)'
          : orb.status === STATUS_CONVERGED
          ? 'Other factor'
          : 'Non-convergent',
      iterations: orb.iterations,
    });
  }

  return orb;
}

function updateUrlHash() {
  const params = new URLSearchParams();
  if (state.presetId !== null) {
    const ex = getExampleById(state.presetId);
    params.set('ex', String(state.presetId));
    if (state.algorithm !== ex.algorithm) params.set('algo', state.algorithm);
    if (state.sliceMode !== ex.sliceMode) params.set('slice', state.sliceMode);
    if (
      state.sliceMode !== 'real-rs' &&
      (state.fixedRe !== (ex.fixedRe ?? 0) || state.fixedIm !== (ex.fixedIm ?? 0))
    ) {
      params.set('fix', `${state.fixedRe},${state.fixedIm}`);
    }
    if (state.presetId === 35 && Math.abs(state.epsilon - 1e-8) > 1e-12) {
      params.set('eps', Number(state.epsilon.toPrecision(6)).toString());
    }
    if (state.maxIter !== ex.maxIter) params.set('iter', String(state.maxIter));
    if (Math.abs(Math.log10(state.tol) - Math.log10(ex.tol)) > 0.05) {
      params.set('tol', state.tol.toExponential(0));
    }
  } else {
    params.set('poly', state.coeffsRe.join(','));
    if (state.algorithm !== 'mathews') params.set('algo', state.algorithm);
    if (state.sliceMode !== 'real-rs') params.set('slice', state.sliceMode);
    if (state.sliceMode !== 'real-rs' && (state.fixedRe !== 0 || state.fixedIm !== 0)) {
      params.set('fix', `${state.fixedRe},${state.fixedIm}`);
    }
    if (state.maxIter !== 150) params.set('iter', String(state.maxIter));
    if (Math.abs(Math.log10(state.tol) - Math.log10(1e-7)) > 0.05) {
      params.set('tol', state.tol.toExponential(0));
    }
  }

  if (state.colorScheme !== 'vga') params.set('scheme', state.colorScheme);
  params.set('mode', state.renderMode);
  params.set('win', state.window.map((n) => Number(n.toPrecision(10))).join(','));

  if (state.showFixedPoints) params.set('fp', '1');
  if (state.showAxes) params.set('axes', '1');
  if (state.vgaMode) params.set('vga', '1');
  if (state.frameMode === 'full') params.set('frame', 'full');

  const customSwatches = [];
  state.factors.forEach((f, idx) => {
    if (typeof f.color === 'string' && f.color.startsWith('#') && f.color.length === 7) {
      customSwatches.push(`${idx}:${f.color.slice(1)}`);
    }
  });
  if (customSwatches.length > 0) {
    params.set('colors', customSwatches.join(','));
  }

  history.replaceState(null, '', '#' + params.toString());
}

function loadFromUrlHash() {
  if (!location.hash || location.hash.length < 2) {
    loadExample(1, { skipHash: true });
    return;
  }
  try {
    const params = new URLSearchParams(location.hash.slice(1));
    const winStr = params.get('win');
    const win = winStr ? winStr.split(',').map(Number) : null;
    const validWin =
      win && win.length === 4 && win.every(Number.isFinite) && win[1] > win[0] && win[3] > win[2]
        ? win
        : null;

    const schemeParam = params.get('scheme');
    if (schemeParam && COLOR_SCHEMES[schemeParam]) {
      state.colorScheme = schemeParam;
    }

    // View toggles restored prior to viewport sizing
    state.showFixedPoints = params.get('fp') === '1';
    state.showAxes = params.get('axes') === '1';
    state.vgaMode = params.get('vga') === '1';
    state.frameMode = params.get('frame') === 'full' ? 'full' : 'report';
    viewport.vgaMode = state.vgaMode;
    viewport.frameMode = state.frameMode;

    const validSlices = new Set(['real-rs', 'complex-r', 'complex-s']);
    const sliceParam = params.get('slice');
    const algoParam = params.get('algo');
    const modeParam = params.get('mode') || undefined;
    const fixStr = params.get('fix');
    const iterParam = Number(params.get('iter'));
    const tolParam = Number(params.get('tol'));
    const epsParam = Number(params.get('eps'));

    if (params.has('ex')) {
      const id = Number(params.get('ex'));
      loadExample(id, {
        window: validWin,
        renderMode: modeParam,
        skipHash: true,
        skipRender: true,
      });

      if (algoParam === 'mathews' || algoParam === 'froberg') {
        state.algorithm = algoParam;
      }
      if (sliceParam && validSlices.has(sliceParam) && sliceParam !== state.sliceMode) {
        state.sliceMode = sliceParam;
        const discovered = discoverQuadraticFactors(state.coeffsRe, sliceParam === 'real-rs');
        if (discovered.length > 0) {
          state.factors = cloneFactors(discovered);
        }
      }
      if (fixStr) {
        const [re, im] = fixStr.split(',').map(Number);
        if (Number.isFinite(re)) state.fixedRe = re;
        if (Number.isFinite(im)) state.fixedIm = im;
      }
      if (state.presetId === 35 && Number.isFinite(epsParam) && epsParam > 0) {
        state.epsilon = Math.max(1e-12, Math.min(2, epsParam));
        const p = buildExample35Params(state.epsilon);
        state.coeffsRe = p.coeffsRe;
        state.factors = cloneFactors(p.factors);
        state.matchRadius = p.matchRadius;
        state.tol = p.tol;
      }
      if (Number.isFinite(iterParam) && iterParam >= 40 && iterParam <= 600) {
        state.maxIter = Math.round(iterParam);
      }
      if (Number.isFinite(tolParam) && tolParam >= 1e-12 && tolParam <= 1e-4) {
        state.tol = tolParam;
      }
      applyCustomSwatchColors(params.get('colors'));

      viewport.resize(state.frameMode === 'full');
      state.window = [...viewport.window];
      syncUI();
      triggerRender();
      return;
    }

    if (params.has('poly')) {
      const coeffs = params.get('poly').split(',').map(Number);
      if (coeffs.length >= 3 && coeffs.every(Number.isFinite)) {
        state.sliceMode = sliceParam && validSlices.has(sliceParam) ? sliceParam : 'real-rs';
        state.algorithm = algoParam === 'froberg' ? 'froberg' : 'mathews';
        if (fixStr) {
          const [re, im] = fixStr.split(',').map(Number);
          if (Number.isFinite(re)) state.fixedRe = re;
          if (Number.isFinite(im)) state.fixedIm = im;
        }
        const ok = applyCustomPolynomial(coeffs.slice().reverse().join(', '), {
          window: validWin,
          renderMode: modeParam,
          skipHash: true,
          skipRender: true,
        });
        if (ok) {
          if (Number.isFinite(iterParam) && iterParam >= 40 && iterParam <= 600) {
            state.maxIter = Math.round(iterParam);
          }
          if (Number.isFinite(tolParam) && tolParam >= 1e-12 && tolParam <= 1e-4) {
            state.tol = tolParam;
          }
          applyCustomSwatchColors(params.get('colors'));
          syncUI();
          triggerRender();
          return;
        }
      }
    }
  } catch (e) {
    console.warn('Could not restore URL hash:', e);
  }
  loadExample(1, { skipHash: true });
}

function cycleColorScheme() {
  const idx = COLOR_SCHEME_LIST.findIndex((s) => s.id === state.colorScheme);
  const next = COLOR_SCHEME_LIST[(idx + 1) % COLOR_SCHEME_LIST.length];
  ui.h.onColorSchemeChange(next.id);
  ui.showToast(`Palette: ${next.name}`);
}

// ==================== INITIALIZATION ====================

renderer = new FractalRenderer(fractalCanvas, (status) => {
  ui.updateEngineStatus(status);
});

viewport = new ViewportController(stageEl, frameEl, fractalCanvas, overlayCanvas, {
  onWindowPreview(win) {
    state.window = [...win];
    ui.syncWindowReadout(state);
    triggerRender({ previewOnly: true });
  },
  onWindowCommit(win) {
    state.window = [...win];
    pushHistory(state.window);
    syncUI();
    triggerRender();
    updateUrlHash();
  },
  onOverlayUpdate() {
    drawOverlay();
  },
  onHover(x, y) {
    const orb = inspectPoint(x, y, state.interactionMode === 'orbit');
    if (state.interactionMode === 'orbit') {
      state.hoverOrbit = orb;
      drawOverlay();
    }
  },
  onHoverEnd() {
    ui.updateCursorReadout(null);
    if (state.hoverOrbit) {
      state.hoverOrbit = null;
      drawOverlay();
    }
  },
  onOrbitPin(x, y) {
    state.pinnedOrbit = inspectPoint(x, y, true);
    syncUI();
    drawOverlay();
  },
});

overlay = new OverlayRenderer(overlayCanvas, viewport);

ui = new UIControls({
  onSelectExample(id) {
    loadExample(id);
  },
  onStepExample(delta) {
    const cur = state.presetId || 1;
    let next = cur + delta;
    if (next < 1) next = EXAMPLES.length;
    if (next > EXAMPLES.length) next = 1;
    loadExample(next);
  },
  onFilterExamples() {
    ui.renderExampleList(state.presetId, state.colorScheme);
  },
  onEpsilonChange(eps, isDragging) {
    state.epsilon = eps;
    const p = buildExample35Params(eps);
    state.coeffsRe = p.coeffsRe;
    state.factors = cloneFactors(p.factors);
    state.matchRadius = p.matchRadius;
    state.tol = p.tol;
    syncUI();
    triggerRender({ previewOnly: isDragging });
    if (!isDragging) updateUrlHash();
  },
  onFactorColorChange(idx, hex) {
    if (!state.factors[idx]) return;
    state.factors[idx].color = hex;
    ui.syncFactorSwatch(idx, hex);
    const ok = renderer.recolorCached(
      state.factors,
      state.renderMode,
      state.colorScheme,
      state.shadedBasinIdx
    );
    if (!ok) triggerRender({ skipPreview: true });
    drawOverlay();
    updateUrlHash();
  },
  onColorSchemeChange(schemeId) {
    if (!COLOR_SCHEMES[schemeId]) return;
    state.colorScheme = schemeId;
    // Restore semantic color slots so all basins adopt the newly chosen scheme
    state.factors.forEach((f) => {
      if (f.baseColor) f.color = f.baseColor;
    });
    syncUI();
    const ok = renderer.recolorCached(
      state.factors,
      state.renderMode,
      state.colorScheme,
      state.shadedBasinIdx
    );
    if (!ok) triggerRender({ skipPreview: true });
    drawOverlay();
    updateUrlHash();
  },
  onCyclePalette() {
    cycleColorScheme();
  },
  onCustomPolynomial(expr) {
    applyCustomPolynomial(expr);
  },
  onAlgorithmChange(algo) {
    if (state.algorithm === algo) return;
    state.algorithm = algo;
    state.pinnedOrbit = null;
    syncUI();
    triggerRender();
    updateUrlHash();
  },
  onSliceChange(sliceMode) {
    if (state.sliceMode === sliceMode) return;
    state.sliceMode = sliceMode;
    // Re-discover factors for the new domain (real vs complex)
    const realOnly = sliceMode === 'real-rs';
    const discovered = discoverQuadraticFactors(state.coeffsRe, realOnly);
    if (discovered.length > 0) {
      state.factors = cloneFactors(discovered);
    }
    state.pinnedOrbit = null;
    syncUI();
    triggerRender();
    updateUrlHash();
  },
  onFixedParamChange(re, im) {
    state.fixedRe = re;
    state.fixedIm = im;
    state.pinnedOrbit = null;
    triggerRender();
    updateUrlHash();
  },
  onMaxIterChange(val) {
    state.maxIter = val;
    triggerRender();
    updateUrlHash();
  },
  onTolChange(val) {
    state.tol = val;
    triggerRender();
    updateUrlHash();
  },
  onManualWindow(win) {
    state.window = [...win];
    pushHistory(win);
    viewport.setWindow(win, state.frameMode === 'report');
    viewport.resize(state.frameMode === 'full');
    state.window = [...viewport.window];
    syncUI();
    triggerRender();
    updateUrlHash();
  },
  onToolChange(tool) {
    state.interactionMode = tool;
    viewport.setInteractionMode(tool);
    if (tool !== 'orbit') state.hoverOrbit = null;
    syncUI();
    drawOverlay();
  },
  onClearOrbit() {
    state.pinnedOrbit = null;
    syncUI();
    drawOverlay();
  },
  onZoomStep(factor) {
    if (viewport.zoomBy(factor)) {
      state.window = [...viewport.window];
      pushHistory(state.window);
      syncUI();
      triggerRender();
      updateUrlHash();
    }
  },
  onHistoryStep(delta) {
    const nextIdx = state.historyIdx + delta;
    if (nextIdx < 0 || nextIdx >= state.history.length) return;
    state.historyIdx = nextIdx;
    state.window = [...state.history[nextIdx]];
    viewport.setWindow(state.window, false);
    syncUI();
    triggerRender();
    updateUrlHash();
  },
  onResetView() {
    state.window = [...state.baseWindow];
    viewport.setWindow(state.window, true);
    viewport.resize(state.frameMode === 'full');
    state.window = [...viewport.window];
    pushHistory(state.window);
    syncUI();
    triggerRender();
    updateUrlHash();
  },
  onRenderModeChange(mode) {
    state.renderMode = mode;
    syncUI();
    const ok = renderer.recolorCached(
      state.factors,
      state.renderMode,
      state.colorScheme,
      state.shadedBasinIdx
    );
    if (!ok) triggerRender({ skipPreview: true });
    drawOverlay();
    updateUrlHash();
  },
  onToggleFixedPoints() {
    state.showFixedPoints = !state.showFixedPoints;
    syncUI();
    drawOverlay();
    updateUrlHash();
  },
  onToggleAxes() {
    state.showAxes = !state.showAxes;
    syncUI();
    drawOverlay();
    updateUrlHash();
  },
  onToggleVga() {
    state.vgaMode = !state.vgaMode;
    viewport.setVgaMode(state.vgaMode);
    syncUI();
    triggerRender({ skipPreview: true });
    updateUrlHash();
  },
  onToggleFrameMode() {
    state.frameMode = state.frameMode === 'report' ? 'full' : 'report';
    viewport.setFrameMode(state.frameMode);
    state.window = [...viewport.window];
    syncUI();
    triggerRender();
    updateUrlHash();
  },
  onLayoutResize() {
    viewport.resize(state.frameMode === 'full');
    state.window = [...viewport.window];
    syncUI();
    triggerRender({ skipPreview: true });
  },
  async onExportPng(resKey, includeOverlays = true) {
    if (exportAbortController) return;

    const aspect = viewport.cssWidth / viewport.cssHeight;
    let w, h;
    if (resKey === 'current') {
      w = viewport.pixelWidth;
      h = viewport.pixelHeight;
    } else if (resKey === 'vga') {
      if (Math.abs(aspect - 1) < 0.08) {
        w = 480;
        h = 480;
      } else {
        w = 640;
        h = Math.round(640 / aspect);
      }
    } else if (resKey === 'hd') {
      w = 1600;
      h = Math.round(1600 / aspect);
    } else {
      w = 2560;
      h = Math.round(2560 / aspect);
    }

    exportAbortController = new AbortController();
    ui.setExportState({ active: true, progress: 0 });
    ui.showToast(`Rendering ${w}×${h} PNG in Float64…`, { persistent: true });

    try {
      const offCanvas = await renderer.renderOffscreen(getRenderConfig(w, h), {
        signal: exportAbortController.signal,
        onProgress(progress) {
          ui.setExportState({ active: true, progress });
          ui.showToast(`Rendering ${w}×${h} PNG… ${Math.round(progress * 100)}%`, {
            persistent: true,
          });
        },
      });

      if (
        includeOverlays &&
        (state.showAxes || state.showFixedPoints || state.pinnedOrbit)
      ) {
        const offCtx = offCanvas.getContext('2d');
        overlay.drawToContext(offCtx, w, h, state.window, {
          factors: state.factors,
          sliceMode: state.sliceMode,
          showAxes: state.showAxes,
          showFixedPoints: state.showFixedPoints,
          colorScheme: state.colorScheme,
          orbit: state.pinnedOrbit,
        });
      }

      const url = offCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      const slug = state.presetId ? `bairstow-ex${state.presetId}` : 'bairstow-custom';
      a.download = `${slug}-${w}x${h}.png`;
      a.href = url;
      a.click();
      ui.showToast(`Saved ${a.download}`);
    } catch (err) {
      if (err?.name === 'AbortError') {
        ui.showToast('PNG export cancelled.');
      } else {
        console.error(err);
        ui.showToast('Export failed.');
      }
    } finally {
      exportAbortController = null;
      ui.setExportState({ active: false });
    }
  },
  onCancelExport() {
    exportAbortController?.abort();
  },
  onShareLink() {
    updateUrlHash();
    navigator.clipboard
      ?.writeText(location.href)
      .then(() => ui.showToast('Shareable link copied to clipboard'))
      .catch(() => ui.showToast('Link updated in address bar'));
  },
});

// Keyboard shortcuts (ignore when typing or navigating inside ARIA widgets)
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (ui.closePopovers(true)) {
      ev.preventDefault();
      return;
    }
    if (state.pinnedOrbit) {
      ui.h.onClearOrbit();
      return;
    }
  }

  const activeEl = document.activeElement;
  const tag = activeEl?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  const inWidget = Boolean(
    activeEl?.closest?.('[role="tablist"], [role="radiogroup"], [role="listbox"], [role="menu"]')
  );

  if (ev.key === 'ArrowLeft') {
    if (inWidget) return;
    ev.preventDefault();
    ui.h.onStepExample(-1);
  } else if (ev.key === 'ArrowRight') {
    if (inWidget) return;
    ev.preventDefault();
    ui.h.onStepExample(1);
  } else if (ev.key === 'r' || ev.key === 'R') {
    ui.h.onResetView();
  } else if (ev.key === 'o' || ev.key === 'O') {
    ui.h.onToolChange(state.interactionMode === 'orbit' ? 'pan' : 'orbit');
  } else if (ev.key === 'f' || ev.key === 'F') {
    ui.h.onToggleFixedPoints();
  } else if (ev.key === 'g' || ev.key === 'G') {
    ui.h.onToggleAxes();
  } else if (ev.key === 'm' || ev.key === 'M') {
    ui.h.onAlgorithmChange(state.algorithm === 'mathews' ? 'froberg' : 'mathews');
  } else if (ev.key === 'c' || ev.key === 'C') {
    cycleColorScheme();
  } else if (ev.key === '[') {
    ui.h.onHistoryStep(-1);
  } else if (ev.key === ']') {
    ui.h.onHistoryStep(1);
  }
});

// Responsive window resize
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    viewport.resize(state.frameMode === 'full');
    state.window = [...viewport.window];
    syncUI();
    triggerRender({ skipPreview: true });
  }, 120);
});

// Boot application
ui.renderExampleList(1, state.colorScheme);
loadFromUrlHash();
