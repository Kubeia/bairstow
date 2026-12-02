/**
 * Color schemes, palettes & shading mappers for Bairstow's Basins.
 *
 * Every scheme defines semantic RGB colors for all basin slots plus
 * singular/diverged points, Example 2 cyclic 3-stop shading, and
 * Examples 40–41 iteration contour tones.
 */

export const COLOR_SCHEMES = {
  vga: {
    id: 'vga',
    name: '1993 VGA Original',
    preview: ['#eeeeee', '#222ac6', '#14923e', '#bc1a24', '#e8d426'],
    singular: [14, 14, 16],
    contourLight: [238, 238, 238],
    contourDark: [18, 18, 20],
    shadedStops: [
      [238, 238, 238],
      [170, 170, 174],
      [92, 92, 98],
    ],
    colors: {
      white:     [238, 238, 238],
      black:     [18, 18, 20],
      blue:      [34, 42, 198],
      green:     [20, 146, 62],
      red:       [188, 26, 36],
      yellow:    [232, 212, 38],
      lightBlue: [36, 134, 212],
      purple:    [186, 26, 182],
      orange:    [232, 122, 24],
      teal:      [20, 168, 158],
      pink:      [230, 96, 152],
      lime:      [134, 196, 36],
      indigo:    [96, 68, 210],
      amber:     [204, 154, 24],
      coral:     [224, 88, 72],
      slate:     [110, 128, 154],
    },
  },

  modern: {
    id: 'modern',
    name: 'Modern Editorial',
    preview: ['#e8ecf2', '#3b6cf5', '#16b872', '#e53e52', '#f5ca36'],
    singular: [18, 21, 29],
    contourLight: [232, 236, 242],
    contourDark: [28, 34, 48],
    shadedStops: [
      [232, 236, 242],
      [164, 178, 198],
      [88, 104, 132],
    ],
    colors: {
      white:     [232, 236, 242],
      black:     [26, 32, 46],
      blue:      [59, 108, 245],
      green:     [22, 184, 114],
      red:       [229, 62, 82],
      yellow:    [245, 202, 54],
      lightBlue: [45, 182, 240],
      purple:    [184, 72, 236],
      orange:    [245, 134, 48],
      teal:      [26, 196, 178],
      pink:      [242, 104, 168],
      lime:      [146, 212, 54],
      indigo:    [114, 92, 242],
      amber:     [224, 168, 42],
      coral:     [240, 102, 86],
      slate:     [128, 148, 176],
    },
  },

  vintage: {
    id: 'vintage',
    name: '1993 Report Print',
    preview: ['#f2ead7', '#2d5678', '#4f7d5e', '#c25442', '#d9a43b'],
    singular: [24, 22, 20],
    contourLight: [242, 234, 215],
    contourDark: [36, 38, 48],
    shadedStops: [
      [242, 234, 215],
      [204, 190, 158],
      [130, 116, 92],
    ],
    colors: {
      white:     [242, 234, 215],
      black:     [33, 37, 48],
      blue:      [45, 86, 120],
      green:     [79, 125, 94],
      red:       [194, 84, 66],
      yellow:    [217, 164, 59],
      lightBlue: [94, 146, 166],
      purple:    [130, 78, 110],
      orange:    [210, 118, 56],
      teal:      [64, 132, 124],
      pink:      [194, 116, 124],
      lime:      [136, 156, 74],
      indigo:    [76, 82, 138],
      amber:     [196, 144, 52],
      coral:     [206, 104, 84],
      slate:     [114, 122, 134],
    },
  },

  ocean: {
    id: 'ocean',
    name: 'Oceanic Reef',
    preview: ['#e8f4f8', '#1b5e9c', '#18a4a0', '#e86f5c', '#f0c46c'],
    singular: [8, 18, 30],
    contourLight: [232, 244, 248],
    contourDark: [13, 36, 62],
    shadedStops: [
      [232, 244, 248],
      [148, 202, 222],
      [56, 122, 156],
    ],
    colors: {
      white:     [232, 244, 248],
      black:     [13, 36, 62],
      blue:      [27, 94, 156],
      green:     [24, 164, 160],
      red:       [232, 111, 92],
      yellow:    [240, 196, 108],
      lightBlue: [94, 194, 230],
      purple:    [86, 92, 186],
      orange:    [242, 148, 84],
      teal:      [16, 132, 138],
      pink:      [236, 126, 156],
      lime:      [112, 198, 138],
      indigo:    [46, 58, 136],
      amber:     [222, 174, 82],
      coral:     [238, 124, 108],
      slate:     [96, 136, 162],
    },
  },

  sunset: {
    id: 'sunset',
    name: 'Sunset Terracotta',
    preview: ['#fdf0df', '#5e3582', '#e86a33', '#c93654', '#f2b84b'],
    singular: [24, 14, 28],
    contourLight: [253, 240, 223],
    contourDark: [44, 22, 54],
    shadedStops: [
      [253, 240, 223],
      [236, 182, 142],
      [172, 92, 86],
    ],
    colors: {
      white:     [253, 240, 223],
      black:     [42, 22, 52],
      blue:      [94, 53, 130],
      green:     [232, 106, 51],
      red:       [201, 54, 84],
      yellow:    [242, 184, 75],
      lightBlue: [56, 114, 133],
      purple:    [164, 58, 124],
      orange:    [245, 136, 62],
      teal:      [72, 142, 136],
      pink:      [238, 112, 138],
      lime:      [196, 178, 72],
      indigo:    [68, 52, 118],
      amber:     [230, 152, 58],
      coral:     [242, 126, 102],
      slate:     [128, 106, 132],
    },
  },

  neon: {
    id: 'neon',
    name: 'Synthwave Neon',
    preview: ['#101322', '#00e5ff', '#8cff32', '#ff2e97', '#ffcf24'],
    singular: [4, 5, 10],
    contourLight: [0, 229, 255],
    contourDark: [16, 19, 34],
    shadedStops: [
      [16, 19, 34],
      [42, 46, 86],
      [88, 62, 142],
    ],
    colors: {
      white:     [16, 19, 34],
      black:     [255, 46, 151],
      blue:      [0, 229, 255],
      green:     [140, 255, 50],
      red:       [255, 46, 151],
      yellow:    [255, 207, 36],
      lightBlue: [79, 139, 255],
      purple:    [172, 82, 255],
      orange:    [255, 116, 46],
      teal:      [0, 240, 184],
      pink:      [255, 106, 206],
      lime:      [188, 255, 76],
      indigo:    [116, 98, 255],
      amber:     [255, 180, 48],
      coral:     [255, 92, 92],
      slate:     [124, 142, 186],
    },
  },

  obsidian: {
    id: 'obsidian',
    name: 'Obsidian & Gold',
    preview: ['#181c24', '#e5b842', '#2e9b78', '#c84654', '#4e7ca8'],
    singular: [8, 10, 14],
    contourLight: [229, 184, 66],
    contourDark: [24, 28, 36],
    shadedStops: [
      [24, 28, 36],
      [52, 60, 76],
      [96, 104, 120],
    ],
    colors: {
      white:     [24, 28, 36],
      black:     [229, 184, 66],
      blue:      [78, 124, 168],
      green:     [46, 155, 120],
      red:       [200, 70, 84],
      yellow:    [229, 184, 66],
      lightBlue: [112, 168, 198],
      purple:    [154, 106, 186],
      orange:    [214, 130, 62],
      teal:      [54, 166, 156],
      pink:      [212, 114, 144],
      lime:      [148, 182, 74],
      indigo:    [98, 104, 186],
      amber:     [238, 204, 120],
      coral:     [218, 102, 86],
      slate:     [134, 146, 166],
    },
  },

  botanical: {
    id: 'botanical',
    name: 'Botanical Earth',
    preview: ['#efeae0', '#3a7c82', '#487a52', '#b84c38', '#d48c3b'],
    singular: [22, 26, 22],
    contourLight: [239, 234, 224],
    contourDark: [30, 44, 36],
    shadedStops: [
      [239, 234, 224],
      [186, 192, 168],
      [112, 130, 106],
    ],
    colors: {
      white:     [239, 234, 224],
      black:     [30, 44, 36],
      blue:      [58, 124, 130],
      green:     [72, 122, 82],
      red:       [184, 76, 56],
      yellow:    [212, 140, 59],
      lightBlue: [136, 168, 120],
      purple:    [122, 70, 100],
      orange:    [206, 112, 54],
      teal:      [66, 138, 122],
      pink:      [188, 112, 114],
      lime:      [154, 174, 84],
      indigo:    [78, 92, 124],
      amber:     [218, 164, 76],
      coral:     [198, 98, 76],
      slate:     [118, 128, 118],
    },
  },

  okabe: {
    id: 'okabe',
    name: 'Colorblind-Safe (Okabe–Ito)',
    preview: ['#f4f4f0', '#0072b2', '#009e73', '#d55e00', '#f0e442'],
    singular: [16, 16, 18],
    contourLight: [244, 244, 240],
    contourDark: [22, 22, 24],
    shadedStops: [
      [244, 244, 240],
      [178, 194, 212],
      [86, 126, 168],
    ],
    colors: {
      white:     [244, 244, 240],
      black:     [22, 22, 24],
      blue:      [0, 114, 178],
      green:     [0, 158, 115],
      red:       [213, 94, 0],
      yellow:    [240, 228, 66],
      lightBlue: [86, 180, 233],
      purple:    [204, 121, 167],
      orange:    [230, 159, 0],
      teal:      [0, 136, 136],
      pink:      [224, 148, 190],
      lime:      [126, 186, 62],
      indigo:    [64, 82, 162],
      amber:     [216, 174, 46],
      coral:     [224, 118, 72],
      slate:     [118, 128, 142],
    },
  },

  sepia: {
    id: 'sepia',
    name: 'Monochrome Sepia',
    preview: ['#f0e8d8', '#574b3f', '#8f7e6a', '#383028', '#c4b49c'],
    singular: [14, 11, 9],
    contourLight: [240, 232, 216],
    contourDark: [32, 26, 20],
    shadedStops: [
      [240, 232, 216],
      [182, 168, 144],
      [104, 92, 76],
    ],
    colors: {
      white:     [240, 232, 216],
      black:     [28, 22, 18],
      blue:      [87, 75, 63],
      green:     [143, 126, 106],
      red:       [56, 48, 40],
      yellow:    [196, 180, 156],
      lightBlue: [115, 100, 84],
      purple:    [171, 154, 131],
      orange:    [128, 112, 92],
      teal:      [72, 62, 52],
      pink:      [158, 142, 120],
      lime:      [184, 168, 144],
      indigo:    [44, 38, 32],
      amber:     [212, 198, 174],
      coral:     [102, 88, 74],
      slate:     [134, 120, 104],
    },
  },
};

