/**
 * Sidebar & Toolbar UI Controller for Bairstow's Basins.
 */

import { CHAPTERS, EXAMPLES } from '../presets/examples.js';
import { COLOR_SCHEME_LIST, resolveRGB, rgbToHex } from '../math/palettes.js';
import { formatCoord } from './overlay.js';

export class UIControls {
  constructor(handlers) {
    this.h = handlers;

    this.els = {
      appShell: document.getElementById('app-shell'),
      sidebar: document.getElementById('sidebar'),
      btnToggleSidebar: document.getElementById('btn-toggle-sidebar'),
      btnPrevEx: document.getElementById('btn-prev-ex'),
      btnNextEx: document.getElementById('btn-next-ex'),
      stepperLabel: document.getElementById('stepper-label'),

      tabBtns: document.querySelectorAll('.tab-btn'),
      tabCatalogue: document.getElementById('tab-catalogue'),
      tabExplore: document.getElementById('tab-explore'),

      chapterFilter: document.getElementById('chapter-filter'),
      exampleSearch: document.getElementById('example-search'),
      exampleList: document.getElementById('example-list'),

      infoExNum: document.getElementById('info-ex-num'),
      infoExTag: document.getElementById('info-ex-tag'),
      infoPoly: document.getElementById('info-poly'),
      factorsList: document.getElementById('factors-list'),
      infoComment: document.getElementById('info-comment'),
      infoErrata: document.getElementById('info-errata'),
      relatedRow: document.getElementById('related-row'),
      relatedChips: document.getElementById('related-chips'),

      epsilonPanel: document.getElementById('epsilon-panel'),
      epsilonSlider: document.getElementById('epsilon-slider'),
      epsilonVal: document.getElementById('epsilon-val'),
      btnEpsReset: document.getElementById('btn-eps-reset'),

      customPolyInput: document.getElementById('custom-poly-input'),
      btnApplyPoly: document.getElementById('btn-apply-poly'),
      polyError: document.getElementById('poly-error'),
      starterChips: document.querySelectorAll('.starter-chips .chip-btn'),

      algoBtns: document.querySelectorAll('#algo-segmented .seg-btn'),
      sliceBtns: document.querySelectorAll('#slice-segmented .seg-btn'),
      fixedParamRow: document.getElementById('fixed-param-row'),
      fixedParamLabel: document.getElementById('fixed-param-label'),
      fixedRe: document.getElementById('fixed-re'),
      fixedIm: document.getElementById('fixed-im'),

      maxIterSlider: document.getElementById('max-iter-slider'),
      maxIterVal: document.getElementById('max-iter-val'),
      tolSelect: document.getElementById('tol-select'),

      winXmin: document.getElementById('win-xmin'),
      winXmax: document.getElementById('win-xmax'),
      winYmin: document.getElementById('win-ymin'),
      winYmax: document.getElementById('win-ymax'),
      btnApplyBounds: document.getElementById('btn-apply-bounds'),
      btnResetBounds: document.getElementById('btn-reset-bounds'),

      toolBtns: document.querySelectorAll('.toolbar [data-tool]'),
      btnClearOrbit: document.getElementById('btn-clear-orbit'),
      btnZoomIn: document.getElementById('btn-zoom-in'),
      btnZoomOut: document.getElementById('btn-zoom-out'),
      btnHistBack: document.getElementById('btn-hist-back'),
      btnHistFwd: document.getElementById('btn-hist-fwd'),
      btnResetView: document.getElementById('btn-reset-view'),

      colorSchemeSelect: document.getElementById('color-scheme-select'),
      paletteGrid: document.getElementById('palette-grid'),
      renderModeSelect: document.getElementById('render-mode-select'),
      btnToggleFp: document.getElementById('btn-toggle-fp'),
      btnToggleAxes: document.getElementById('btn-toggle-axes'),
      btnToggleVga: document.getElementById('btn-toggle-vga'),
      btnToggleFrame: document.getElementById('btn-toggle-frame'),

      btnExportMenu: document.getElementById('btn-export-menu'),
      exportPopover: document.getElementById('export-popover'),
      exportOpts: document.querySelectorAll('.export-opt'),
      btnShareLink: document.getElementById('btn-share-link'),

      stage: document.getElementById('stage'),
      captionTitle: document.getElementById('caption-title'),
      captionWindow: document.getElementById('caption-window'),
      captionMag: document.getElementById('caption-mag'),

      statusProgress: document.getElementById('status-progress'),
      cursorReadout: document.getElementById('cursor-readout'),
      engineStatus: document.getElementById('engine-status'),
      toast: document.getElementById('toast'),
    };

    this._toastTimer = null;
    this._populateChapters();
    this._populateColorSchemes();
    this._bindEvents();
  }

