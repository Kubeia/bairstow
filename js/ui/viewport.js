/**
 * Interactive Viewport controller: handles coordinate mapping, canvas sizing
 * (Report Frame vs Full Bleed vs Authentic VGA 640x480), smooth pan, cursor-centered
 * wheel zoom, Shift+drag box-zoom, double-click zoom, and touch pinch-zoom.
 */

export class ViewportController {
  constructor(stageEl, frameEl, fractalCanvas, overlayCanvas, callbacks) {
    this.stageEl = stageEl;
    this.frameEl = frameEl;
    this.fractalCanvas = fractalCanvas;
    this.overlayCanvas = overlayCanvas;
    this.cb = callbacks;

    this.window = [-2, 2, -3, 1];
    this.baseAspect = 1; // width / height of example's natural window
    this.frameMode = 'report'; // 'report' | 'full'
    this.vgaMode = false;      // lock logical resolution to 640x480 (or 480x480 for 1:1)
    this.interactionMode = 'pan'; // 'pan' | 'box' | 'orbit'

    this.cssWidth = 640;
    this.cssHeight = 640;
    this.pixelWidth = 640;
    this.pixelHeight = 640;

    // Pointer interaction state
    this._dragging = false;
    this._boxZooming = false;
    this._dragStartPx = null;
    this._dragStartWin = null;
    this._boxRect = null;
    this._wheelTimer = null;
    this._lastPreviewTime = 0;
    this._didPreview = false;

    // Touch pinch state
    this._pointers = new Map();
    this._pinchStartDist = 0;
    this._pinchStartWin = null;

    this._bindEvents();
  }

  setWindow(win, updateAspect = false) {
    this.window = [...win];
    if (updateAspect) {
      const spanX = Math.abs(win[1] - win[0]);
      const spanY = Math.abs(win[3] - win[2]);
      this.baseAspect = spanY > 0 ? spanX / spanY : 1;
    }
  }

  setFrameMode(mode) {
    this.frameMode = mode;
    this.resize(true);
  }

  setVgaMode(enabled) {
    this.vgaMode = enabled;
    this.resize(false);
  }

  setInteractionMode(mode) {
    this.interactionMode = mode;
    this.overlayCanvas.dataset.mode = mode;
  }

  /**
   * Compute optimal CSS & pixel dimensions for the canvas inside stageEl.
   * When in 'full' mode, adjusts the mathematical window aspect to match the stage
   * isotropically (keeping the center and vertical/horizontal extent).
   */
  resize(adaptWindowToFull = false) {
    const rect = this.stageEl.getBoundingClientRect();
    const pad = this.frameMode === 'report' ? 40 : 0;
    const availW = Math.max(240, Math.floor(rect.width - pad));
    const availH = Math.max(240, Math.floor(rect.height - pad));

    let targetW, targetH;
    if (this.frameMode === 'report') {
      const aspect = this.baseAspect || 1;
      if (availW / availH > aspect) {
        targetH = availH;
        targetW = Math.round(availH * aspect);
      } else {
        targetW = availW;
        targetH = Math.round(availW / aspect);
      }
    } else {
      targetW = availW;
      targetH = availH;
      if (adaptWindowToFull) {
        this._matchWindowAspect(targetW / targetH);
      }
    }

    this.cssWidth = targetW;
    this.cssHeight = targetH;

    this.frameEl.style.width = `${targetW}px`;
    this.frameEl.style.height = `${targetH}px`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.vgaMode) {
      // Authentic 1993 VGA 640x480 (or 480x480 for 1:1 square figures)
      const aspect = targetW / targetH;
      if (Math.abs(aspect - 1) < 0.08) {
        this.pixelWidth = 480;
        this.pixelHeight = 480;
      } else {
        this.pixelWidth = 640;
        this.pixelHeight = Math.max(240, Math.round(640 / aspect));
      }
    } else {
      // Cap at reasonable max for smooth interactive Float64 worker rendering
      const maxDim = 1280;
      let pw = Math.round(targetW * dpr);
      let ph = Math.round(targetH * dpr);
      if (pw > maxDim || ph > maxDim) {
        const s = maxDim / Math.max(pw, ph);
        pw = Math.round(pw * s);
        ph = Math.round(ph * s);
      }
      this.pixelWidth = Math.max(120, pw);
      this.pixelHeight = Math.max(120, ph);
    }

