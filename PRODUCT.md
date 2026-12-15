# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Math and fractal enthusiasts discovering and interactively exploring Alan R. Glasson's 1993 technical report (*"Visualisations of Bairstow's Basins"*) online. They arrive to browse the 42 historical plates, zoom deeply into chaotic boundaries, trace individual Bairstow iteration orbits, compare algorithmic variants, and test their own polynomials in the browser.

## Product Purpose

Serve as a faithful interactive archival edition of Alan R. Glasson's February 1993 Victoria University of Technology Technical Report (`25 MATH 4`), turning all 42 static figures into a live, inspectable instrument alongside documented errata, a custom polynomial lab, and technical background reading. Success means visitors can reliably reproduce every plate from the report, explore beyond the original 1993 windows and parameters without numerical artifacts, and share or export exact views.

## Positioning

Unlike generic Mandelbrot, Julia, or Newton fractal viewers—and unlike `float32` WebGL shaders that break down near $10^{-6}$ precision—**Bairstow's Basins** is a dedicated interactive companion to Technical Report `25 MATH 4`. It pairs exact IEEE-754 `Float64` Web Worker computation (sustaining 20,000× zooms such as Example 33 and $\varepsilon = 10^{-8}$ perturbations in Example 35) with the complete 42-example catalogue, live Mathews vs. Fröberg remainder switching, real and complex slices, orbit tracing, and zero external dependencies.

## Operating Context

- **Discovery & exploration:** Direct browser sessions on desktop (and web browsers generally), navigating between the interactive viewer (`index.html`), the mathematical background and report digest (`bairstow.html`), and the implementation walkthrough (`walkthrough.html`).
- **Sharing & archival output:** URL hash links encoding example/polynomial, algorithm, slice, color scheme, render mode, and window bounds, plus PNG exports (current canvas, authentic VGA `640×480` / `480×480`, `1600px`, and `2560px`).
- **Local development & verification:** Served over HTTP (e.g. `python3 -m http.server 8000`) because ES modules and module Web Workers require an HTTP origin, with an automated mathematical test suite at `tests/test.html`.
- **Hosting:** Static GitHub Pages deployment from the `main` branch root (`.nojekyll`, relative paths, no build step).

## Capabilities and Constraints

### Confirmed Capabilities
- **42-Example Catalogue:** All figures from the 1993 report across four chapters (Ex. 1–13 two-basin real B&W, Ex. 14–35 multi-basin real & deep zooms, Ex. 36–41 complex $r$- and $s$-plane slices, Ex. 42 Fröberg alternative form), with original commentary, cross-linked related examples, documented 1993 caption errata, and an interactive perturbation slider ($\varepsilon$) for Example 35.
- **Custom Polynomial Lab:** Recursive polynomial parser (expanded or factored form) with automatic Aberth–Ehrlich quadratic factor discovery across real and complex domains.
- **Algorithm & Slice Controls:** Live toggling between Mathews ($u(x - r) + v$) and Fröberg ($u'x + v'$) remainder formulations; Real $(r, s)$, $\mathbb{C}$ $r$-plane, and $\mathbb{C}$ $s$-plane slices with configurable fixed complex parameter; adjustable max iterations, convergence tolerance, and exact window bounds.
- **Float64 Parallel Engine:** Progressive 2-pass Web Worker tile rendering with cached raw basin/iteration buffers enabling instant re-coloring across 10 semantic color schemes and 5 shading/contour modes, plus per-factor swatch overrides.
- **Interactive Inspection & Export:** Pan, scroll/box zoom with back/forward history, coordinate axes and fixed-point overlays, live/pinned Bairstow orbit tracing (`Alt+Click`), authentic 1993 VGA (`640×480`) resolution toggle, report-frame vs. full-bleed framing, high-resolution PNG export, and shareable URL hashes.
- **Companion Reading & Verification:** Mathematical guide and report summary (`bairstow.html`), architecture walkthrough (`walkthrough.html`), and automated verification suite (`tests/test.html`).

### Durable Technical Constraints
- **Zero dependencies, no build step:** Vanilla ES modules, HTML5 Canvas, and native CSS only; must remain directly deployable as a static site on GitHub Pages with relative asset paths.
- **IEEE-754 Float64 numerical precision:** Core Bairstow iteration and deep zooms must maintain 64-bit floating-point accuracy (not degraded to `float32`).
- **Archival fidelity:** Preserve all 42 examples from Technical Report `25 MATH 4`, their mathematical parameters, and documented 1993 errata.

### Open / Undecided Facts
- Whether the original 1993 PDF (`TECHNICALREPORT25_compressed (1).pdf`, currently gitignored locally) will remain local-only or ever be linked/hosted.
- Specific formal accessibility compliance targets or mobile/touch workflow priorities beyond existing features.

## Brand Commitments

- **Product name:** Bairstow's Basins.
- **Archival identity & attribution:** Technical Report `25 MATH 4` (`25M4`), February 1993, by Alan R. Glasson, Department of Computer and Mathematical Sciences, Victoria University of Technology, Victoria, Australia.
- **Existing assets:** `favicon.svg` (four-basin saddle emblem).
- **Voice & terminology:** Clear, rigorous, historically faithful mathematical prose using the report's established terms (Mathews vs. Fröberg remainder forms, fixed points, quadratic factors, basins of attraction, singular locus $D = 0$, caption errata).

## Evidence on Hand

- `js/presets/examples.js`: Complete parameters, factor coordinates, report comments, related-example links, and errata for Examples 1–42.
- `bairstow.html`: Illustrated explanation of Bairstow's algorithm, fractal boundary mechanisms, summary of report Sections 1–7, catalogue guide, errata, and original references.
- `walkthrough.html`: Module-by-module Float64 engine, Web Worker pool, parser, and UI architecture walkthrough.
- `tests/test.html`: Automated mathematical verification suite.
- `favicon.svg`: Existing brand icon.
- `TECHNICALREPORT25_compressed (1).pdf`: Local reference copy of the 1993 report (untracked via `.gitignore`).
- **Absences not to fabricate:** No user testimonials, external press mentions, benchmark claims beyond real measurements, or usage statistics.

## Product Principles

1. **Archival fidelity first:** Every reproduction of Examples 1–42, their errata, and their mathematical parameters must honor Alan R. Glasson's 1993 report accurately.
2. **True precision over shortcuts:** Preserve IEEE-754 Float64 accuracy so deep zooms and tiny perturbations reveal real mathematical structure rather than numerical noise.
3. **Zero-friction static portability:** Keep the application dependency-free, build-free, and directly runnable on static hosting like GitHub Pages.
4. **Immediate exploratory depth:** Let visitors move seamlessly from browsing the 42 curated plates to zooming, tracing orbits, switching formulations, and testing custom polynomials.

## Accessibility & Inclusion

Existing codebase support includes a colorblind-safe Okabe–Ito basin palette (`okabe` in `js/math/palettes.js`), full keyboard shortcut coverage for navigation and toggles, ARIA landmarks/labels, and `aria-live="polite"` toast feedback. No formal external accessibility standard (e.g., WCAG AA/AAA target) has been explicitly mandated yet.
