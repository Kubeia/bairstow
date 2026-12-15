/**
 * Mathematical Canvas Overlay Renderer:
 *  - Subtle axes, origin hairlines, and smart scientific-notation coordinate grid
 *  - Fixed-point markers (r*, s*) with crisp high-contrast halos & factor labels
 *  - Interactive Bairstow orbit path tracer (r_0, s_0) -> (r_1, s_1) -> ... -> (r*, s*)
 *  - Shift+drag box-zoom selection marquee
 */

import { getColorScheme, resolveRGB, rgbToHex } from '../math/palettes.js';

export function formatCoord(val, span) {
  if (Math.abs(val) < span * 1e-9) return '0';
  if (span < 1e-3 || Math.abs(val) >= 1e5) {
    return val.toPrecision(6);
  }
  const decimals = Math.max(1, Math.min(8, Math.ceil(-Math.log10(span)) + 2));
  return Number(val.toFixed(decimals)).toString();
}

export class OverlayRenderer {
  constructor(overlayCanvas, viewport) {
    this.canvas = overlayCanvas;
    this.ctx = overlayCanvas.getContext('2d');
    this.viewport = viewport;
  }

  draw({
    factors,
    sliceMode,
    showAxes,
    showFixedPoints,
    colorScheme,
    orbit,
    boxRect,
  }) {
    const ctx = this.ctx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.viewport.cssWidth;
    const h = this.viewport.cssHeight;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    this._renderLayers(ctx, w, h, this.viewport.window, {
      factors,
      sliceMode,
      showAxes,
      showFixedPoints,
      colorScheme,
      orbit,
      boxRect,
    });

    ctx.restore();
  }

  /**
   * Render mathematical overlays onto an arbitrary target context (e.g., high-res PNG export).
   */
  drawToContext(ctx, targetW, targetH, win, opts) {
    const scale = Math.max(1, targetW / Math.max(this.viewport.cssWidth || 640, 320));
    const logicalW = targetW / scale;
    const logicalH = targetH / scale;
    ctx.save();
    ctx.scale(scale, scale);
    this._renderLayers(ctx, logicalW, logicalH, win, { ...opts, boxRect: null });
    ctx.restore();
  }

  _renderLayers(
    ctx,
    w,
    h,
    win,
    { factors, sliceMode, showAxes, showFixedPoints, colorScheme, orbit, boxRect }
  ) {
    const [xMin, xMax, yMin, yMax] = win;
    const mapPt = (x, y) => ({
      cssX: ((x - xMin) / (xMax - xMin)) * w,
      cssY: ((yMax - y) / (yMax - yMin)) * h,
    });

    if (showAxes) {
      this._drawAxes(ctx, w, h, win, mapPt, sliceMode, colorScheme);
    }
    if (showFixedPoints && factors && factors.length > 0) {
      this._drawFixedPoints(ctx, w, h, mapPt, factors, sliceMode, colorScheme);
    }
    if (orbit && orbit.points && orbit.points.length > 0) {
      this._drawOrbit(ctx, w, h, mapPt, orbit, sliceMode);
    }
    if (boxRect) {
      this._drawBoxZoom(ctx, boxRect);
    }
  }

  _drawAxes(ctx, w, h, win, mapPt, sliceMode, colorScheme) {
    const [xMin, xMax, yMin, yMax] = win;
    const spanX = xMax - xMin;
    const spanY = yMax - yMin;

    const stepX = niceStep(spanX / 6);
    const stepY = niceStep(spanY / 6);

    const scheme = getColorScheme(colorScheme || 'vga');
    const bg = scheme.colors?.white || [238, 238, 238];
    const isDarkBg = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2] < 80;

    ctx.lineWidth = 1;
    ctx.font = '11px ui-monospace, "SF Mono", Menlo, Consolas, monospace';

    // Gridlines (adapted to light/dark scheme luminance)
    ctx.strokeStyle = isDarkBg ? 'rgba(232, 237, 245, 0.20)' : 'rgba(20, 24, 34, 0.20)';
    ctx.beginPath();
    const startX = Math.ceil(xMin / stepX) * stepX;
    for (let x = startX; x <= xMax + stepX * 0.01; x += stepX) {
      const { cssX } = mapPt(x, yMin);
      ctx.moveTo(cssX, 0);
      ctx.lineTo(cssX, h);
    }
    const startY = Math.ceil(yMin / stepY) * stepY;
    for (let y = startY; y <= yMax + stepY * 0.01; y += stepY) {
      const { cssY } = mapPt(xMin, y);
      ctx.moveTo(0, cssY);
      ctx.lineTo(w, cssY);
    }
    ctx.stroke();

