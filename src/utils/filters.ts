import { FilterDefinition } from '../types';

export const FILTERS: FilterDefinition[] = [
  // --- 0. SOFT & CUTE (Coquette / Life4Cut / Glow) ---
  {
    id: 'original',
    name: 'Original',
    category: 'soft',
    description: 'Raw, unedited capture with natural lighting',
    cssFilter: () => 'none',
  },
  {
    id: 'soft-milk',
    name: 'Soft daylight',
    category: 'soft',
    description: 'Gentle brightness that keeps skin looking natural',
    overlay: 'soft-milk',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.13 * f}) contrast(${1 - 0.08 * f}) saturate(${1 - 0.08 * f}) sepia(${0.08 * f})`;
    },
  },
  {
    id: 'coquette-blush',
    name: 'Coquette Blush',
    category: 'soft',
    description: 'Rosy pastel warmth, dreamy bloom, and soft-focus romance',
    overlay: 'coquette-blush',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.11 * f}) contrast(${1 - 0.06 * f}) saturate(${1 + 0.14 * f}) hue-rotate(${-6 * f}deg)`;
    },
  },
  {
    id: 'angel-glow',
    name: 'Angel Glow',
    category: 'soft',
    description: 'Ethereal halation & soft radiant highlights like a dream diary',
    overlay: 'angel-halation',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.14 * f}) contrast(${1 - 0.1 * f}) saturate(${1 + 0.08 * f})`;
    },
  },
  {
    id: 'peach-soda',
    name: 'Peach Soda',
    category: 'soft',
    description: 'Warm peachy-pink afternoon glow with sweet summery highlights',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.18 * f}) saturate(${1 + 0.25 * f}) brightness(${1 + 0.08 * f}) hue-rotate(${-10 * f}deg)`;
    },
  },
  {
    id: 'sugar-dust',
    name: 'Sugar Dust',
    category: 'soft',
    description: 'Cotton-candy pastels sprinkled with delicate film sparkles',
    overlay: 'sparkle-dust',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.1 * f}) contrast(${1 - 0.08 * f}) saturate(${1 + 0.1 * f})`;
    },
  },

  // --- A. OG / RETRO FILTERS ---
  {
    id: 'og-instagram',
    name: 'OG Instagram',
    category: 'retro',
    description: 'Warm, saturated, nostalgic early-2010s photo feed aesthetic',
    overlay: 'vignette',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.3 * f}) saturate(${1 + 0.35 * f}) contrast(${1 + 0.15 * f}) brightness(${1 - 0.04 * f}) hue-rotate(${-10 * f}deg)`;
    },
  },
  {
    id: 'vintage-2012',
    name: '2012 Vintage',
    category: 'retro',
    description: 'Cross-processed look with golden magenta tints',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.38 * f}) contrast(${1 + 0.28 * f}) brightness(${1 + 0.06 * f}) saturate(${1 + 0.25 * f}) hue-rotate(${12 * f}deg)`;
    },
  },
  {
    id: 'disposable-camera',
    name: 'Disposable Camera',
    category: 'retro',
    description: 'Flash-heavy warm film tones with analog grain and vignette',
    overlay: 'grain-vignette',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.28 * f}) contrast(${1 + 0.22 * f}) brightness(${1 + 0.06 * f}) saturate(${1 + 0.3 * f}) hue-rotate(${-6 * f}deg)`;
    },
  },
  {
    id: 'kodak-gold',
    name: 'Kodak Gold',
    category: 'retro',
    description: 'Golden warmth, creamy skin tones, and rich analog highlights',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.32 * f}) saturate(${1 + 0.42 * f}) contrast(${1 + 0.12 * f}) brightness(${1 + 0.03 * f}) hue-rotate(${-8 * f}deg)`;
    },
  },
  {
    id: 'polaroid',
    name: 'Polaroid Instant',
    category: 'retro',
    description: 'Soft lifted blacks, creamy shadows, and instant-film contrast',
    overlay: 'vignette',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 - 0.08 * f}) brightness(${1 + 0.1 * f}) saturate(${1 - 0.18 * f}) sepia(${0.2 * f})`;
    },
  },
  {
    id: 'film-grain',
    name: 'Film Grain 35mm',
    category: 'retro',
    description: 'Textured 35mm grain with cinematic monochrome-tinged contrast',
    overlay: 'grain',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.22 * f}) brightness(${1 - 0.02 * f}) saturate(${1 - 0.12 * f})`;
    },
  },
  {
    id: 'vhs-camcorder',
    name: 'VHS Camcorder',
    category: 'retro',
    description: 'Nostalgic home video with scanline artifacts and shifted hues',
    overlay: 'vhs',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.25 * f}) saturate(${1 + 0.35 * f}) brightness(${1 + 0.04 * f}) hue-rotate(${18 * f}deg)`;
    },
  },
  {
    id: 'y2k-flash',
    name: 'Y2K Flash',
    category: 'retro',
    description: 'Party snapshot direct flash, punchy specular highlights',
    overlay: 'chrome-flash',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.5 * f}) brightness(${1 + 0.16 * f}) saturate(${1 + 0.35 * f})`;
    },
  },
  {
    id: 'sepia-memories',
    name: 'Sepia Memories',
    category: 'retro',
    description: 'Warm brown vintage tint from cherished photo albums',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.85 * f}) contrast(${1 + 0.15 * f}) brightness(${1 - 0.08 * f}) saturate(${1 + 0.2 * f})`;
    },
  },
  {
    id: 'classic-bw',
    name: 'Quiet mono',
    category: 'retro',
    description: 'Soft black and white with calm contrast',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `grayscale(${1 * f}) contrast(${1 + 0.35 * f}) brightness(${1 + 0.02 * f})`;
    },
  },
  {
    id: 'faded-film',
    name: 'Faded Film',
    category: 'retro',
    description: 'Milky washed highlights, muted nostalgic pastels',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 - 0.15 * f}) brightness(${1 + 0.14 * f}) saturate(${1 - 0.32 * f}) sepia(${0.18 * f})`;
    },
  },
  {
    id: 'retro-date-stamp',
    name: 'Retro Date Stamp',
    category: 'retro',
    description: 'Subtle film grading with bright digital date overlay',
    overlay: 'date-stamp',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.1 * f}) brightness(${1 + 0.05 * f}) sepia(${0.15 * f})`;
    },
  },

  // --- B. MODERN FILTERS ---
  {
    id: 'clean',
    name: 'Clean',
    category: 'modern',
    description: 'Balanced contrast, crisp whites, and true-to-life tones',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.08 * f}) saturate(${1 + 0.08 * f}) brightness(${1 + 0.02 * f})`;
    },
  },
  {
    id: 'warm-glow',
    name: 'Warm Glow',
    category: 'modern',
    description: 'Sun-drenched warmth with soft flattering highlights',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.22 * f}) saturate(${1 + 0.2 * f}) brightness(${1 + 0.06 * f}) contrast(${1 + 0.06 * f})`;
    },
  },
  {
    id: 'cool-tones',
    name: 'Cool Tones',
    category: 'modern',
    description: 'Nordic cyan/blue coolness and modern editorial clarity',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.12 * f}) hue-rotate(${14 * f}deg) saturate(${1 - 0.08 * f}) brightness(${1 + 0.02 * f})`;
    },
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    category: 'modern',
    description: 'Restrained teal-orange grading with deep cinematic shadows',
    overlay: 'vignette',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.32 * f}) saturate(${1 + 0.15 * f}) brightness(${1 - 0.05 * f}) sepia(${0.14 * f}) hue-rotate(${-14 * f}deg)`;
    },
  },
  {
    id: 'dreamy',
    name: 'Dreamy',
    category: 'modern',
    description: 'Soft ethereal pastels and tender radiant highlight glow',
    overlay: 'dreamy-bloom',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.14 * f}) contrast(${1 - 0.1 * f}) saturate(${1 + 0.28 * f}) hue-rotate(${6 * f}deg)`;
    },
  },
  {
    id: 'soft-glow',
    name: 'Soft Glow',
    category: 'modern',
    description: 'Gentle bloom on highlights and flattering skin smoothing',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.1 * f}) contrast(${1 - 0.06 * f}) saturate(${1 + 0.12 * f})`;
    },
  },
  {
    id: 'matte',
    name: 'Velvet Matte',
    category: 'modern',
    description: 'Lifted deep blacks with contemporary magazine matte finish',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 - 0.14 * f}) brightness(${1 + 0.12 * f}) saturate(${1 - 0.12 * f})`;
    },
  },
  {
    id: 'moody',
    name: 'Moody',
    category: 'modern',
    description: 'Deep expressive shadows with controlled indie lighting',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.38 * f}) brightness(${1 - 0.16 * f}) saturate(${1 - 0.15 * f})`;
    },
  },
  {
    id: 'pastel',
    name: 'Pastel Pop',
    category: 'modern',
    description: 'Cotton candy lightness with gentle desaturated tones',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `saturate(${1 - 0.22 * f}) brightness(${1 + 0.14 * f}) contrast(${1 - 0.1 * f})`;
    },
  },
  {
    id: 'crisp',
    name: 'Crisp & Punchy',
    category: 'modern',
    description: 'High micro-contrast, vibrant pop, and razor clarity',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.28 * f}) saturate(${1 + 0.22 * f}) brightness(${1 + 0.03 * f})`;
    },
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    category: 'modern',
    description: 'Magical 6 PM sunset light filtering through the lens',
    overlay: 'light-leak',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.38 * f}) saturate(${1 + 0.45 * f}) brightness(${1 + 0.08 * f}) contrast(${1 + 0.14 * f}) hue-rotate(${-15 * f}deg)`;
    },
  },
  {
    id: 'night-out',
    name: 'Night flash',
    category: 'modern',
    description: 'Direct flash for evening photos',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.42 * f}) saturate(${1 + 0.35 * f}) brightness(${1 - 0.02 * f})`;
    },
  },

  // --- C. PREMIUM LOOKS ---
  {
    id: 'porcelain',
    name: 'Porcelain',
    category: 'premium',
    description: 'Soft skin and clean, quiet whites',
    overlay: 'porcelain',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.12 * f}) contrast(${1 - 0.12 * f}) saturate(${1 - 0.06 * f})`;
    },
  },
  {
    id: 'rose-film',
    name: 'Rose film',
    category: 'premium',
    description: 'Warm rose film with a quiet grain',
    overlay: 'rose-film',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.16 * f}) saturate(${1 + 0.18 * f}) brightness(${1 + 0.07 * f}) contrast(${1 - 0.04 * f}) hue-rotate(${-8 * f}deg)`;
    },
  },
  {
    id: 'champagne',
    name: 'Golden hour',
    category: 'premium',
    description: 'Warm late-day light with creamy highlights',
    overlay: 'champagne',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `sepia(${0.22 * f}) saturate(${1 + 0.22 * f}) brightness(${1 + 0.1 * f}) contrast(${1 - 0.05 * f})`;
    },
  },
  {
    id: 'matcha-latte',
    name: 'Matcha Latte',
    category: 'premium',
    description: 'Muted sage warmth with calm, editorial color and gentle grain',
    overlay: 'film-400',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `saturate(${1 - 0.12 * f}) brightness(${1 + 0.06 * f}) contrast(${1 - 0.06 * f}) hue-rotate(${8 * f}deg) sepia(${0.08 * f})`;
    },
  },
  {
    id: 'film-400',
    name: 'Warm film',
    category: 'premium',
    description: 'Classic color film with honest skin and fine grain',
    overlay: 'film-400',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.14 * f}) saturate(${1 + 0.12 * f}) brightness(${1 + 0.02 * f}) sepia(${0.1 * f})`;
    },
  },
  {
    id: 'soft-focus',
    name: 'Soft focus',
    category: 'premium',
    description: 'Portrait-lens bloom with dreamy edges and protected faces',
    overlay: 'soft-focus',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.08 * f}) contrast(${1 - 0.08 * f}) saturate(${1 + 0.06 * f})`;
    },
  },
  {
    id: 'cherry-cola',
    name: 'Cherry Cola',
    category: 'premium',
    description: 'Deep cherry shadows, glossy highlights, and a night-drive mood',
    overlay: 'vignette',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `contrast(${1 + 0.18 * f}) saturate(${1 + 0.2 * f}) brightness(${1 - 0.04 * f}) hue-rotate(${-12 * f}deg) sepia(${0.12 * f})`;
    },
  },
  {
    id: 'moonlit',
    name: 'Moonlit',
    category: 'premium',
    description: 'Cool silver moonlight with quiet blues and cinematic calm',
    overlay: 'soft-focus',
    cssFilter: (intensity) => {
      const f = intensity / 100;
      return `brightness(${1 + 0.04 * f}) contrast(${1 + 0.08 * f}) saturate(${1 - 0.18 * f}) hue-rotate(${16 * f}deg)`;
    },
  },
];

// Helper to get filter by ID
export function getFilter(id: string): FilterDefinition {
  return FILTERS.find((f) => f.id === id) || FILTERS[0];
}

export const CURATED_LOOK_IDS = [
  'original',
  'soft-milk',
  'porcelain',
  'film-400',
  'rose-film',
  'champagne',
  'night-out',
  'classic-bw',
  'moonlit',
  'soft-focus',
] as const;

export const CURATED_LOOKS = CURATED_LOOK_IDS.map((id) => getFilter(id));

// Function to draw overlays on a canvas context (grain, vignette, scanlines, light leak)
export function applyCanvasOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  overlayType: string | undefined,
  intensity: number = 80
) {
  if (!overlayType) return;
  const factor = intensity / 100;

  if (overlayType === 'grain' || overlayType === 'grain-vignette' || overlayType === 'film-400' || overlayType === 'rose-film') {
    // Luma-aware film grain: stronger in mids, quieter in highlights
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const amount = (overlayType === 'film-400' || overlayType === 'rose-film' ? 18 : 24) * factor;
    for (let i = 0; i < data.length; i += 4) {
      const luma = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
      const midWeight = 1 - Math.abs(luma - 0.5) * 1.4;
      const noise = (Math.random() - 0.5) * amount * Math.max(0.25, midWeight);
      data[i] = Math.min(255, Math.max(0, data[i] + noise));
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
    }
    ctx.putImageData(imageData, 0, 0);
  }

  if (overlayType === 'vignette' || overlayType === 'grain-vignette') {
    // Smooth radial lens falloff
    const gradient = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.35,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, `rgba(18, 12, 10, ${0.48 * factor})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'dreamy-bloom') {
    // Ethereal pastel radiant glow
    const bloom = ctx.createRadialGradient(
      width * 0.5,
      height * 0.35,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.65
    );
    bloom.addColorStop(0, `rgba(255, 230, 240, ${0.28 * factor})`);
    bloom.addColorStop(0.5, `rgba(235, 215, 255, ${0.16 * factor})`);
    bloom.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'chrome-flash') {
    // Direct point flash specular center wash
    const flash = ctx.createRadialGradient(
      width * 0.5,
      height * 0.3,
      10,
      width * 0.5,
      height * 0.45,
      Math.max(width, height) * 0.55
    );
    flash.addColorStop(0, `rgba(255, 255, 255, ${0.24 * factor})`);
    flash.addColorStop(0.7, `rgba(240, 245, 255, ${0.08 * factor})`);
    flash.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, width, height);

    // Subtle edge dark dropoff
    const edge = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.45,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.75
    );
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, `rgba(10, 15, 25, ${0.35 * factor})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'vhs') {
    // Subtle horizontal scan lines
    ctx.fillStyle = `rgba(0, 0, 0, ${0.12 * factor})`;
    for (let y = 0; y < height; y += 4) {
      ctx.fillRect(0, y, width, 1.5);
    }
    // Subtle chromatic glitch edge
    ctx.fillStyle = `rgba(255, 0, 60, ${0.06 * factor})`;
    ctx.fillRect(0, 0, 4, height);
    ctx.fillStyle = `rgba(0, 220, 255, ${0.06 * factor})`;
    ctx.fillRect(width - 4, 0, 4, height);
  } else if (overlayType === 'light-leak') {
    // Golden warm light leak on the side
    const leak = ctx.createRadialGradient(
      width * 0.95,
      height * 0.1,
      10,
      width * 0.8,
      height * 0.25,
      width * 0.55
    );
    leak.addColorStop(0, `rgba(255, 175, 55, ${0.5 * factor})`);
    leak.addColorStop(0.5, `rgba(255, 80, 80, ${0.25 * factor})`);
    leak.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = leak;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'coquette-blush') {
    // Rosy pastel wash + soft vignette
    const rose = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.2,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    rose.addColorStop(0, `rgba(255, 232, 240, ${0.18 * factor})`);
    rose.addColorStop(0.65, `rgba(251, 207, 232, ${0.14 * factor})`);
    rose.addColorStop(1, `rgba(244, 114, 182, ${0.16 * factor})`);
    ctx.fillStyle = rose;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'angel-halation') {
    // Soft radiant white-lilac halation
    const halo = ctx.createRadialGradient(
      width * 0.5,
      height * 0.3,
      12,
      width * 0.5,
      height * 0.45,
      Math.max(width, height) * 0.65
    );
    halo.addColorStop(0, `rgba(255, 255, 255, ${0.32 * factor})`);
    halo.addColorStop(0.5, `rgba(243, 232, 255, ${0.15 * factor})`);
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'soft-milk') {
    // Creamy Life4Cut milky highlight lift
    ctx.fillStyle = `rgba(255, 250, 245, ${0.12 * factor})`;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'sparkle-dust') {
    // Delicate deterministic sparkle specks
    const bloom = ctx.createRadialGradient(
      width * 0.5,
      height * 0.4,
      10,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.65
    );
    bloom.addColorStop(0, `rgba(255, 240, 250, ${0.18 * factor})`);
    bloom.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);

    const spots = [
      [0.14, 0.18, 1],
      [0.86, 0.15, 0.8],
      [0.22, 0.78, 0.7],
      [0.82, 0.82, 1.1],
      [0.72, 0.34, 0.6],
      [0.18, 0.48, 0.75],
    ];
    ctx.fillStyle = `rgba(255, 255, 255, ${0.75 * factor})`;
    spots.forEach(([sx, sy, sc]) => {
      const cx = width * sx;
      const cy = height * sy;
      const r = Math.max(5, Math.min(width, height) * 0.022 * sc);
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx, cy, cx + r, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy + r);
      ctx.quadraticCurveTo(cx, cy, cx - r, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy - r);
      ctx.fill();
    });
  } else if (overlayType === 'porcelain') {
    ctx.fillStyle = `rgba(255, 252, 248, ${0.1 * factor})`;
    ctx.fillRect(0, 0, width, height);
    const lift = ctx.createRadialGradient(
      width * 0.5,
      height * 0.38,
      8,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.7
    );
    lift.addColorStop(0, `rgba(255, 255, 255, ${0.16 * factor})`);
    lift.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = lift;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'rose-film') {
    const rose = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      Math.min(width, height) * 0.18,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.74
    );
    rose.addColorStop(0, `rgba(255, 236, 230, ${0.12 * factor})`);
    rose.addColorStop(1, `rgba(120, 48, 62, ${0.22 * factor})`);
    ctx.fillStyle = rose;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'champagne') {
    const glow = ctx.createRadialGradient(
      width * 0.72,
      height * 0.18,
      8,
      width * 0.55,
      height * 0.35,
      Math.max(width, height) * 0.7
    );
    glow.addColorStop(0, `rgba(255, 220, 150, ${0.28 * factor})`);
    glow.addColorStop(0.45, `rgba(255, 186, 140, ${0.12 * factor})`);
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'film-400') {
    const fade = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.4,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.78
    );
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, `rgba(28, 18, 12, ${0.28 * factor})`);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'soft-focus') {
    const bloom = ctx.createRadialGradient(
      width * 0.5,
      height * 0.4,
      Math.min(width, height) * 0.12,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.68
    );
    bloom.addColorStop(0, `rgba(255, 248, 244, ${0.08 * factor})`);
    bloom.addColorStop(0.55, `rgba(255, 236, 240, ${0.1 * factor})`);
    bloom.addColorStop(1, `rgba(255, 255, 255, ${0.18 * factor})`);
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);
  } else if (overlayType === 'date-stamp') {
    // Retro orange 7-segment digital date stamp in corner
    const now = new Date();
    const dateStr = `'${String(now.getFullYear()).slice(-2)} ${String(now.getMonth() + 1).padStart(2, '0')} ${String(now.getDate()).padStart(2, '0')}`;
    ctx.save();
    ctx.font = `bold ${Math.max(18, Math.round(width * 0.045))}px "VT323", monospace`;
    ctx.fillStyle = '#FF9900';
    ctx.shadowColor = 'rgba(255, 80, 0, 0.75)';
    ctx.shadowBlur = 6;
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, width - 20, height - 20);
    ctx.restore();
  }
}