  _populateChapters() {
    for (const ch of CHAPTERS) {
      const opt = document.createElement('option');
      opt.value = ch.id;
      opt.textContent = ch.label;
      this.els.chapterFilter.appendChild(opt);
    }
  }

  _populateColorSchemes() {
    const selFrag = document.createDocumentFragment();
    const gridFrag = document.createDocumentFragment();

    for (const scheme of COLOR_SCHEME_LIST) {
      const opt = document.createElement('option');
      opt.value = scheme.id;
      opt.textContent = scheme.name;
      selFrag.appendChild(opt);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'palette-card';
      card.dataset.scheme = scheme.id;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', 'false');

      const nameEl = document.createElement('span');
      nameEl.className = 'palette-name';
      nameEl.textContent = scheme.name;

      const bar = document.createElement('span');
      bar.className = 'palette-bar';
      for (const hex of scheme.preview) {
        const seg = document.createElement('span');
        seg.style.background = hex;
        bar.appendChild(seg);
      }

      card.append(nameEl, bar);
      card.addEventListener('click', () => this.h.onColorSchemeChange(scheme.id));
      gridFrag.appendChild(card);
    }

    this.els.colorSchemeSelect.replaceChildren(selFrag);
    this.els.paletteGrid.replaceChildren(gridFrag);
  }

  renderExampleList(activeId) {
    const ch = this.els.chapterFilter.value;
    const q = this.els.exampleSearch.value.trim().toLowerCase();

    const filtered = EXAMPLES.filter((ex) => {
      if (ch !== 'all' && ex.chapter !== ch) return false;
      if (!q) return true;
      return (
        String(ex.id) === q ||
        `ex ${ex.id}`.includes(q) ||
        `example ${ex.id}`.includes(q) ||
        ex.polynomialText.toLowerCase().includes(q) ||
        ex.comment.toLowerCase().includes(q)
      );
    });

    const frag = document.createDocumentFragment();
    for (const ex of filtered) {
      const btn = document.createElement('button');
      btn.className = 'ex-item' + (ex.id === activeId ? ' active' : '');
      btn.dataset.id = String(ex.id);
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(ex.id === activeId));

      const numSpan = document.createElement('span');
      numSpan.className = 'ex-num';
      numSpan.textContent = `#${ex.id}`;

      const polySpan = document.createElement('span');
      polySpan.className = 'ex-poly';
      polySpan.textContent = ex.polynomialText;

      const rightSpan = document.createElement('span');
      rightSpan.className = 'ex-dots';

      if (ex.algorithm === 'froberg') {
        const badge = document.createElement('span');
        badge.className = 'ex-badge';
        badge.textContent = 'Fröb';
        rightSpan.appendChild(badge);
      } else if (ex.sliceMode !== 'real-rs') {
        const badge = document.createElement('span');
        badge.className = 'ex-badge';
        badge.textContent = ex.sliceMode === 'complex-r' ? 'ℂr' : 'ℂs';
        rightSpan.appendChild(badge);
      }

      const maxDots = Math.min(ex.factors.length, 4);
      for (let i = 0; i < maxDots; i++) {
        const dot = document.createElement('span');
        dot.className = 'ex-dot';
        dot.style.background = rgbToHex(resolveRGB(ex.factors[i].color, false));
        rightSpan.appendChild(dot);
      }

      btn.append(numSpan, polySpan, rightSpan);
      btn.addEventListener('click', () => this.h.onSelectExample(ex.id));
      frag.appendChild(btn);
    }