    this.overlayCanvas.width = Math.round(targetW * dpr);
    this.overlayCanvas.height = Math.round(targetH * dpr);
    this.overlayCanvas.style.width = `${targetW}px`;
    this.overlayCanvas.style.height = `${targetH}px`;
    this.fractalCanvas.style.width = `${targetW}px`;
    this.fractalCanvas.style.height = `${targetH}px`;
  }

  _matchWindowAspect(canvasAspect) {
    const [xMin, xMax, yMin, yMax] = this.window;
    const cx = 0.5 * (xMin + xMax);
    const cy = 0.5 * (yMin + yMax);
    const spanX = xMax - xMin;
    const spanY = yMax - yMin;
    const curAspect = spanX / spanY;
    if (Math.abs(curAspect - canvasAspect) < 1e-4) return;
    if (canvasAspect > curAspect) {
      const newSpanX = spanY * canvasAspect;
      this.window = [cx - 0.5 * newSpanX, cx + 0.5 * newSpanX, yMin, yMax];
    } else {
      const newSpanY = spanX / canvasAspect;
      this.window = [xMin, xMax, cy - 0.5 * newSpanY, cy + 0.5 * newSpanY];
    }
  }

  /**
   * Convert CSS pixel coordinates relative to canvas top-left into math (x, y).
   */
  cssToMath(cssX, cssY) {
    const [xMin, xMax, yMin, yMax] = this.window;
    const x = xMin + (cssX / this.cssWidth) * (xMax - xMin);
    const y = yMax - (cssY / this.cssHeight) * (yMax - yMin);
    return { x, y };
  }

  /**
   * Convert math (x, y) into CSS pixel coordinates relative to canvas top-left.
   */
  mathToCss(x, y) {
    const [xMin, xMax, yMin, yMax] = this.window;
    const cssX = ((x - xMin) / (xMax - xMin)) * this.cssWidth;
    const cssY = ((yMax - y) / (yMax - yMin)) * this.cssHeight;
    return { cssX, cssY };
  }

  getBoxRect() {
    return this._boxRect;
  }

  zoomBy(factor, anchorMath = null) {
    const [xMin, xMax, yMin, yMax] = this.window;
    const ax = anchorMath ? anchorMath.x : 0.5 * (xMin + xMax);
    const ay = anchorMath ? anchorMath.y : 0.5 * (yMin + yMax);

    const newXMin = ax - (ax - xMin) * factor;
    const newXMax = ax + (xMax - ax) * factor;
    const newYMin = ay - (ay - yMin) * factor;
    const newYMax = ay + (yMax - ay) * factor;

    // Prevent zooming past Float64 precision limit (~1e-13 span)
    if (Math.abs(newXMax - newXMin) < 1e-13 || Math.abs(newYMax - newYMin) < 1e-13) {
      return false;
    }
    if (Math.abs(newXMax - newXMin) > 1e6 || Math.abs(newYMax - newYMin) > 1e6) {
      return false;
    }

    this.window = [newXMin, newXMax, newYMin, newYMax];
    return true;
  }

  _getRelativeCoords(ev) {
    const rect = this.overlayCanvas.getBoundingClientRect();
    return {
      cssX: ev.clientX - rect.left,
      cssY: ev.clientY - rect.top,
    };
  }

  _bindEvents() {
    const el = this.overlayCanvas;

    el.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      el.setPointerCapture(ev.pointerId);
      const pt = this._getRelativeCoords(ev);
      this._pointers.set(ev.pointerId, pt);

      if (this._pointers.size === 2) {
        // Begin pinch zoom
        this._dragging = false;
        this._boxZooming = false;
        const pts = [...this._pointers.values()];
        this._pinchStartDist = Math.hypot(pts[1].cssX - pts[0].cssX, pts[1].cssY - pts[0].cssY);
        this._pinchStartWin = [...this.window];
        return;
      }

      if (this.interactionMode === 'orbit' || ev.altKey) {
        const m = this.cssToMath(pt.cssX, pt.cssY);
        this.cb.onOrbitPin?.(m.x, m.y);
        return;
      }

      if (this.interactionMode === 'box' || ev.shiftKey) {
        this._boxZooming = true;
        this._dragStartPx = pt;
        this._boxRect = { x0: pt.cssX, y0: pt.cssY, x1: pt.cssX, y1: pt.cssY };
        this.cb.onOverlayUpdate?.();
        return;
      }

      this._dragging = true;
      this._didPreview = false;
      this._dragStartPx = pt;
      this._dragStartWin = [...this.window];
      el.classList.add('grabbing');
    });

    el.addEventListener('pointermove', (ev) => {
      const pt = this._getRelativeCoords(ev);
      if (this._pointers.has(ev.pointerId)) {
        this._pointers.set(ev.pointerId, pt);
      }

      // Two-finger pinch zoom
      if (this._pointers.size === 2 && this._pinchStartDist > 10) {
        const pts = [...this._pointers.values()];
        const dist = Math.hypot(pts[1].cssX - pts[0].cssX, pts[1].cssY - pts[0].cssY);
        const factor = this._pinchStartDist / Math.max(dist, 10);
        const midCssX = 0.5 * (pts[0].cssX + pts[1].cssX);
        const midCssY = 0.5 * (pts[0].cssY + pts[1].cssY);
        const [xMin, xMax, yMin, yMax] = this._pinchStartWin;
        const ax = xMin + (midCssX / this.cssWidth) * (xMax - xMin);
        const ay = yMax - (midCssY / this.cssHeight) * (yMax - yMin);
        this.window = [
          ax - (ax - xMin) * factor,
          ax + (xMax - ax) * factor,
          ay - (ay - yMin) * factor,
          ay + (yMax - ay) * factor,
        ];
        this._throttledPreview();
        return;
      }

      if (this._boxZooming && this._dragStartPx) {
        this._boxRect = {
          x0: this._dragStartPx.cssX,
          y0: this._dragStartPx.cssY,
          x1: pt.cssX,
          y1: pt.cssY,
        };
        this.cb.onOverlayUpdate?.();
        return;
      }

      if (this._dragging && this._dragStartPx && this._dragStartWin) {
        const dxPx = pt.cssX - this._dragStartPx.cssX;
        const dyPx = pt.cssY - this._dragStartPx.cssY;
        const [xMin, xMax, yMin, yMax] = this._dragStartWin;
        const dxMath = -(dxPx / this.cssWidth) * (xMax - xMin);
        const dyMath = (dyPx / this.cssHeight) * (yMax - yMin);
        this.window = [xMin + dxMath, xMax + dxMath, yMin + dyMath, yMax + dyMath];
        this._throttledPreview();
        return;
      }

      // Live cursor hover readout
      const m = this.cssToMath(pt.cssX, pt.cssY);
      this.cb.onHover?.(m.x, m.y, pt.cssX, pt.cssY);
    });

    const endPointer = (ev) => {
      this._pointers.delete(ev.pointerId);
      if (el.hasPointerCapture(ev.pointerId)) {
        el.releasePointerCapture(ev.pointerId);
      }

      if (this._boxZooming && this._boxRect) {
        const { x0, y0, x1, y1 } = this._boxRect;
        this._boxZooming = false;
        this._boxRect = null;
        const bw = Math.abs(x1 - x0);
        const bh = Math.abs(y1 - y0);
        if (bw > 8 && bh > 8) {
          const pA = this.cssToMath(Math.min(x0, x1), Math.max(y0, y1));
          const pB = this.cssToMath(Math.max(x0, x1), Math.min(y0, y1));
          // Maintain canvas aspect ratio so image doesn't stretch
          const aspect = this.cssWidth / this.cssHeight;
          const cx = 0.5 * (pA.x + pB.x);
          const cy = 0.5 * (pA.y + pB.y);
          let sx = Math.abs(pB.x - pA.x);
          let sy = Math.abs(pB.y - pA.y);
          if (sx / sy > aspect) {
            sy = sx / aspect;
          } else {
            sx = sy * aspect;
          }
          if (sx > 1e-13 && sy > 1e-13) {
            this.window = [cx - 0.5 * sx, cx + 0.5 * sx, cy - 0.5 * sy, cy + 0.5 * sy];
            this.cb.onWindowCommit?.(this.window);
          }
        }
        this.cb.onOverlayUpdate?.();
        return;
      }

      if (this._dragging) {
        this._dragging = false;
        const didPreview = this._didPreview;
        this._didPreview = false;
        el.classList.remove('grabbing');
        const moved =
          this._dragStartWin &&
          (this._dragStartWin[0] !== this.window[0] || this._dragStartWin[2] !== this.window[2]);
        if (moved || didPreview) {
          this.cb.onWindowCommit?.(this.window);
        }
        return;
      }

      if (this._pinchStartDist > 0 && this._pointers.size < 2) {
        this._pinchStartDist = 0;
        this.cb.onWindowCommit?.(this.window);
      }
    };

    el.addEventListener('pointerup', endPointer);
    el.addEventListener('pointercancel', endPointer);
    el.addEventListener('pointerleave', () => {
      if (!this._dragging && !this._boxZooming) {
        this.cb.onHoverEnd?.();
      }
    });

    // Mouse-wheel zoom centered on cursor
    el.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const pt = this._getRelativeCoords(ev);
        const anchor = this.cssToMath(pt.cssX, pt.cssY);
        const delta = Math.sign(ev.deltaY) * Math.min(Math.abs(ev.deltaY), 120);
        const factor = Math.pow(1.0022, delta);
        if (!this.zoomBy(factor, anchor)) return;

        this._throttledPreview();
        clearTimeout(this._wheelTimer);
        this._wheelTimer = setTimeout(() => {
          this.cb.onWindowCommit?.(this.window);
        }, 140);
      },
      { passive: false }
    );

    // Double-click zoom in
    el.addEventListener('dblclick', (ev) => {
      if (this.interactionMode === 'orbit') return;
      const pt = this._getRelativeCoords(ev);
      const anchor = this.cssToMath(pt.cssX, pt.cssY);
      const factor = ev.shiftKey ? 2.5 : 0.4;
      if (this.zoomBy(factor, anchor)) {
        this.cb.onWindowCommit?.(this.window);
      }
    });
  }

  _throttledPreview() {
    const now = performance.now();
    this.cb.onOverlayUpdate?.();
    if (now - this._lastPreviewTime > 45) {
      this._lastPreviewTime = now;
      this._didPreview = true;
      this.cb.onWindowPreview?.(this.window);
    }
  }
}
