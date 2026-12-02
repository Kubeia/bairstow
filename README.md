# Bairstow's Basins — Interactive Fractal Viewer

An interactive, zero-dependency Web Worker fractal explorer for **Bairstow's method basins of attraction**, reproducing all 42 examples from:

> Alan R. Glasson (February 1993), *"Visualisations of Bairstow's Basins"*, Technical Report 25 MATH 4, Department of Computer and Mathematical Sciences, Victoria University of Technology, Victoria, Australia.

## Features

- **Complete 42-Example Catalogue:** Browse all figures from the 1993 report across two-basin real plots, multi-basin zooms, complex `r`- and `s`-plane slices, and Fröberg's alternative remainder form — including an interactive perturbation slider ($\varepsilon$) for Example 35.
- **Custom Polynomial Lab:** Enter arbitrary polynomials $p(x)$ (in expanded or factored form) with automatic quadratic factor discovery.
- **Mathews & Fröberg Variants:** Switch live between standard Mathews ($u(x - r) + v$) and Fröberg ($u'x + v'$) remainder formulations on any example.
- **Multi-Threaded Float64 Engine:** Progressive 2-pass Web Worker tile rendering with cached raw iteration/basin buffers for instant re-coloring across palettes and shading modes.
- **Interactive Inspection:** Pan, scroll/box zoom with history, coordinate axes and fixed-point overlays, live/pinned Bairstow orbit tracing (`Alt+Click`), authentic 1993 VGA (`640×480`) toggle, PNG export (up to 2560 px), and hash-based shareable URLs.

## Running Locally

Because the viewer uses ES modules and module Web Workers, serve the directory over HTTP rather than opening `index.html` directly from `file://`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in your browser.

To run the automated mathematical verification suite, visit `http://localhost:8000/tests/test.html`.

## Publishing on GitHub Pages

This is a static site with no build step and relative asset paths:

1. Push the `main` branch to GitHub.
2. In your repository settings, go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and save.
