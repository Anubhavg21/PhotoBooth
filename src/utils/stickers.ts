export type StickerCategory = 'coquette' | 'diary' | 'stamps' | 'emoji';

export interface StickerDefinition {
  id: string;
  label: string;
  category: StickerCategory;
  svgType?: string;
  emoji?: string;
}

export const CUSTOM_STICKERS: StickerDefinition[] = [
  // Coquette & Soft
  { id: 'satin-bow', label: 'Satin Bow', category: 'coquette', svgType: 'satin-bow' },
  { id: 'lace-heart', label: 'Lace Heart', category: 'coquette', svgType: 'lace-heart' },
  { id: 'pearl-sparkle', label: 'Sparkles', category: 'coquette', svgType: 'pearl-sparkle' },
  { id: 'cherry-doodle', label: 'Cherries', category: 'coquette', svgType: 'cherry-doodle' },
  { id: 'kiss-mark', label: 'Kiss Mark', category: 'coquette', svgType: 'kiss-mark' },
  { id: 'angel-halo', label: 'Angel Halo', category: 'coquette', svgType: 'angel-halo' },

  // Diary & Washi
  { id: 'washi-pink', label: 'Pink Washi', category: 'diary', svgType: 'washi-pink' },
  { id: 'washi-butter', label: 'Checkered Tape', category: 'diary', svgType: 'washi-butter' },
  { id: 'star-doodle', label: 'Doodle Stars', category: 'diary', svgType: 'star-doodle' },
  { id: 'heart-scribble', label: 'Scribble Heart', category: 'diary', svgType: 'heart-scribble' },
  { id: 'film-tag', label: '35mm Tag', category: 'diary', svgType: 'film-tag' },
  { id: 'clover-doodle', label: 'Lucky Clover', category: 'diary', svgType: 'clover-doodle' },

  // Cute Word Stamps
  { id: 'stamp-besties', label: 'besties ♡', category: 'stamps', svgType: 'stamp-besties' },
  { id: 'stamp-2am', label: '2am thoughts', category: 'stamps', svgType: 'stamp-2am' },
  { id: 'stamp-core', label: 'core memory', category: 'stamps', svgType: 'stamp-core' },
  { id: 'stamp-unserious', label: 'unserious ✌️', category: 'stamps', svgType: 'stamp-unserious' },
  { id: 'stamp-main', label: 'main character', category: 'stamps', svgType: 'stamp-main' },
  { id: 'stamp-keep', label: 'click & keep', category: 'stamps', svgType: 'stamp-keep' },
];

export const EMOJI_STICKERS: string[] = [
  '🎀', '🩰', '🦢', '🍓', '🍒', '🌸', '🌷', '✨',
  '🫧', '🧸', '💌', '🫶', '💖', '🦋', '💿', '⭐',
  '🍓', '🧁', '☕', '🪩', '✌️', '😜', '🌙', '🌈',
];

/**
 * Draw a crisp, hand-crafted vector sticker centered at (0, 0) on a Canvas 2D context.
 * `size` is the approximate bounding box width/height in pixels.
 */
