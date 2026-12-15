/**
 * Multi-threaded Web Worker Pool Renderer with progressive 2-pass refinement,
 * instant cancellation on viewport/parameter changes, and cached raw buffers
 * for sub-5ms re-coloring when switching visualization modes.
 */

import { mapPixelColor, preparePaletteContext } from '../math/palettes.js';

export class FractalRenderer {
  constructor(canvas, onStatus) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.onStatus = onStatus || (() => {});

    this.workerCount = Math.max(2, Math.min(navigator.hardwareConcurrency || 4, 12));
    this.workers = [];
    this.busy = [];
    this.queue = [];
    this.jobId = 0;

    // Preview scratch canvas for Pass 1 (1/4 linear resolution)
    this.previewCanvas = document.createElement('canvas');
    this.previewCtx = this.previewCanvas.getContext('2d', { alpha: false });

    // Cached full-resolution raw results for instant recoloring
    this.cache = null;
    this.activeJob = null;

    this._initWorkers();
  }

  _initWorkers() {
    const workerUrl = new URL('./worker.js', import.meta.url);
    for (let i = 0; i < this.workerCount; i++) {
      const w = new Worker(workerUrl, { type: 'module' });
      w.onmessage = (ev) => this._handleWorkerMessage(i, ev.data);
      w.onerror = (err) => {
        console.error('Bairstow worker error:', err);
        this.busy[i] = false;
        this._pumpQueue();
      };
      this.workers.push(w);
      this.busy.push(false);
    }
  }

  /**
   * Render a fractal configuration to the main canvas.
   * @param {object} config - { width, height, window, coeffsRe, coeffsIm, sliceMode, fixedRe, fixedIm, factors, algorithm, renderMode, shadedBasinIdx, maxIter, tol, matchRadius }
   * @param {object} [opts] - { previewOnly: boolean, skipPreview: boolean }
   */
  render(config, opts = {}) {
    this.jobId++;
    const jobId = this.jobId;
    this.queue = [];

    const { width, height } = config;
    if (width <= 0 || height <= 0) return;

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    const startTime = performance.now();
    const previewOnly = Boolean(opts.previewOnly);
    const skipPreview = !previewOnly && (Boolean(opts.skipPreview) || width * height < 90000);

    this.activeJob = {
      jobId,
      config,
      startTime,
      previewOnly,
      fullTilesRemaining: 0,
      fullTilesTotal: 0,
      previewTilesRemaining: 0,
      completedFullStrips: [],
      imageData: null,
      basins: null,
      iters: null,
    };

    if (!skipPreview) {
      this._enqueuePass(jobId, config, 1);
    }
    if (!previewOnly) {
      this._enqueuePass(jobId, config, 2);
    }

    this.onStatus({
      phase: previewOnly ? 'preview' : 'rendering',
      progress: 0,
      workers: this.workerCount,
      elapsedMs: 0,
    });
    this._pumpQueue();
  }

  _enqueuePass(jobId, config, pass) {
    const scale = pass === 1 ? 4 : 1;
    const w = Math.max(16, Math.ceil(config.width / scale));
    const h = Math.max(16, Math.ceil(config.height / scale));

    if (pass === 1) {
      this.previewCanvas.width = w;
      this.previewCanvas.height = h;
      this.activeJob.previewImageData = this.previewCtx.createImageData(w, h);
    } else {
      this.activeJob.imageData = this.ctx.createImageData(w, h);
      this.activeJob.basins = new Int8Array(w * h);
      this.activeJob.iters = new Uint16Array(w * h);
    }

    const tileCount = pass === 1 ? Math.min(this.workerCount, 4) : Math.min(h, this.workerCount * 3);
    const rowsPerTile = Math.ceil(h / tileCount);
    let tileId = 0;

    for (let yStart = 0; yStart < h; yStart += rowsPerTile) {
      const yEnd = Math.min(h, yStart + rowsPerTile);
      this.queue.push({
        jobId,
        pass,
        tileId: tileId++,
        width: w,
        height: h,
        yStart,
        yEnd,
        window: config.window,
        coeffsRe: config.coeffsRe,
        coeffsIm: config.coeffsIm || null,
        sliceMode: config.sliceMode,
        fixedRe: config.fixedRe || 0,
        fixedIm: config.fixedIm || 0,
        factors: config.factors,
        algorithm: config.algorithm,
        renderMode: config.renderMode,
        colorScheme: config.colorScheme || 'vga',
        shadedBasinIdx: config.shadedBasinIdx ?? 0,
        maxIter: config.maxIter,
        tol: config.tol,
        matchRadius: config.matchRadius,
      });
    }

    if (pass === 1) {
      this.activeJob.previewTilesRemaining = tileId;
    } else {
      this.activeJob.fullTilesRemaining = tileId;
      this.activeJob.fullTilesTotal = tileId;
    }
  }

  _pumpQueue() {
    for (let i = 0; i < this.workerCount; i++) {
      if (!this.busy[i] && this.queue.length > 0) {
        const task = this.queue.shift();
        if (task.jobId !== this.jobId) continue;
        this.busy[i] = true;
        this.workers[i].postMessage(task);
      }
    }
  }

  _handleWorkerMessage(workerIdx, data) {
    this.busy[workerIdx] = false;

    const job = this.activeJob;
    if (!job || data.jobId !== this.jobId) {
      this._pumpQueue();
      return;
    }

    if (data.pass === 1) {
      const img = job.previewImageData;
      const u32 = new Uint32Array(img.data.buffer);
      u32.set(data.pixels, data.yStart * data.width);
      job.previewTilesRemaining--;

      if (job.previewTilesRemaining === 0) {
        this.previewCtx.putImageData(img, 0, 0);
        // Only paint preview if full render hasn't finished yet
        if (job.previewOnly || job.fullTilesRemaining > 0) {
          this.ctx.imageSmoothingEnabled = false;
          this.ctx.drawImage(this.previewCanvas, 0, 0, this.canvas.width, this.canvas.height);
          // Re-blit any Pass 2 strips that finished before Pass 1 so the coarse
          // 1/4-res preview never clobbers already-rendered full-res strips.
          if (!job.previewOnly && job.imageData && job.completedFullStrips.length > 0) {
            for (const strip of job.completedFullStrips) {
              this.ctx.putImageData(
                job.imageData,
                0,
                0,
                0,
                strip.yStart,
                job.config.width,
                strip.yEnd - strip.yStart
              );
            }
          }
        }
        if (job.previewOnly) {
          this.onStatus({
            phase: 'preview-done',
            progress: 1,
            workers: this.workerCount,
            elapsedMs: performance.now() - job.startTime,
          });
        }
      }
    } else if (data.pass === 2) {
      const offset = data.yStart * data.width;
      const img = job.imageData;
      const u32 = new Uint32Array(img.data.buffer);
      u32.set(data.pixels, offset);
      job.basins.set(data.basins, offset);
      job.iters.set(data.iters, offset);
      job.completedFullStrips.push({ yStart: data.yStart, yEnd: data.yEnd });

      job.fullTilesRemaining--;
      const doneCount = job.fullTilesTotal - job.fullTilesRemaining;
      const progress = doneCount / job.fullTilesTotal;
      const elapsedMs = performance.now() - job.startTime;

      if (job.fullTilesRemaining === 0) {
        // Commit the complete full-resolution buffer once all Pass 2 tiles finish
        this.ctx.putImageData(img, 0, 0);
        // Save cache for instant recoloring
        this.cache = {
          width: job.config.width,
          height: job.config.height,
          maxIter: job.config.maxIter,
          basins: job.basins,
          iters: job.iters,
        };
        this.onStatus({
          phase: 'done',
          progress: 1,
          workers: this.workerCount,
          elapsedMs,
        });
      } else {
        // Paint completed strip directly onto the main canvas
        this.ctx.putImageData(
          img,
          0,
          0,
          0,
          data.yStart,
          data.width,
          data.yEnd - data.yStart
        );
        this.onStatus({
          phase: 'rendering',
          progress,
          workers: this.workerCount,
          elapsedMs,
        });
      }
    }

    this._pumpQueue();
  }

  /**
   * Instantly re-color the cached full-resolution canvas when only palette/renderMode changes.
   * Returns true if cache was valid and recolored, false if a full render is needed.
   */
  recolorCached(factors, renderMode, colorScheme = 'vga', shadedBasinIdx = 0) {
    if (!this.cache) return false;
    const { width, height, maxIter, basins, iters } = this.cache;
    if (this.canvas.width !== width || this.canvas.height !== height) return false;

    const t0 = performance.now();
    const img = this.ctx.createImageData(width, height);
    const u32 = new Uint32Array(img.data.buffer);
    const paletteCtx = preparePaletteContext(factors, colorScheme);

    for (let i = 0; i < basins.length; i++) {
      u32[i] = mapPixelColor(basins[i], iters[i], maxIter, paletteCtx, renderMode, shadedBasinIdx);
    }

    this.ctx.putImageData(img, 0, 0);
    this.onStatus({
      phase: 'done',
      progress: 1,
      workers: this.workerCount,
      elapsedMs: performance.now() - t0,
      recolored: true,
    });
    return true;
  }

  /**
   * Render a high-resolution snapshot into a fresh offscreen canvas for PNG export.
   * Supports tile progress callbacks and AbortSignal cancellation.
   */
  renderOffscreen(config, opts = {}) {
    const { onProgress, signal } = opts;
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Export cancelled', 'AbortError'));
        return;
      }

      const { width, height } = config;
      const offCanvas = document.createElement('canvas');
      offCanvas.width = width;
      offCanvas.height = height;
      const ctx = offCanvas.getContext('2d', { alpha: false });
      const img = ctx.createImageData(width, height);
      const u32 = new Uint32Array(img.data.buffer);

      const workerUrl = new URL('./worker.js', import.meta.url);
      const count = Math.min(this.workerCount, 8);
      const tiles = count * 2;
      const rowsPerTile = Math.ceil(height / tiles);
      const tasks = [];
      let tileId = 0;

      for (let yStart = 0; yStart < height; yStart += rowsPerTile) {
        const yEnd = Math.min(height, yStart + rowsPerTile);
        tasks.push({
          jobId: 1,
          pass: 2,
          tileId: tileId++,
          width,
          height,
          yStart,
          yEnd,
          window: config.window,
          coeffsRe: config.coeffsRe,
          coeffsIm: config.coeffsIm || null,
          sliceMode: config.sliceMode,
          fixedRe: config.fixedRe || 0,
          fixedIm: config.fixedIm || 0,
          factors: config.factors,
          algorithm: config.algorithm,
          renderMode: config.renderMode,
          colorScheme: config.colorScheme || 'vga',
          shadedBasinIdx: config.shadedBasinIdx ?? 0,
          maxIter: config.maxIter,
          tol: config.tol,
          matchRadius: config.matchRadius,
        });
      }

      const totalTiles = tasks.length;
      let remaining = totalTiles;
      let settled = false;
      const pool = [];

      const cleanup = () => {
        if (signal && onAbort) {
          signal.removeEventListener('abort', onAbort);
        }
        pool.forEach((w) => w.terminate());
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new DOMException('Export cancelled', 'AbortError'));
      };

      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true });
      }

      onProgress?.(0);

      for (let i = 0; i < count; i++) {
        const w = new Worker(workerUrl, { type: 'module' });
        pool.push(w);
        const dispatch = () => {
          if (!settled && tasks.length > 0) {
            w.postMessage(tasks.shift());
          }
        };
        w.onmessage = (ev) => {
          if (settled) return;
          const data = ev.data;
          u32.set(data.pixels, data.yStart * width);
          remaining--;
          onProgress?.((totalTiles - remaining) / totalTiles);
          if (remaining === 0) {
            settled = true;
            ctx.putImageData(img, 0, 0);
            cleanup();
            resolve(offCanvas);
          } else {
            dispatch();
          }
        };
        w.onerror = (err) => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(err);
        };
        dispatch();
      }
    });
  }

  destroy() {
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
  }
}