export const COLOR_SCHEME_LIST = Object.values(COLOR_SCHEMES);

export const VGA_COLORS = COLOR_SCHEMES.vga.colors;
export const MODERN_COLORS = COLOR_SCHEMES.modern.colors;

export const DEFAULT_FACTOR_COLORS = [
  'white',
  'blue',
  'green',
  'red',
  'yellow',
  'lightBlue',
  'purple',
  'orange',
  'teal',
  'pink',
  'lime',
  'indigo',
  'amber',
  'coral',
  'slate',
];

export function getColorScheme(schemeId) {
  return COLOR_SCHEMES[schemeId] || COLOR_SCHEMES.vga;
}

/**
 * Pack [r, g, b] into little-endian ABGR Uint32 for ImageData.
 */
export function packRGBA(r, g, b, a = 255) {
  return ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

/**
 * Convert color name or hex string (#rrggbb) to [r, g, b] under a given scheme.
 * Accepts either a schemeId string ('vga', 'ocean', ...) or legacy boolean (useModern).
 */
export function resolveRGB(colorSpec, schemeOrModern = 'vga') {
  const schemeId =
    typeof schemeOrModern === 'boolean'
      ? schemeOrModern
        ? 'modern'
        : 'vga'
      : schemeOrModern || 'vga';
  const table = getColorScheme(schemeId).colors;
  if (table[colorSpec]) return table[colorSpec];
  if (typeof colorSpec === 'string' && colorSpec.startsWith('#') && colorSpec.length === 7) {
    return [
      parseInt(colorSpec.slice(1, 3), 16),
      parseInt(colorSpec.slice(3, 5), 16),
      parseInt(colorSpec.slice(5, 7), 16),
    ];
  }
  return table.white;
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export const PACKED_UNMATCHED = packRGBA(28, 28, 32);

/**
 * Pre-build fast packed palette helper object for hot pixel loops.
 */
export function preparePaletteContext(factors, schemeId = 'vga') {
  const scheme = getColorScheme(schemeId);
  const factorRGBs = factors.map((f) => resolveRGB(f.color, schemeId));
  const factorPacked = factorRGBs.map((rgb) => packRGBA(rgb[0], rgb[1], rgb[2]));
  return {
    schemeId: scheme.id,
    factorRGBs,
    factorPacked,
    singularPacked: packRGBA(...scheme.singular),
    contourLightPacked: packRGBA(...scheme.contourLight),
    contourDarkPacked: packRGBA(...scheme.contourDark),
    shadedStopsPacked: scheme.shadedStops.map((s) => packRGBA(s[0], s[1], s[2])),
  };
}

/**
 * Map a single pixel's (basinIdx, iterations) to a packed Uint32 ABGR color.
 *
 * Accepts either a pre-built paletteContext (from preparePaletteContext) or
 * a legacy factorRGBs array for backward compatibility.
 */
export function mapPixelColor(
  basinIdx,
  iterations,
  maxIter,
  paletteCtxOrRGBs,
  renderMode,
  shadedBasinIdx = 0
) {
  const isCtx = paletteCtxOrRGBs && !Array.isArray(paletteCtxOrRGBs);
  const factorRGBs = isCtx ? paletteCtxOrRGBs.factorRGBs : paletteCtxOrRGBs;
  const singularPacked = isCtx ? paletteCtxOrRGBs.singularPacked : packRGBA(14, 14, 16);

  if (basinIdx < 0) {
    return singularPacked;
  }

  if (renderMode === 'report-flat') {
    if (isCtx) {
      return paletteCtxOrRGBs.factorPacked[basinIdx] ?? PACKED_UNMATCHED;
    }
    const rgb = factorRGBs[basinIdx];
    return rgb ? packRGBA(rgb[0], rgb[1], rgb[2]) : PACKED_UNMATCHED;
  }

  if (renderMode === 'report-shaded-basin') {
    if (basinIdx !== shadedBasinIdx) {
      if (isCtx) return paletteCtxOrRGBs.factorPacked[basinIdx] ?? singularPacked;
      const rgb = factorRGBs[basinIdx];
      return rgb ? packRGBA(rgb[0], rgb[1], rgb[2]) : singularPacked;
    }
    const band = iterations % 3;
    if (isCtx) return paletteCtxOrRGBs.shadedStopsPacked[band];
    if (band === 0) return packRGBA(238, 238, 238);
    if (band === 1) return packRGBA(170, 170, 174);
    return packRGBA(92, 92, 98);
  }

  if (renderMode === 'report-iter-bw') {
    const light = isCtx ? paletteCtxOrRGBs.contourLightPacked : packRGBA(238, 238, 238);
    const dark = isCtx ? paletteCtxOrRGBs.contourDarkPacked : packRGBA(18, 18, 20);
    return (iterations & 1) === 0 ? light : dark;
  }

  if (renderMode === 'modern-shaded') {
    const rgb = factorRGBs[basinIdx] || [200, 200, 200];
    const t = Math.log1p(iterations) / Math.log1p(Math.min(maxIter, 80));
    const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    // For dark-background schemes (like Synthwave Neon / Obsidian), lift boundary brightness slightly
    const ripple = 0.94 + 0.06 * Math.cos(iterations * 0.85);
    let r, g, b;
    if (lum < 48) {
      const lift = Math.min(58, Math.round(t * 46));
      r = Math.min(255, Math.round((rgb[0] + lift) * ripple));
      g = Math.min(255, Math.round((rgb[1] + lift) * ripple));
      b = Math.min(255, Math.round((rgb[2] + lift * 1.15) * ripple));
    } else {
      const shade = Math.max(0.32, 1.08 - 0.62 * Math.min(t, 1.2));
      const k = shade * ripple;
      r = Math.min(255, Math.max(0, Math.round(rgb[0] * k)));
      g = Math.min(255, Math.max(0, Math.round(rgb[1] * k)));
      b = Math.min(255, Math.max(0, Math.round(rgb[2] * k)));
    }
    return packRGBA(r, g, b);
  }

  if (renderMode === 'iter-heatmap') {
    const phase = Math.log1p(iterations) * 1.45;
    const r = Math.round(127.5 + 120 * Math.cos(phase + 0.0));
    const g = Math.round(127.5 + 120 * Math.cos(phase + 2.094));
    const b = Math.round(127.5 + 120 * Math.cos(phase + 4.188));
    return packRGBA(r, g, b);
  }

  const rgb = factorRGBs[basinIdx];
  return rgb ? packRGBA(rgb[0], rgb[1], rgb[2]) : PACKED_UNMATCHED;
}