export function drawCustomStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  svgType: string,
  size: number = 90
): void {
  const s = size / 100; // normalized to 100x100 coordinate space
  ctx.save();
  ctx.scale(s, s);

  switch (svgType) {
    case 'satin-bow': {
      // Soft pink coquette ribbon bow
      ctx.shadowColor = 'rgba(0,0,0,0.14)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;

      // Ribbon tails
      ctx.strokeStyle = '#9D174D';
      ctx.lineWidth = 3;
      ctx.fillStyle = '#F9A8D4';
      ctx.beginPath();
      ctx.moveTo(-6, 6);
      ctx.quadraticCurveTo(-22, 34, -30, 44);
      ctx.lineTo(-16, 40);
      ctx.quadraticCurveTo(-10, 26, -2, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(6, 6);
      ctx.quadraticCurveTo(22, 34, 30, 44);
      ctx.lineTo(16, 40);
      ctx.quadraticCurveTo(10, 26, 2, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Left loop
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.bezierCurveTo(-48, -36, -50, 22, -4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right loop
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.bezierCurveTo(48, -36, 50, 22, 4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner loop highlights
      ctx.fillStyle = '#FDF2F8';
      ctx.beginPath();
      ctx.ellipse(-22, -4, 9, 4, -0.3, 0, Math.PI * 2);
      ctx.ellipse(22, -4, 9, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Center knot
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.roundRect(-9, -7, 18, 16, 6);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'lace-heart': {
      // Scalloped cream & pink coquette heart
      ctx.shadowColor = 'rgba(0,0,0,0.12)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#FFF1F2';
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 3;

      // Outer scalloped dots
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3) * 2.4;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 2.4;
        ctx.beginPath();
        ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.stroke();
      }

      // Main heart
      ctx.beginPath();
      ctx.moveTo(0, 28);
      ctx.bezierCurveTo(-40, 2, -42, -32, -16, -32);
      ctx.bezierCurveTo(-4, -32, 0, -20, 0, -16);
      ctx.bezierCurveTo(0, -20, 4, -32, 16, -32);
      ctx.bezierCurveTo(42, -32, 40, 2, 0, 28);
      ctx.closePath();
      ctx.fillStyle = '#FBCFE8';
      ctx.fill();
      ctx.stroke();

      // Tiny inner shine
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-14, -17, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'pearl-sparkle': {
      // Cluster of 4-point dreamy sparkles
      const drawStar4 = (cx: number, cy: number, r: number, color: string) => {
        ctx.fillStyle = color;
        ctx.strokeStyle = '#1F1D1D';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.quadraticCurveTo(cx, cy, cx + r, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy + r);
        ctx.quadraticCurveTo(cx, cy, cx - r, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy - r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawStar4(-10, -6, 26, '#FEF08A');
      drawStar4(24, -22, 14, '#FBCFE8');
      drawStar4(20, 22, 16, '#FFFFFF');
      break;
    }

    case 'cherry-doodle': {
      // Cute twin cherries
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, -34);
      ctx.quadraticCurveTo(-14, -10, -20, 14);
      ctx.moveTo(4, -34);
      ctx.quadraticCurveTo(18, -8, 20, 16);
      ctx.stroke();

      // Leaf
      ctx.fillStyle = '#86EFAC';
      ctx.strokeStyle = '#1F1D1D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(16, -28, 12, 6, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cherries
      const drawCherry = (cx: number, cy: number) => {
        ctx.fillStyle = '#FB7185';
        ctx.strokeStyle = '#1F1D1D';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(cx - 5, cy - 6, 4.5, 2.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCherry(-20, 20);
      drawCherry(20, 22);
      break;
    }

    case 'kiss-mark': {
      // Soft rose lipstick kiss
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.quadraticCurveTo(-16, -20, 0, -10);
      ctx.quadraticCurveTo(16, -20, 34, 0);
      ctx.quadraticCurveTo(16, -4, 0, -2);
      ctx.quadraticCurveTo(-16, -4, -34, 0);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-32, 3);
      ctx.quadraticCurveTo(0, 28, 32, 3);
      ctx.quadraticCurveTo(12, 8, 0, 5);
      ctx.quadraticCurveTo(-12, 8, -32, 3);
      ctx.fill();
      break;
    }

    case 'angel-halo': {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 7;
      ctx.shadowColor = 'rgba(250, 204, 21, 0.6)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 13, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -1, 34, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'washi-pink': {
      ctx.fillStyle = 'rgba(251, 207, 232, 0.88)';
      ctx.shadowColor = 'rgba(0,0,0,0.12)';
      ctx.shadowBlur = 4;
      ctx.fillRect(-45, -16, 90, 32);
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.lineWidth = 4;
      for (let x = -36; x <= 36; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, -16);
        ctx.lineTo(x + 8, 16);
        ctx.stroke();
      }
      break;
    }

    case 'washi-butter': {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.shadowColor = 'rgba(0,0,0,0.12)';
      ctx.shadowBlur = 4;
      ctx.fillRect(-45, -16, 90, 32);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
      for (let x = -45; x < 45; x += 15) {
        for (let y = -16; y < 16; y += 16) {
          if ((Math.floor((x + 45) / 15) + Math.floor((y + 16) / 16)) % 2 === 0) {
            ctx.fillRect(x, y, 15, 16);
          }
        }
      }
      break;
    }

    case 'star-doodle': {
      ctx.strokeStyle = '#1F1D1D';
      ctx.fillStyle = '#FEF08A';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 36 : 16;
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'heart-scribble': {
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 28);
      ctx.bezierCurveTo(-38, 4, -36, -28, -14, -26);
      ctx.bezierCurveTo(-2, -25, 0, -14, 0, -12);
      ctx.bezierCurveTo(2, -16, 6, -28, 18, -26);
      ctx.bezierCurveTo(40, -24, 34, 8, -2, 30);
      ctx.stroke();
      break;
    }

    case 'film-tag': {
      ctx.fillStyle = '#1F1D1D';
      ctx.beginPath();
      ctx.roundRect(-46, -18, 92, 36, 8);
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.strokeRect(-41, -13, 82, 26);
      ctx.fillStyle = '#FEF08A';
      ctx.font = 'bold 15px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('35MM // KEEP', 0, 1);
      break;
    }

    case 'clover-doodle': {
      ctx.fillStyle = '#86EFAC';
      ctx.strokeStyle = '#1F1D1D';
      ctx.lineWidth = 2.5;
      const leaves = [
        [0, -16],
        [16, 0],
        [0, 16],
        [-16, 0],
      ];
      leaves.forEach(([lx, ly]) => {
        ctx.beginPath();
        ctx.arc(lx, ly, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(4, 32, 14, 38);
      ctx.stroke();
      break;
    }

    default: {
      // Cute pill word stamps: stamp-besties, stamp-2am, stamp-core, stamp-unserious, stamp-main, stamp-keep
      const stampMap: Record<string, { text: string; bg: string; fg: string }> = {
        'stamp-besties': { text: 'besties ♡', bg: '#FBCFE8', fg: '#1F1D1D' },
        'stamp-2am': { text: '2am thoughts', bg: '#E9D5FF', fg: '#1F1D1D' },
        'stamp-core': { text: 'core memory ✨', bg: '#FEF08A', fg: '#1F1D1D' },
        'stamp-unserious': { text: 'unserious ✌️', bg: '#FED7AA', fg: '#1F1D1D' },
        'stamp-main': { text: 'main character', bg: '#1F1D1D', fg: '#FEF08A' },
        'stamp-keep': { text: 'click & keep', bg: '#FFFFFF', fg: '#1F1D1D' },
      };
      const cfg = stampMap[svgType] || { text: 'cute ✨', bg: '#FBCFE8', fg: '#1F1D1D' };
      ctx.font = '700 18px "Caveat", cursive';
      const w = Math.max(92, ctx.measureText(cfg.text).width + 26);
      ctx.shadowColor = 'rgba(0,0,0,0.16)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = cfg.bg;
      ctx.strokeStyle = '#1F1D1D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -18, w, 36, 18);
      ctx.fill();
      ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = cfg.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.text, 0, 1);
      break;
    }
  }

  ctx.restore();
}