    // Highlight x = 0 and y = 0 axes if visible
    ctx.strokeStyle = isDarkBg ? 'rgba(232, 237, 245, 0.62)' : 'rgba(15, 20, 30, 0.58)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (xMin < 0 && xMax > 0) {
      const { cssX } = mapPt(0, 0);
      ctx.moveTo(cssX, 0);
      ctx.lineTo(cssX, h);
    }
    if (yMin < 0 && yMax > 0) {
      const { cssY } = mapPt(0, 0);
      ctx.moveTo(0, cssY);
      ctx.lineTo(w, cssY);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Axis labels along bottom and left edges with pill backing
    const xAxisName =
      sliceMode === 'real-rs' ? 'r' : sliceMode === 'complex-r' ? 'Re(r)' : 'Re(s)';
    const yAxisName =
      sliceMode === 'real-rs' ? 's' : sliceMode === 'complex-r' ? 'Im(r)' : 'Im(s)';

    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'center';
    for (let x = startX; x <= xMax + stepX * 0.01; x += stepX) {
      const { cssX } = mapPt(x, yMin);
      if (cssX < 38 || cssX > w - 38) continue;
      const lbl = formatCoord(x, spanX);
      drawPillText(ctx, lbl, cssX, h - 6);
    }

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (let y = startY; y <= yMax + stepY * 0.01; y += stepY) {
      const { cssY } = mapPt(xMin, y);
      if (cssY < 24 || cssY > h - 26) continue;
      const lbl = formatCoord(y, spanY);
      drawPillText(ctx, lbl, 6, cssY, 'left');
    }

    // Axis title badges
    drawPillText(ctx, xAxisName, w - 10, h - 8, 'right');
    drawPillText(ctx, yAxisName, 10, 14, 'left');
  }

  _drawFixedPoints(ctx, w, h, mapPt, factors, sliceMode, colorScheme) {
    ctx.font = '600 11px ui-monospace, "SF Mono", Menlo, Consolas, monospace';

    for (let i = 0; i < factors.length; i++) {
      const f = factors[i];
      let px, py;
      if (sliceMode === 'real-rs') {
        px = f.rRe;
        py = f.sRe;
      } else if (sliceMode === 'complex-r') {
        px = f.rRe;
        py = f.rIm;
      } else {
        px = f.sRe;
        py = f.sIm;
      }

      const { cssX, cssY } = mapPt(px, py);
      if (cssX < -20 || cssX > w + 20 || cssY < -20 || cssY > h + 20) continue;

      const rgb = resolveRGB(f.color, colorScheme || 'vga');
      const fill = rgbToHex(rgb);

      // Outer high-contrast target ring
      ctx.beginPath();
      ctx.arc(cssX, cssY, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(12, 15, 22, 0.85)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cssX, cssY, 5, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Label pill offset smartly
      const label =
        sliceMode === 'real-rs'
          ? `(${trimNum(f.rRe)}, ${trimNum(f.sRe)})`
          : f.label;
      const lx = cssX > w - 120 ? cssX - 10 : cssX + 10;
      const align = cssX > w - 120 ? 'right' : 'left';
      drawPillText(ctx, label, lx, cssY - 8, align);
    }
  }

  _drawOrbit(ctx, w, h, mapPt, orbit, sliceMode) {
    const pts = orbit.points;
    if (pts.length === 0) return;

    const screenPts = pts.map((p) => {
      const x = sliceMode === 'real-rs' ? p.rRe : sliceMode === 'complex-r' ? p.rRe : p.sRe;
      const y = sliceMode === 'real-rs' ? p.sRe : sliceMode === 'complex-r' ? p.rIm : p.sIm;
      return mapPt(x, y);
    });

    // Draw connecting segments with outer dark casing + gold line
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const drawPath = () => {
      ctx.beginPath();
      for (let i = 0; i < screenPts.length; i++) {
        const sp = screenPts[i];
        // Clamp far-away iterates smoothly so canvas lines stay crisp
        const cx = Math.max(-2000, Math.min(w + 2000, sp.cssX));
        const cy = Math.max(-2000, Math.min(h + 2000, sp.cssY));
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    };

    ctx.strokeStyle = 'rgba(10, 12, 18, 0.78)';
    ctx.lineWidth = 4;
    drawPath();

    ctx.strokeStyle = '#f5c242';
    ctx.lineWidth = 1.8;
    drawPath();

    // Draw iterate dots (cap labels to first 12 steps for clarity)
    const maxDots = Math.min(screenPts.length, 40);
    for (let i = 0; i < maxDots; i++) {
      const { cssX, cssY } = screenPts[i];
      if (cssX < -30 || cssX > w + 30 || cssY < -30 || cssY > h + 30) continue;

      const isStart = i === 0;
      const isEnd = i === screenPts.length - 1;
      const radius = isStart ? 5.5 : isEnd ? 5 : 3;

      ctx.beginPath();
      ctx.arc(cssX, cssY, radius + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cssX, cssY, radius, 0, Math.PI * 2);
      ctx.fillStyle = isStart ? '#ffffff' : isEnd ? '#34d399' : '#f5c242';
      ctx.fill();
    }
  }

  _drawBoxZoom(ctx, boxRect) {
    const x = Math.min(boxRect.x0, boxRect.x1);
    const y = Math.min(boxRect.y0, boxRect.y1);
    const bw = Math.abs(boxRect.x1 - boxRect.x0);
    const bh = Math.abs(boxRect.y1 - boxRect.y0);

    ctx.fillStyle = 'rgba(245, 194, 66, 0.14)';
    ctx.fillRect(x, y, bw, bh);

    ctx.strokeStyle = 'rgba(12, 15, 22, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, bw, bh);

    ctx.strokeStyle = '#f5c242';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(x, y, bw, bh);
    ctx.setLineDash([]);
  }
}

function niceStep(rawStep) {
  if (!Number.isFinite(rawStep) || rawStep <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const frac = rawStep / pow;
  let nice;
  if (frac <= 1.2) nice = 1;
  else if (frac <= 2.5) nice = 2;
  else if (frac <= 6) nice = 5;
  else nice = 10;
  return nice * pow;
}

function trimNum(v) {
  if (Math.abs(v) < 1e-7) return '0';
  if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
  return Number(v.toFixed(3)).toString();
}

function drawPillText(ctx, text, x, y, align = 'center') {
  ctx.save();
  const m = ctx.measureText(text);
  const padX = 5;
  const boxH = 16;
  const boxW = m.width + padX * 2;
  let bx = x - boxW / 2;
  if (align === 'left') bx = x;
  else if (align === 'right') bx = x - boxW;
  const by = y - boxH / 2;

  ctx.fillStyle = 'rgba(14, 17, 24, 0.82)';
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 4);
  ctx.fill();

  ctx.fillStyle = '#e8edf5';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX, y + 0.5);
  ctx.restore();
}