    this.els.exampleList.replaceChildren(frag);
    const activeEl = this.els.exampleList.querySelector('.ex-item.active');
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }

  syncState(state) {
    const isPreset = state.presetId !== null;
    this.els.stepperLabel.textContent = isPreset ? `${state.presetId} / 42` : 'Custom';

    // Highlight active item in catalogue
    this.els.exampleList.querySelectorAll('.ex-item').forEach((el) => {
      const match = Number(el.dataset.id) === state.presetId;
      el.classList.toggle('active', match);
      el.setAttribute('aria-selected', String(match));
    });

    // Inspector metadata
    this.els.infoExNum.textContent = isPreset ? `Example ${state.presetId}` : 'Custom Polynomial';
    const sliceLabel =
      state.sliceMode === 'real-rs'
        ? 'Real (r, s)'
        : state.sliceMode === 'complex-r'
        ? 'ℂ r-plane'
        : 'ℂ s-plane';
    const algoLabel = state.algorithm === 'froberg' ? 'Fröberg' : 'Mathews';
    this.els.infoExTag.textContent = `${sliceLabel} · ${algoLabel}`;
    this.els.infoPoly.textContent = state.polynomialText;
    this.els.infoComment.textContent = state.comment || '';

    if (state.errata) {
      this.els.infoErrata.textContent = `Note: ${state.errata}`;
      this.els.infoErrata.classList.remove('hidden');
    } else {
      this.els.infoErrata.classList.add('hidden');
    }

    // Example 35 epsilon slider
    if (state.presetId === 35) {
      this.els.epsilonPanel.classList.remove('hidden');
      const exp = Math.log10(state.epsilon || 1e-8);
      this.els.epsilonSlider.value = String(exp);
      this.els.epsilonVal.textContent =
        state.epsilon < 1e-3
          ? `ε = ${state.epsilon.toExponential(1)}`
          : `ε = ${Number(state.epsilon.toPrecision(3))}`;
    } else {
      this.els.epsilonPanel.classList.add('hidden');
    }

    // Related examples chips
    if (state.related && state.related.length > 0) {
      this.els.relatedRow.classList.remove('hidden');
      this.els.relatedChips.replaceChildren(
        ...state.related.map((rid) => {
          const btn = document.createElement('button');
          btn.className = 'chip-btn';
          btn.textContent = `Ex. ${rid}`;
          btn.addEventListener('click', () => this.h.onSelectExample(rid));
          return btn;
        })
      );
    } else {
      this.els.relatedRow.classList.add('hidden');
    }

    // Factor list with editable color swatches
    const schemeId = state.colorScheme || 'vga';
    const fFrag = document.createDocumentFragment();
    state.factors.forEach((f, idx) => {
      const li = document.createElement('li');
      li.className = 'factor-row';

      const swatchWrap = document.createElement('span');
      swatchWrap.className = 'swatch-wrap';
      const colorInput = document.createElement('input');
      colorInput.type = 'color';
      colorInput.className = 'swatch-input';
      colorInput.value = rgbToHex(resolveRGB(f.color, schemeId));
      colorInput.title = `Change color for ${f.label}`;
      colorInput.addEventListener('input', (ev) => {
        this.h.onFactorColorChange(idx, ev.target.value);
      });
      swatchWrap.appendChild(colorInput);

      const lbl = document.createElement('span');
      lbl.textContent = f.label;

      const fp = document.createElement('span');
      fp.className = 'factor-fp';
      if (state.sliceMode === 'real-rs') {
        fp.textContent = `(${fmtShort(f.rRe)}, ${fmtShort(f.sRe)})${f.starred ? '*' : ''}`;
      } else {
        fp.textContent = `r=${fmtComplexShort(f.rRe, f.rIm)}`;
      }

      li.append(swatchWrap, lbl, fp);
      fFrag.appendChild(li);
    });
    this.els.factorsList.replaceChildren(fFrag);

    // Explore tab controls sync
    this.els.algoBtns.forEach((b) =>
      b.classList.toggle('active', b.dataset.algo === state.algorithm)
    );
    this.els.sliceBtns.forEach((b) =>
      b.classList.toggle('active', b.dataset.slice === state.sliceMode)
    );
    if (state.sliceMode === 'real-rs') {
      this.els.fixedParamRow.classList.add('hidden');
    } else {
      this.els.fixedParamRow.classList.remove('hidden');
      this.els.fixedParamLabel.textContent =
        state.sliceMode === 'complex-r' ? 'Fixed s₀ =' : 'Fixed r₀ =';
      this.els.fixedRe.value = String(state.fixedRe ?? 0);
      this.els.fixedIm.value = String(state.fixedIm ?? 0);
    }

    this.els.maxIterSlider.value = String(state.maxIter);
    this.els.maxIterVal.textContent = String(state.maxIter);
    this._syncTolSelect(state.tol);

    // Toolbar controls sync
    this.els.colorSchemeSelect.value = state.colorScheme || 'vga';
    this.els.paletteGrid.querySelectorAll('.palette-card').forEach((card) => {
      const active = card.dataset.scheme === (state.colorScheme || 'vga');
      card.classList.toggle('active', active);
      card.setAttribute('aria-checked', String(active));
    });
    this.els.renderModeSelect.value = state.renderMode;
    this.els.btnToggleFp.classList.toggle('active', state.showFixedPoints);
    this.els.btnToggleAxes.classList.toggle('active', state.showAxes);
    this.els.btnToggleVga.classList.toggle('active', state.vgaMode);
    this.els.btnToggleFrame.classList.toggle('active', state.frameMode === 'full');
    this.els.stage.classList.toggle('full-bleed', state.frameMode === 'full');

    this.els.toolBtns.forEach((b) =>
      b.classList.toggle('active', b.dataset.tool === state.interactionMode)
    );
    this.els.btnClearOrbit.classList.toggle('hidden', !state.pinnedOrbit);

    this.els.btnHistBack.disabled = state.historyIdx <= 0;
    this.els.btnHistFwd.disabled = state.historyIdx >= state.historyLen - 1;

    this.syncWindowReadout(state);
  }

  syncWindowReadout(state) {
    const [xMin, xMax, yMin, yMax] = state.window;
    const spanX = xMax - xMin;
    const spanY = yMax - yMin;

    this.els.winXmin.value = formatCoord(xMin, spanX);
    this.els.winXmax.value = formatCoord(xMax, spanX);
    this.els.winYmin.value = formatCoord(yMin, spanY);
    this.els.winYmax.value = formatCoord(yMax, spanY);

    const xName =
      state.sliceMode === 'real-rs' ? 'r' : state.sliceMode === 'complex-r' ? 'Re(r)' : 'Re(s)';
    const yName =
      state.sliceMode === 'real-rs' ? 's' : state.sliceMode === 'complex-r' ? 'Im(r)' : 'Im(s)';

    const titlePrefix = state.presetId !== null ? `Example ${state.presetId}` : 'Custom';
    this.els.captionTitle.textContent = `${titlePrefix} · ${state.polynomialText}`;
    this.els.captionWindow.textContent = `${formatCoord(xMin, spanX)} < ${xName} < ${formatCoord(
      xMax,
      spanX
    )} , ${formatCoord(yMin, spanY)} < ${yName} < ${formatCoord(yMax, spanY)}`;

    const baseSpan = Math.abs(state.baseWindow[1] - state.baseWindow[0]);
    const mag = baseSpan / Math.max(spanX, 1e-15);
    if (mag >= 1000) {
      this.els.captionMag.textContent = `${mag.toExponential(1)}×`;
    } else if (mag >= 10) {
      this.els.captionMag.textContent = `${Math.round(mag)}×`;
    } else {
      this.els.captionMag.textContent = `${Number(mag.toFixed(2))}×`;
    }
  }

  setPolyError(msg) {
    if (!msg) {
      this.els.polyError.classList.add('hidden');
      this.els.polyError.textContent = '';
    } else {
      this.els.polyError.classList.remove('hidden');
      this.els.polyError.textContent = msg;
    }
  }

  updateEngineStatus({ phase, progress, workers, elapsedMs, recolored }) {
    const bar = this.els.statusProgress;
    if (phase === 'rendering' || phase === 'preview') {
      bar.classList.add('active');
      bar.style.width = `${Math.max(8, Math.round(progress * 100))}%`;
      this.els.engineStatus.textContent = `Float64 · ${workers} threads · ${Math.round(
        progress * 100
      )}%`;
    } else {
      bar.style.width = '100%';
      setTimeout(() => {
        bar.classList.remove('active');
        bar.style.width = '0%';
      }, 220);
      const ms = Math.max(1, Math.round(elapsedMs));
      this.els.engineStatus.textContent = recolored
        ? `Recolored · ${ms} ms`
        : `Float64 · ${workers} threads · ${ms} ms`;
    }
  }

  updateCursorReadout(info) {
    if (!info) {
      this.els.cursorReadout.textContent =
        'Hover canvas to inspect (r₀, s₀) · Alt+Click to trace orbit · Shift+Drag to box-zoom';
      return;
    }
    const { xName, yName, xStr, yStr, factorLabel, colorHex, statusText, iterations } = info;
    if (factorLabel) {
      this.els.cursorReadout.innerHTML =
        `<span>${xName} = ${xStr}, ${yName} = ${yStr}</span>` +
        `<span>→ <span class="readout-swatch" style="background:${colorHex}"></span> ${escapeHtml(
          factorLabel
        )} (${iterations} iter)</span>`;
    } else {
      this.els.cursorReadout.textContent = `${xName} = ${xStr}, ${yName} = ${yStr} → ${statusText} (${iterations} iter)`;
    }
  }

  showToast(message) {
    this.els.toast.textContent = message;
    this.els.toast.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.els.toast.classList.add('hidden');
    }, 2400);
  }

  _syncTolSelect(tol) {
    const opts = [...this.els.tolSelect.options];
    let bestVal = opts[2].value;
    let bestDiff = Infinity;
    for (const o of opts) {
      const d = Math.abs(Math.log10(Number(o.value)) - Math.log10(tol));
      if (d < bestDiff) {
        bestDiff = d;
        bestVal = o.value;
      }
    }
    this.els.tolSelect.value = bestVal;
  }

  _bindEvents() {
    this.els.btnToggleSidebar.addEventListener('click', () => {
      if (window.innerWidth <= 900) {
        this.els.appShell.classList.toggle('mobile-open');
      } else {
        this.els.appShell.classList.toggle('sidebar-collapsed');
      }
      setTimeout(() => this.h.onLayoutResize(), 220);
    });

    this.els.btnPrevEx.addEventListener('click', () => this.h.onStepExample(-1));
    this.els.btnNextEx.addEventListener('click', () => this.h.onStepExample(1));

    // Sidebar Tabs
    this.els.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        this.els.tabBtns.forEach((b) => {
          const active = b.dataset.tab === target;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        this.els.tabCatalogue.classList.toggle('active', target === 'catalogue');
        this.els.tabExplore.classList.toggle('active', target === 'explore');
      });
    });

    // Catalogue filters
    this.els.chapterFilter.addEventListener('change', () => this.h.onFilterExamples());
    this.els.exampleSearch.addEventListener('input', () => this.h.onFilterExamples());

    // Example 35 epsilon slider
    this.els.epsilonSlider.addEventListener('input', () => {
      const eps = Math.pow(10, Number(this.els.epsilonSlider.value));
      this.h.onEpsilonChange(eps, true);
    });
    this.els.epsilonSlider.addEventListener('change', () => {
      const eps = Math.pow(10, Number(this.els.epsilonSlider.value));
      this.h.onEpsilonChange(eps, false);
    });
    this.els.btnEpsReset.addEventListener('click', () => this.h.onEpsilonChange(1e-8, false));

    // Custom polynomial
    const submitPoly = () => this.h.onCustomPolynomial(this.els.customPolyInput.value);
    this.els.btnApplyPoly.addEventListener('click', submitPoly);
    this.els.customPolyInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') submitPoly();
    });
    this.els.starterChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        this.els.customPolyInput.value = chip.dataset.poly;
        this.h.onCustomPolynomial(chip.dataset.poly);
      });
    });

    // Algorithm & Slice toggles
    this.els.algoBtns.forEach((btn) =>
      btn.addEventListener('click', () => this.h.onAlgorithmChange(btn.dataset.algo))
    );
    this.els.sliceBtns.forEach((btn) =>
      btn.addEventListener('click', () => this.h.onSliceChange(btn.dataset.slice))
    );
    const onFixedChange = () =>
      this.h.onFixedParamChange(
        Number(this.els.fixedRe.value) || 0,
        Number(this.els.fixedIm.value) || 0
      );
    this.els.fixedRe.addEventListener('change', onFixedChange);
    this.els.fixedIm.addEventListener('change', onFixedChange);

    // Iteration & Tolerance
    this.els.maxIterSlider.addEventListener('input', () => {
      this.els.maxIterVal.textContent = this.els.maxIterSlider.value;
    });
    this.els.maxIterSlider.addEventListener('change', () => {
      this.h.onMaxIterChange(Number(this.els.maxIterSlider.value));
    });
    this.els.tolSelect.addEventListener('change', () => {
      this.h.onTolChange(Number(this.els.tolSelect.value));
    });

    // Manual bounds
    this.els.btnApplyBounds.addEventListener('click', () => {
      const xMin = Number(this.els.winXmin.value);
      const xMax = Number(this.els.winXmax.value);
      const yMin = Number(this.els.winYmin.value);
      const yMax = Number(this.els.winYmax.value);
      if ([xMin, xMax, yMin, yMax].every(Number.isFinite) && xMax > xMin && yMax > yMin) {
        this.h.onManualWindow([xMin, xMax, yMin, yMax]);
      } else {
        this.showToast('Invalid window bounds (require min < max).');
      }
    });
    this.els.btnResetBounds.addEventListener('click', () => this.h.onResetView());

    // Toolbar tools
    this.els.toolBtns.forEach((btn) =>
      btn.addEventListener('click', () => this.h.onToolChange(btn.dataset.tool))
    );
    this.els.btnClearOrbit.addEventListener('click', () => this.h.onClearOrbit());

    this.els.btnZoomIn.addEventListener('click', () => this.h.onZoomStep(0.5));
    this.els.btnZoomOut.addEventListener('click', () => this.h.onZoomStep(2.0));
    this.els.btnHistBack.addEventListener('click', () => this.h.onHistoryStep(-1));
    this.els.btnHistFwd.addEventListener('click', () => this.h.onHistoryStep(1));
    this.els.btnResetView.addEventListener('click', () => this.h.onResetView());

    this.els.colorSchemeSelect.addEventListener('change', () =>
      this.h.onColorSchemeChange(this.els.colorSchemeSelect.value)
    );
    this.els.renderModeSelect.addEventListener('change', () =>
      this.h.onRenderModeChange(this.els.renderModeSelect.value)
    );
    this.els.btnToggleFp.addEventListener('click', () => this.h.onToggleFixedPoints());
    this.els.btnToggleAxes.addEventListener('click', () => this.h.onToggleAxes());
    this.els.btnToggleVga.addEventListener('click', () => this.h.onToggleVga());
    this.els.btnToggleFrame.addEventListener('click', () => this.h.onToggleFrameMode());

    // Export Popover
    this.els.btnExportMenu.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.els.exportPopover.classList.toggle('hidden');
    });
    document.addEventListener('click', () => {
      this.els.exportPopover.classList.add('hidden');
    });
    this.els.exportOpts.forEach((opt) => {
      opt.addEventListener('click', () => {
        this.els.exportPopover.classList.add('hidden');
        this.h.onExportPng(opt.dataset.res);
      });
    });

    this.els.btnShareLink.addEventListener('click', () => this.h.onShareLink());
  }
}

function fmtShort(v) {
  if (Math.abs(v) < 1e-7) return '0';
  if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
  return Number(v.toFixed(3)).toString();
}

function fmtComplexShort(re, im) {
  const r = fmtShort(re);
  if (Math.abs(im) < 1e-6) return r;
  const iMag = fmtShort(Math.abs(im));
  const iStr = `${iMag === '1' ? '' : iMag}i`;
  if (Math.abs(re) < 1e-6) return im < 0 ? `-${iStr}` : iStr;
  return `${r}${im < 0 ? '-' : '+'}${iStr}`;
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
