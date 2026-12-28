import * as THREE from '../vendor/three.module.min.js';

/**
 * High-Resolution 2K Procedural Texture & Studio HDRI Generator
 * Produces crisp PBR albedo, metalness/roughness, condensation bump maps,
 * and commercial beverage studio softbox reflection maps for the Classic Trinity:
 *   1. classic — Original Taste (Signature Crimson Lacquer)
 *   2. zero    — Zero Sugar (Satin Obsidian & Ruby Neon)
 *   3. diet    — Diet Silver (Anisotropic Brushed Glacial Aluminum)
 */

export const FLAVOR_CONFIGS = {
  classic: {
    key: 'classic',
    index: '01',
    name: 'ORIGINAL TASTE',
    subtitle: 'SIGNATURE CRIMSON LACQUER • SINCE 1886',
    tagline: 'CRISP CARAMEL EUPHORIA AT 2.8°C',
    temp: '2.8°C',
    pressure: '3.8 BAR',
    calories: '139 KCAL',
    carbonation: 'HIGH EFFERVESCENCE',
    accentHex: '#F41D2F',
    accentFg: '#FFFFFF',
    glowHex: 'rgba(244, 29, 47, 0.34)',
    bgTint: '#1a0407',
    rimLightA: 0xff2034,
    rimLightB: 0xffd2c9,
    bubbleColorA: 0xff3b4b,
    bubbleColorB: 0xffdfb8,
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 0.72
  },
  zero: {
    key: 'zero',
    index: '02',
    name: 'ZERO SUGAR',
    subtitle: 'STEALTH MATTE OBSIDIAN • ZERO CALORIES',
    tagline: 'PURE UNFILTERED BITE • ZERO COMPROMISE',
    temp: '2.4°C',
    pressure: '4.0 BAR',
    calories: '0 KCAL',
    carbonation: 'HYPER-CRISP NITRO CO₂',
    accentHex: '#FF1744',
    accentFg: '#FFFFFF',
    glowHex: 'rgba(255, 23, 68, 0.28)',
    bgTint: '#0d070c',
    rimLightA: 0xff0d3c,
    rimLightB: 0x8f5bff,
    bubbleColorA: 0xff1744,
    bubbleColorB: 0xffb2c1,
    metalness: 0.56,
    roughness: 0.36,
    clearcoat: 0.48
  },
  diet: {
    key: 'diet',
    index: '03',
    name: 'DIET SILVER',
    subtitle: 'BRUSHED AEROSPACE ALUMINUM • GLACIAL LIGHT',
    tagline: 'WEIGHTLESS FROSTED EFFERVESCENCE',
    temp: '2.1°C',
    pressure: '3.9 BAR',
    calories: '0 KCAL',
    carbonation: 'FINE SILVER MICRO-FIZZ',
    accentHex: '#8AE8FF',
    accentFg: '#051018',
    glowHex: 'rgba(138, 232, 255, 0.28)',
    bgTint: '#061119',
    rimLightA: 0x70e4ff,
    rimLightB: 0xff2a3c,
    bubbleColorA: 0x9ef0ff,
    bubbleColorB: 0xffffff,
    metalness: 0.92,
    roughness: 0.19,
    clearcoat: 0.62
  }
};

/**
 * Generates a commercial beverage photography studio softbox Equirectangular map
 * so cylindrical metal walls exhibit crisp vertical studio specular strips.
 */
