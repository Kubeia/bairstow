/**
 * Sidebar & Toolbar UI Controller for Bairstow's Basins.
 */

import { CHAPTERS, EXAMPLES } from '../presets/examples.js';
import { COLOR_SCHEME_LIST, getColorScheme, resolveRGB, rgbToHex } from '../math/palettes.js';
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

      tabList: document.querySelector('.sidebar-tabs'),
      tabBtns: document.querySelectorAll('.tab-btn'),
      tabCatalogue: document.getElementById('tab-catalogue'),
      tabExplore: document.getElementById('tab-explore'),

      chapterFilter: document.getElementById('chapter-filter'),
      exampleSearch: document.getElementById('example-search'),
      exampleList: document.getElementById('example-list'),

      infoExNum: document.getElementById('info-ex-num'),
      infoExTag: document.getElementById('info-ex-tag'),
      btnInspectorAlgo: document.getElementById('btn-inspector-algo'),
      inspectorAlgoLabel: document.getElementById('inspector-algo-label'),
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

      explorePolyLabel: document.getElementById('explore-poly-label'),
      exploreFactorsList: document.getElementById('explore-factors-list'),

      algoGroup: document.getElementById('algo-segmented'),
      algoBtns: document.querySelectorAll('#algo-segmented .seg-btn'),
      sliceGroup: document.getElementById('slice-segmented'),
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

      toolGroup: document.getElementById('tool-segmented'),
      toolBtns: document.querySelectorAll('.toolbar [data-tool]'),
      btnClearOrbit: document.getElementById('btn-clear-orbit'),
      btnZoomIn: document.getElementById('btn-zoom-in'),
      btnZoomOut: document.getElementById('btn-zoom-out'),
      btnHistBack: document.getElementById('btn-hist-back'),
      btnHistFwd: document.getElementById('btn-hist-fwd'),
      btnResetView: document.getElementById('btn-reset-view'),

      btnDisplayMenu: document.getElementById('btn-display-menu'),
      displayPopover: document.getElementById('display-popover'),
      displayActiveCount: document.getElementById('display-active-count'),
      displayPaletteName: document.getElementById('display-palette-name'),
      btnCyclePalette: document.getElementById('btn-cycle-palette'),

      paletteGrid: document.getElementById('palette-grid'),
      renderModeSelect: document.getElementById('render-mode-select'),
      btnToggleFp: document.getElementById('btn-toggle-fp'),
      btnToggleAxes: document.getElementById('btn-toggle-axes'),
      btnToggleVga: document.getElementById('btn-toggle-vga'),
      btnToggleFrame: document.getElementById('btn-toggle-frame'),

      btnExportMenu: document.getElementById('btn-export-menu'),
      exportBtnLabel: document.getElementById('export-btn-label'),
      exportPopover: document.getElementById('export-popover'),
      exportIncludeOverlays: document.getElementById('export-include-overlays'),
      exportOpts: document.querySelectorAll('.export-opt'),
      btnCancelExport: document.getElementById('btn-cancel-export'),
      btnShareLink: document.getElementById('btn-share-link'),

      stage: document.getElementById('stage'),
      fractalCanvas: document.getElementById('fractal-canvas'),
      captionTitle: document.getElementById('caption-title'),
      captionWindow: document.getElementById('caption-window'),
      captionMag: document.getElementById('caption-mag'),

      statusProgress: document.getElementById('status-progress'),
      cursorReadout: document.getElementById('cursor-readout'),
      engineStatus: document.getElementById('engine-status'),
      toast: document.getElementById('toast'),
    };

    this._toastTimer = null;
    this._currentSchemeId = 'vga';
    this._currentAlgorithm = 'mathews';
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
    const gridFrag = document.createDocumentFragment();

    COLOR_SCHEME_LIST.forEach((scheme, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'palette-card';
      card.dataset.scheme = scheme.id;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', String(idx === 0));
      card.tabIndex = idx === 0 ? 0 : -1;

      const nameEl = document.createElement('span');
      nameEl.className = 'palette-name';
      nameEl.textContent = scheme.name;

      const bar = document.createElement('span');
      bar.className = 'palette-bar';
      bar.setAttribute('aria-hidden', 'true');
      for (const hex of scheme.preview) {
        const seg = document.createElement('span');
        seg.style.background = hex;
        bar.appendChild(seg);
      }

      card.append(nameEl, bar);
      card.addEventListener('click', () => this.h.onColorSchemeChange(scheme.id));
      gridFrag.appendChild(card);
    });

    this.els.paletteGrid.replaceChildren(gridFrag);
  }

  renderExampleList(activeId, schemeId = this._currentSchemeId) {
    this._currentSchemeId = schemeId || 'vga';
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

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-list-state';
      empty.setAttribute('role', 'status');

      const msg = document.createElement('span');
      msg.textContent = q ? `No examples match "${this.els.exampleSearch.value.trim()}".` : 'No examples in this chapter.';

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'mini-btn';
      resetBtn.textContent = 'Reset filters';
      resetBtn.addEventListener('click', () => {
        this.els.chapterFilter.value = 'all';
        this.els.exampleSearch.value = '';
        this.h.onFilterExamples();
        this.els.exampleSearch.focus();
      });

      empty.append(msg, resetBtn);
      this.els.exampleList.replaceChildren(empty);
      return;
    }

    const hasActiveInList = filtered.some((ex) => ex.id === activeId);
    const frag = document.createDocumentFragment();
    filtered.forEach((ex, index) => {
      const isActive = ex.id === activeId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ex-item' + (isActive ? ' active' : '');
      btn.dataset.id = String(ex.id);
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(isActive));
      btn.tabIndex = isActive || (!hasActiveInList && index === 0) ? 0 : -1;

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
        dot.dataset.colorSlot = ex.factors[i].color;
        dot.style.background = rgbToHex(resolveRGB(ex.factors[i].color, this._currentSchemeId));
        dot.setAttribute('aria-hidden', 'true');
        rightSpan.appendChild(dot);
      }

      btn.append(numSpan, polySpan, rightSpan);
      btn.addEventListener('click', () => this.h.onSelectExample(ex.id));
      frag.appendChild(btn);
    });

    this.els.exampleList.replaceChildren(frag);
    const activeEl = this.els.exampleList.querySelector('.ex-item.active');
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }

  _buildFactorRowsFragment(state) {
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
      colorInput.dataset.factorIdx = String(idx);
      colorInput.value = rgbToHex(resolveRGB(f.color, schemeId));
      colorInput.title = `Change basin color for ${f.label}`;
      colorInput.setAttribute('aria-label', `Basin color for factor ${f.label}`);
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
    return fFrag;
  }

  syncState(state) {
    const isPreset = state.presetId !== null;
    this._currentSchemeId = state.colorScheme || 'vga';
    this._currentAlgorithm = state.algorithm || 'mathews';

    this.els.stepperLabel.textContent = isPreset ? `${state.presetId} / 42` : 'Custom';

    // Highlight active item in catalogue & keep roving tabindex + dot colors synced
    const items = [...this.els.exampleList.querySelectorAll('.ex-item')];
    const hasMatch = items.some((el) => Number(el.dataset.id) === state.presetId);
    items.forEach((el, index) => {
      const match = Number(el.dataset.id) === state.presetId;
      el.classList.toggle('active', match);
      el.setAttribute('aria-selected', String(match));
      el.tabIndex = match || (!hasMatch && index === 0) ? 0 : -1;
      el.querySelectorAll('.ex-dot').forEach((dot) => {
        if (dot.dataset.colorSlot) {
          dot.style.background = rgbToHex(resolveRGB(dot.dataset.colorSlot, this._currentSchemeId));
        }
      });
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
    this.els.infoExTag.textContent = sliceLabel;
    this.els.inspectorAlgoLabel.textContent = algoLabel;
    this.els.btnInspectorAlgo.classList.toggle('is-froberg', state.algorithm === 'froberg');
    this.els.btnInspectorAlgo.setAttribute(
      'aria-label',
      `Remainder formulation: ${algoLabel}. Click to switch to ${
        state.algorithm === 'froberg' ? 'Mathews' : 'Fröberg'
      }`
    );

    this.els.infoPoly.textContent = state.polynomialText;
    this.els.explorePolyLabel.textContent = state.polynomialText;
    this.els.infoComment.textContent = state.comment || '';

    if (state.errata) {
      this.els.infoErrata.textContent = `1993 Errata: ${state.errata}`;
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
          btn.type = 'button';
          btn.className = 'chip-btn';
          btn.textContent = `Ex. ${rid}`;
          btn.addEventListener('click', () => this.h.onSelectExample(rid));
          return btn;
        })
      );
    } else {
      this.els.relatedRow.classList.add('hidden');
    }

    // Sync editable factor lists in BOTH Catalogue Inspector and Explore & Custom
    this.els.factorsList.replaceChildren(this._buildFactorRowsFragment(state));
    this.els.exploreFactorsList.replaceChildren(this._buildFactorRowsFragment(state));

    // Explore tab controls sync (with ARIA radiogroup checked + roving tabindex)
    this.els.algoBtns.forEach((b) => {
      const active = b.dataset.algo === state.algorithm;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', String(active));
      b.tabIndex = active ? 0 : -1;
    });
    this.els.sliceBtns.forEach((b) => {
      const active = b.dataset.slice === state.sliceMode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', String(active));
      b.tabIndex = active ? 0 : -1;
    });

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

    // Palette grid & Display popover summary sync
    const activeScheme = getColorScheme(this._currentSchemeId);
    this.els.displayPaletteName.textContent = activeScheme.name;
    this.els.paletteGrid.querySelectorAll('.palette-card').forEach((card) => {
      const active = card.dataset.scheme === this._currentSchemeId;
      card.classList.toggle('active', active);
      card.setAttribute('aria-checked', String(active));
      card.tabIndex = active ? 0 : -1;
    });

    this.els.renderModeSelect.value = state.renderMode;
    this.els.btnToggleFp.classList.toggle('active', state.showFixedPoints);
    this.els.btnToggleFp.setAttribute('aria-pressed', String(state.showFixedPoints));

    this.els.btnToggleAxes.classList.toggle('active', state.showAxes);
    this.els.btnToggleAxes.setAttribute('aria-pressed', String(state.showAxes));

    this.els.btnToggleVga.classList.toggle('active', state.vgaMode);
    this.els.btnToggleVga.setAttribute('aria-pressed', String(state.vgaMode));

    const isFull = state.frameMode === 'full';
    this.els.btnToggleFrame.classList.toggle('active', isFull);
    this.els.btnToggleFrame.setAttribute('aria-pressed', String(isFull));
    this.els.stage.classList.toggle('full-bleed', isFull);

    // Display active indicator badge (counts enabled toggles)
    const activeDisplayCount =
      (state.showFixedPoints ? 1 : 0) +
      (state.showAxes ? 1 : 0) +
      (state.vgaMode ? 1 : 0) +
      (isFull ? 1 : 0);
    if (activeDisplayCount > 0) {
      this.els.displayActiveCount.textContent = String(activeDisplayCount);
      this.els.displayActiveCount.classList.remove('hidden');
      this.els.btnDisplayMenu.classList.add('active');
    } else {
      this.els.displayActiveCount.classList.add('hidden');
      this.els.btnDisplayMenu.classList.remove('active');
    }

    // Toolbar pointer-mode radiogroup
    this.els.toolBtns.forEach((b) => {
      const active = b.dataset.tool === state.interactionMode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', String(active));
      b.tabIndex = active ? 0 : -1;
    });
    this.els.btnClearOrbit.classList.toggle('hidden', !state.pinnedOrbit);

    this.els.btnHistBack.disabled = state.historyIdx <= 0;
    this.els.btnHistFwd.disabled = state.historyIdx >= state.historyLen - 1;

    // Accessible description on the fractal canvas
    const plateName = isPreset ? `Example ${state.presetId}` : 'Custom polynomial';
    this.els.fractalCanvas.setAttribute(
      'aria-label',
      `${plateName}, ${state.polynomialText}, ${sliceLabel}, ${algoLabel} formulation`
    );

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

  syncFactorSwatch(idx, hex) {
    const selector = `.swatch-input[data-factor-idx="${idx}"]`;
    [this.els.factorsList, this.els.exploreFactorsList].forEach((list) => {
      const input = list.querySelector(selector);
      if (input && input.value.toLowerCase() !== hex.toLowerCase()) {
        input.value = hex;
      }
    });
  }

  setPolyError(msg) {
    if (!msg) {
      this.els.polyError.classList.add('hidden');
      this.els.polyError.textContent = '';
      this.els.customPolyInput.setAttribute('aria-invalid', 'false');
    } else {
      this.els.polyError.classList.remove('hidden');
      this.els.polyError.textContent = msg;
      this.els.customPolyInput.setAttribute('aria-invalid', 'true');
    }
  }

  setExportState({ active, progress = 0 }) {
    this.els.btnExportMenu.disabled = active;
    this.els.btnCancelExport.classList.toggle('hidden', !active);
    if (active) {
      const pct = Math.round(progress * 100);
      this.els.exportBtnLabel.textContent = pct > 0 ? `Exporting ${pct}%` : 'Exporting…';
    } else {
      this.els.exportBtnLabel.textContent = 'Export PNG';
    }
  }

  closePopovers(returnFocus = false) {
    const displayOpen = !this.els.displayPopover.classList.contains('hidden');
    const exportOpen = !this.els.exportPopover.classList.contains('hidden');

    if (displayOpen) {
      this.els.displayPopover.classList.add('hidden');
      this.els.btnDisplayMenu.setAttribute('aria-expanded', 'false');
      if (returnFocus) this.els.btnDisplayMenu.focus();
    }
    if (exportOpen) {
      this.els.exportPopover.classList.add('hidden');
      this.els.btnExportMenu.setAttribute('aria-expanded', 'false');
      if (returnFocus) this.els.btnExportMenu.focus();
    }
    return displayOpen || exportOpen;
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

  showToast(message, { persistent = false } = {}) {
    this.els.toast.textContent = message;
    this.els.toast.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    if (!persistent) {
      this._toastTimer = setTimeout(() => {
        this.els.toast.classList.add('hidden');
      }, 2400);
    }
  }

  hideToast() {
    clearTimeout(this._toastTimer);
    this.els.toast.classList.add('hidden');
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

  _activateTab(target, focusTab = false) {
    this.els.tabBtns.forEach((b) => {
      const active = b.dataset.tab === target;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
      b.tabIndex = active ? 0 : -1;
      if (active && focusTab) b.focus();
    });
    const isCat = target === 'catalogue';
    this.els.tabCatalogue.classList.toggle('active', isCat);
    this.els.tabCatalogue.hidden = !isCat;
    this.els.tabExplore.classList.toggle('active', !isCat);
    this.els.tabExplore.hidden = isCat;
  }

  _bindRovingRadioGroup(container, selector, onSelect) {
    container.addEventListener('keydown', (ev) => {
      const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
      if (!keys.includes(ev.key)) return;
      const items = [...container.querySelectorAll(selector)];
      const curIdx = items.indexOf(document.activeElement);
      if (curIdx < 0 || items.length === 0) return;

      ev.preventDefault();
      let nextIdx = curIdx;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
        nextIdx = (curIdx + 1) % items.length;
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
        nextIdx = (curIdx - 1 + items.length) % items.length;
      } else if (ev.key === 'Home') {
        nextIdx = 0;
      } else if (ev.key === 'End') {
        nextIdx = items.length - 1;
      }
      items[nextIdx].focus();
      onSelect(items[nextIdx]);
    });
  }

  _bindEvents() {
    this.els.btnToggleSidebar.addEventListener('click', () => {
      if (window.innerWidth <= 900) {
        this.els.appShell.classList.toggle('mobile-open');
      } else {
        const collapsed = this.els.appShell.classList.toggle('sidebar-collapsed');
        this.els.sidebar.inert = collapsed;
        this.els.btnToggleSidebar.setAttribute('aria-expanded', String(!collapsed));
      }
      setTimeout(() => this.h.onLayoutResize(), 220);
    });

    this.els.btnPrevEx.addEventListener('click', () => this.h.onStepExample(-1));
    this.els.btnNextEx.addEventListener('click', () => this.h.onStepExample(1));

    // Sidebar Tabs + ARIA keyboard navigation
    this.els.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => this._activateTab(btn.dataset.tab));
    });
    this.els.tabList.addEventListener('keydown', (ev) => {
      const tabs = [...this.els.tabBtns];
      const idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End') {
        ev.preventDefault();
        let next = idx;
        if (ev.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (ev.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = tabs.length - 1;
        this._activateTab(tabs[next].dataset.tab, true);
      }
    });

    // Catalogue filters & listbox keyboard navigation
    this.els.chapterFilter.addEventListener('change', () => this.h.onFilterExamples());
    this.els.exampleSearch.addEventListener('input', () => this.h.onFilterExamples());
    this.els.exampleList.addEventListener('keydown', (ev) => {
      const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
      if (!keys.includes(ev.key)) return;
      const items = [...this.els.exampleList.querySelectorAll('.ex-item')];
      const curIdx = items.indexOf(document.activeElement);
      if (curIdx < 0 || items.length === 0) return;

      ev.preventDefault();
      let nextIdx = curIdx;
      if (ev.key === 'ArrowDown') nextIdx = Math.min(items.length - 1, curIdx + 1);
      else if (ev.key === 'ArrowUp') nextIdx = Math.max(0, curIdx - 1);
      else if (ev.key === 'Home') nextIdx = 0;
      else if (ev.key === 'End') nextIdx = items.length - 1;

      items.forEach((item, i) => {
        item.tabIndex = i === nextIdx ? 0 : -1;
      });
      items[nextIdx].focus();
      items[nextIdx].scrollIntoView({ block: 'nearest' });
    });

    // Inspector quick Mathews/Fröberg switcher
    this.els.btnInspectorAlgo.addEventListener('click', () => {
      const next = this._currentAlgorithm === 'froberg' ? 'mathews' : 'froberg';
      this.h.onAlgorithmChange(next);
    });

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

    // Algorithm & Slice toggles + roving keyboard nav
    this.els.algoBtns.forEach((btn) =>
      btn.addEventListener('click', () => this.h.onAlgorithmChange(btn.dataset.algo))
    );
    this._bindRovingRadioGroup(this.els.algoGroup, '.seg-btn', (btn) =>
      this.h.onAlgorithmChange(btn.dataset.algo)
    );

    this.els.sliceBtns.forEach((btn) =>
      btn.addEventListener('click', () => this.h.onSliceChange(btn.dataset.slice))
    );
    this._bindRovingRadioGroup(this.els.sliceGroup, '.seg-btn', (btn) =>
      this.h.onSliceChange(btn.dataset.slice)
    );

    this._bindRovingRadioGroup(this.els.paletteGrid, '.palette-card', (card) =>
      this.h.onColorSchemeChange(card.dataset.scheme)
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

    // Toolbar tools + roving keyboard nav
    this.els.toolBtns.forEach((btn) =>
      btn.addEventListener('click', () => this.h.onToolChange(btn.dataset.tool))
    );
    this._bindRovingRadioGroup(this.els.toolGroup, '.tool-seg-btn', (btn) =>
      this.h.onToolChange(btn.dataset.tool)
    );
    this.els.btnClearOrbit.addEventListener('click', () => this.h.onClearOrbit());

    this.els.btnZoomIn.addEventListener('click', () => this.h.onZoomStep(0.5));
    this.els.btnZoomOut.addEventListener('click', () => this.h.onZoomStep(2.0));
    this.els.btnHistBack.addEventListener('click', () => this.h.onHistoryStep(-1));
    this.els.btnHistFwd.addEventListener('click', () => this.h.onHistoryStep(1));
    this.els.btnResetView.addEventListener('click', () => this.h.onResetView());

    // Display Popover
    this.els.btnDisplayMenu.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willOpen = this.els.displayPopover.classList.contains('hidden');
      this.closePopovers(false);
      if (willOpen) {
        this.els.displayPopover.classList.remove('hidden');
        this.els.btnDisplayMenu.setAttribute('aria-expanded', 'true');
      }
    });
    this.els.displayPopover.addEventListener('click', (ev) => ev.stopPropagation());

    this.els.renderModeSelect.addEventListener('change', () =>
      this.h.onRenderModeChange(this.els.renderModeSelect.value)
    );
    this.els.btnToggleFp.addEventListener('click', () => this.h.onToggleFixedPoints());
    this.els.btnToggleAxes.addEventListener('click', () => this.h.onToggleAxes());
    this.els.btnToggleVga.addEventListener('click', () => this.h.onToggleVga());
    this.els.btnToggleFrame.addEventListener('click', () => this.h.onToggleFrameMode());
    this.els.btnCyclePalette.addEventListener('click', () => this.h.onCyclePalette());

    // Export Popover (with ARIA menu keyboard navigation & Escape handling)
    this.els.btnExportMenu.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willOpen = this.els.exportPopover.classList.contains('hidden');
      this.closePopovers(false);
      if (willOpen) {
        this.els.exportPopover.classList.remove('hidden');
        this.els.btnExportMenu.setAttribute('aria-expanded', 'true');
        this.els.exportOpts[0]?.focus();
      }
    });
    this.els.exportPopover.addEventListener('click', (ev) => ev.stopPropagation());
    this.els.exportPopover.addEventListener('keydown', (ev) => {
      const opts = [...this.els.exportOpts];
      const idx = opts.indexOf(document.activeElement);
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        opts[(idx + 1) % opts.length]?.focus();
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        opts[(idx - 1 + opts.length) % opts.length]?.focus();
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        opts[0]?.focus();
      } else if (ev.key === 'End') {
        ev.preventDefault();
        opts[opts.length - 1]?.focus();
      }
    });

    this.els.exportOpts.forEach((opt) => {
      opt.addEventListener('click', () => {
        const includeOverlays = this.els.exportIncludeOverlays.checked;
        this.closePopovers(false);
        this.h.onExportPng(opt.dataset.res, includeOverlays);
      });
    });

    this.els.btnCancelExport.addEventListener('click', () => this.h.onCancelExport());

    // Close popovers on outside click
    document.addEventListener('click', () => {
      this.closePopovers(false);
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
