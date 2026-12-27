// Generate sleek, photography-inspired 35mm light-leak & prism sample frames (100% client-side)
export function createSamplePhoto(seed: number, title: string, subtitle: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 750;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const themes = [
    { base: '#09090B', glow1: 'rgba(34, 211, 238, 0.55)', glow2: 'rgba(168, 85, 247, 0.45)', accent: '#22D3EE', lens: '16MM FISHEYE · f/1.4' },
    { base: '#0F0A14', glow1: 'rgba(244, 114, 182, 0.55)', glow2: 'rgba(251, 146, 60, 0.42)', accent: '#F472B6', lens: '35MM HOLO · f/1.8' },
    { base: '#071118', glow1: 'rgba(56, 189, 248, 0.52)', glow2: 'rgba(52, 211, 153, 0.38)', accent: '#38BDF8', lens: 'PRISM OPTIC · f/2.0' },
    { base: '#120D0A', glow1: 'rgba(251, 191, 36, 0.5)', glow2: 'rgba(244, 63, 94, 0.4)', accent: '#FBBF24', lens: 'GOLDEN 8MM · f/1.4' },
    { base: '#0B0B12', glow1: 'rgba(192, 132, 252, 0.55)', glow2: 'rgba(34, 211, 238, 0.4)', accent: '#C084FC', lens: 'CYBER CRT · f/2.2' },
    { base: '#0A0A0C', glow1: 'rgba(228, 228, 231, 0.35)', glow2: 'rgba(113, 113, 122, 0.3)', accent: '#E4E4E7', lens: 'NOIR SILVER · f/1.8' },
  ];

  const t = themes[seed % themes.length];

  // Deep obsidian base
  ctx.fillStyle = t.base;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Atmospheric dual light-leak gradients
  const g1 = ctx.createRadialGradient(
    140 + (seed * 60) % 240,
    180 + (seed * 40) % 160,
    10,
    240,
    260,
    420
  );
  g1.addColorStop(0, t.glow1);
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const g2 = ctx.createRadialGradient(
    460 - (seed * 50) % 180,
    560 - (seed * 35) % 150,
    10,
    400,
    520,
    380
  );
  g2.addColorStop(0, t.glow2);
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Minimal optical prism ring / lens geometry
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(300, 340, 145, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = t.accent;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(300, 340, 178, -0.4 + seed * 0.5, 2.2 + seed * 0.5);
  ctx.stroke();

  // Inner subtle glass specular highlight
  const innerGrad = ctx.createLinearGradient(180, 220, 420, 460);
  innerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  innerGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
  innerGrad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.arc(300, 340, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle deterministic film grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let i = 0; i < 450; i++) {
    const px = ((i * 7919 + seed * 97) % 1000) / 1000 * canvas.width;
    const py = ((i * 6271 + seed * 53) % 1000) / 1000 * canvas.height;
    ctx.fillRect(px, py, 2, 2);
  }

  // Top optical metadata
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = '600 14px "Space Grotesk", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`0${(seed % 6) + 1} // SAMPLE ROLL`, 40, 52);
  ctx.textAlign = 'right';
  ctx.fillStyle = t.accent;
  ctx.fillText(t.lens, canvas.width - 40, 52);

  // Clean bottom editorial glass bar
  ctx.fillStyle = 'rgba(9, 9, 11, 0.65)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(36, 616, canvas.width - 72, 92, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FAFAFA';
  ctx.font = '700 24px "Space Grotesk", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 60, 656);

  ctx.fillStyle = 'rgba(212, 212, 216, 0.85)';
  ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 60, 686);

  return canvas.toDataURL('image/jpeg', 0.92);
}

export const SAMPLE_SHOTS = [
  { title: 'Spatial Orbit', subtitle: 'Real-time WebGL optics' },
  { title: 'Hologram Prism', subtitle: 'Iridescent refraction' },
  { title: 'Curved CRT', subtitle: 'Retro scanline depth' },
  { title: 'Golden 8mm', subtitle: 'Warm analog light leak' },
  { title: 'Cyber Chromatic', subtitle: 'RGB split & glow' },
  { title: 'Noir Silver', subtitle: 'High-contrast 35mm' },
];