export function createStudioEnvironmentTexture(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Deep studio dark backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#181c24');
  bg.addColorStop(0.5, '#07080b');
  bg.addColorStop(1, '#030305');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Helper to paint vertical studio softbox strips with feathered edges
  const drawSoftbox = (cx, width, topY, height, peakAlpha, colorRGB = '255,255,255') => {
    const grad = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
    grad.addColorStop(0, `rgba(${colorRGB}, 0)`);
    grad.addColorStop(0.18, `rgba(${colorRGB}, ${peakAlpha * 0.7})`);
    grad.addColorStop(0.5, `rgba(${colorRGB}, ${peakAlpha})`);
    grad.addColorStop(0.82, `rgba(${colorRGB}, ${peakAlpha * 0.7})`);
    grad.addColorStop(1, `rgba(${colorRGB}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(cx - width / 2, topY, width, height);
  };

  // Key vertical studio softboxes for crisp curved aluminum reflections
  drawSoftbox(210, 95, 35, 430, 0.98, '255, 252, 250');
  drawSoftbox(340, 34, 50, 400, 0.72, '220, 238, 255');
  drawSoftbox(512, 130, 45, 410, 0.35, '255, 245, 245');
  drawSoftbox(715, 42, 45, 410, 0.88, '240, 248, 255');
  drawSoftbox(835, 110, 30, 440, 0.96, '255, 255, 255');

  // Overhead studio diffuser ring
  const topGlow = ctx.createRadialGradient(512, 45, 10, 512, 45, 360);
  topGlow.addColorStop(0, 'rgba(255,255,255,0.82)');
  topGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, 1024, 180);

  const envTex = new THREE.CanvasTexture(canvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(envTex);
  envTex.dispose();
  pmrem.dispose();
  return rt.texture;
}

/**
 * Generates shared procedural condensation bump & roughness maps (2048 x 1024)
 * simulating fine chilled mist + vertical droplet slip trails.
 */
export function createCondensationMaps() {
  const w = 2048;
  const h = 1024;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  // Neutral mid-grey base
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, w, h);

  // Deterministic pseudo-random helper for crisp repeatable pattern
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Vertical chilled condensation drip trails (darker dried track + bright bead at tip)
  for (let i = 0; i < 95; i++) {
    const x = rand() * w;
    const yStart = 120 + rand() * 540;
    const len = 70 + rand() * 220;

    const trailGrad = bCtx.createLinearGradient(x, yStart, x, yStart + len);
    trailGrad.addColorStop(0, 'rgba(55,55,55,0)');
    trailGrad.addColorStop(0.7, 'rgba(40,40,40,0.42)');
    trailGrad.addColorStop(1, 'rgba(215,215,215,0.85)');
    bCtx.strokeStyle = trailGrad;
    bCtx.lineWidth = 2.5 + rand() * 4.5;
    bCtx.lineCap = 'round';
    bCtx.beginPath();
    bCtx.moveTo(x, yStart);
    bCtx.bezierCurveTo(
      x + (rand() - 0.5) * 10,
      yStart + len * 0.4,
      x + (rand() - 0.5) * 10,
      yStart + len * 0.75,
      x + (rand() - 0.5) * 4,
      yStart + len
    );
    bCtx.stroke();
  }

  // ~2,200 micro-condensation mist beads across the chilled metal wall
  for (let i = 0; i < 2200; i++) {
    const x = rand() * w;
    const y = 75 + rand() * (h - 150);
    const r = 1.4 + Math.pow(rand(), 2.6) * 8.5;

    const g = bCtx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.05, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.65, 'rgba(180,180,180,0.65)');
    g.addColorStop(1, 'rgba(80,80,80,0)');

    bCtx.fillStyle = g;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 8;

  return { bumpMap };
}

/**
 * Generates a razor-sharp 2048 x 1024 wrap-around label texture for a given flavor.
 * Front hero artwork is centered at x = 1024 (u = 0.5).
 */
export function createFlavorLabelTexture(flavorKey, maxAnisotropy = 8) {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // 1. Base Lacquer / Brushed Metal Finish
  if (flavorKey === 'classic') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#9e0814');
    grad.addColorStop(0.18, '#dc1526');
    grad.addColorStop(0.52, '#e61c2d');
    grad.addColorStop(0.84, '#c40e1d');
    grad.addColorStop(1, '#850510');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle deep crimson radial spotlight on front face
    const spot = ctx.createRadialGradient(1024, 470, 40, 1024, 470, 620);
    spot.addColorStop(0, 'rgba(255, 75, 85, 0.28)');
    spot.addColorStop(1, 'rgba(110, 0, 10, 0.18)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);
  } else if (flavorKey === 'zero') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#09090c');
    grad.addColorStop(0.22, '#15151b');
    grad.addColorStop(0.5, '#101015');
    grad.addColorStop(0.82, '#14090d');
    grad.addColorStop(1, '#070709');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle crimson horizon aura near upper-lower crown
    const redCrown = ctx.createLinearGradient(0, 0, 0, 260);
    redCrown.addColorStop(0, 'rgba(225, 20, 45, 0.52)');
    redCrown.addColorStop(1, 'rgba(225, 20, 45, 0)');
    ctx.fillStyle = redCrown;
    ctx.fillRect(0, 0, w, 260);
  } else {
    // Diet Silver: Brushed Aerospace Aluminum base
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#b5bcc7');
    grad.addColorStop(0.25, '#dfe5ee');
    grad.addColorStop(0.5, '#cfd6e0');
    grad.addColorStop(0.8, '#dce2eb');
    grad.addColorStop(1, '#9ea6b2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Anisotropic horizontal brushed metal micro-lines
    for (let y = 0; y < h; y += 2) {
      const alpha = (Math.sin(y * 1.7) * 0.5 + 0.5) * 0.07;
      ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(60,70,85,${alpha * 0.8})`;
      ctx.fillRect(0, y, w, 1);
    }
  }

  // 2. Signature 360-Degree Dynamic Wave Ribbon (seamless at x=0 and x=2048)
  ctx.save();
  const drawWaveBand = (yOffset, thickness, colorStyle) => {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const t = (x / w) * Math.PI * 2;
      const y =
        yOffset +
        Math.sin(t - 0.8) * 74 +
        Math.cos(t * 2 + 0.4) * 26;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let x = w; x >= 0; x -= 16) {
      const t = (x / w) * Math.PI * 2;
      const ribbonTaper = thickness * (0.48 + 0.52 * (0.5 + 0.5 * Math.cos(t - Math.PI)));
      const y =
        yOffset +
        ribbonTaper +
        Math.sin(t - 0.65) * 78 +
        Math.cos(t * 2 + 0.55) * 24;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = colorStyle;
    ctx.fill();
  };

  if (flavorKey === 'classic') {
    drawWaveBand(585, 58, 'rgba(255, 255, 255, 0.96)');
    drawWaveBand(625, 18, 'rgba(255, 215, 220, 0.32)');
  } else if (flavorKey === 'zero') {
    drawWaveBand(590, 54, 'rgba(232, 23, 44, 0.94)');
    drawWaveBand(632, 16, 'rgba(255, 255, 255, 0.16)');
  } else {
    drawWaveBand(590, 54, 'rgba(224, 21, 39, 0.92)');
    drawWaveBand(632, 20, 'rgba(255, 255, 255, 0.78)');
  }
  ctx.restore();

  // 3. Front Hero Brand Calligraphic Script & Editorial Typography (centered at x = 1024)
  const cx = 1024;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top fine micro-header
  ctx.font = '600 22px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.fillStyle =
    flavorKey === 'diet' ? 'rgba(28, 32, 40, 0.78)' : 'rgba(255, 255, 255, 0.78)';
  ctx.fillText('SERVE ICE COLD  •  2.8°C PRECISION CRAFT', cx, 195);

  // Thin horizontal accent rule above emblem
  ctx.strokeStyle =
    flavorKey === 'diet' ? 'rgba(220, 20, 38, 0.45)' : 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 210, 232);
  ctx.lineTo(cx + 210, 232);
  ctx.stroke();

  // Flowing Calligraphic Script Lockup ("Coca-Cola")
  const logoColor =
    flavorKey === 'classic'
      ? '#FFFFFF'
      : flavorKey === 'zero'
      ? '#F21D32'
      : '#D91426';

  ctx.save();
  ctx.translate(cx, 415);
  ctx.rotate(-0.055);

  // Soft drop depth for legibility over metallic sheen
  ctx.shadowColor =
    flavorKey === 'diet' ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.38)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;

  ctx.fillStyle = logoColor;
  ctx.font = 'italic 900 152px "Georgia", "Times New Roman", serif';
  ctx.fillText('Coca-Cola', 0, 0);

  // Signature Spencerian calligraphic sweeping C-flourish under "Coca" and over "Cola"
  ctx.shadowBlur = 0;
  ctx.strokeStyle = logoColor;
  ctx.lineCap = 'round';
  ctx.lineWidth = 9.5;
  ctx.beginPath();
  ctx.moveTo(-305, 46);
  ctx.bezierCurveTo(-225, 96, -80, 82, 18, 42);
  ctx.stroke();

  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(48, -70);
  ctx.bezierCurveTo(140, -108, 258, -94, 325, -56);
  ctx.stroke();
  ctx.restore();

  // Variant Pill / Sub-Lockup below wave
  if (flavorKey === 'classic') {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 38px "Segoe UI", "Arial Black", sans-serif';
    ctx.fillText('ORIGINAL TASTE', cx, 755);

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '500 22px "Inter", "Segoe UI", sans-serif';
    ctx.fillText('DELICIOUS & REFRESHING  •  330 ML', cx, 812);
  } else if (flavorKey === 'zero') {
    // Sleek crimson-bordered obsidian pill
    ctx.fillStyle = '#E6192E';
    roundRect(ctx, cx - 210, 718, 420, 70, 35);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 38px "Segoe UI", "Arial Black", sans-serif';
    ctx.fillText('ZERO SUGAR', cx, 754);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 21px "Inter", "Segoe UI", sans-serif';
    ctx.fillText('ZERO CALORIES  •  MAXIMUM TASTE  •  330 ML', cx, 828);
  } else {
    // Diet Silver bold editorial lockup
    ctx.fillStyle = '#141820';
    roundRect(ctx, cx - 195, 716, 390, 70, 35);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 38px "Segoe UI", "Arial Black", sans-serif';
    ctx.fillText('DIET SILVER', cx, 752);

    ctx.fillStyle = 'rgba(20, 24, 32, 0.78)';
    ctx.font = '700 21px "Inter", "Segoe UI", sans-serif';
    ctx.fillText('CRISP GLACIAL EDITION  •  ZERO SUGAR  •  330 ML', cx, 828);
  }
  ctx.restore();

  // 4. Back Side Minimalist Spec & Portfolio Telemetry Panel (x = 300 & x = 1748)
  const specColor =
    flavorKey === 'diet' ? 'rgba(20, 25, 34, 0.78)' : 'rgba(255, 255, 255, 0.8)';
  const specMuted =
    flavorKey === 'diet' ? 'rgba(20, 25, 34, 0.45)' : 'rgba(255, 255, 255, 0.42)';

  // Left-back nutrition & thermodynamics spec block
  ctx.save();
  ctx.strokeStyle = specMuted;
  ctx.lineWidth = 2.5;
  roundRect(ctx, 165, 220, 290, 560, 14);
  ctx.stroke();

  ctx.fillStyle = specColor;
  ctx.textAlign = 'left';
  ctx.font = '800 24px "Segoe UI", sans-serif';
  ctx.fillText('THERMAL SPEC', 192, 265);

  ctx.strokeStyle = specMuted;
  ctx.beginPath();
  ctx.moveTo(192, 286);
  ctx.lineTo(428, 286);
  ctx.stroke();

  const rows = [
    ['VOLUME', '330 ML'],
    ['SERVE TEMP', FLAVOR_CONFIGS[flavorKey].temp],
    ['CO₂ BAR', FLAVOR_CONFIGS[flavorKey].pressure],
    ['ENERGY', FLAVOR_CONFIGS[flavorKey].calories],
    ['FINISH', flavorKey.toUpperCase()],
    ['EDITION', '2026 CONCEPT']
  ];
  ctx.font = '600 20px "Segoe UI", sans-serif';
  rows.forEach(([k, v], idx) => {
    const ry = 334 + idx * 62;
    ctx.fillStyle = specMuted;
    ctx.fillText(k, 192, ry);
    ctx.fillStyle = specColor;
    ctx.textAlign = 'right';
    ctx.fillText(v, 428, ry);
    ctx.textAlign = 'left';
  });

  ctx.font = '700 17px "Segoe UI", sans-serif';
  ctx.fillStyle = specColor;
  ctx.fillText('CRAFTED IN WEBGL BY LEE', 192, 742);
  ctx.restore();

  // Right-back graphic designer barcode & vertical typography
  ctx.save();
  ctx.fillStyle = specColor;
  let bx = 1710;
  for (let i = 0; i < 32; i++) {
    const bw = (i % 3 === 0 ? 6 : i % 2 === 0 ? 3 : 2);
    ctx.fillRect(bx, 270, bw, 360);
    bx += bw + (i % 4 === 0 ? 5 : 3);
  }
  ctx.font = '700 18px "Consolas", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('8  82026  00330  7', 1795, 662);
  ctx.font = '600 16px "Segoe UI", sans-serif';
  ctx.fillStyle = specMuted;
  ctx.fillText('UNOFFICIAL PORTFOLIO CONCEPT', 1795, 705);
  ctx.fillText('RECYCLABLE SLEEK ALUMINUM', 1795, 732);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Generates a soft radial bokeh glow sprite texture for bubbles and frost mist.
 */
export function createBubbleSpriteTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx * 0.78, cx * 0.72, 2, cx, cx, cx);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 250, 242, 0.85)');
  grad.addColorStop(0.68, 'rgba(255, 235, 230, 0.42)');
  grad.addColorStop(0.88, 'rgba(255, 255, 255, 0.65)'); // bubble rim highlight!
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cx, cx, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
