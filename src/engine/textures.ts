import * as THREE from 'three';
import { ChestBadgeType, FacePreset, FacialExpression, OutfitPattern } from '../types/studio';

export function createBuildingFacadeTexture(
  baseColor: string,
  windowLitColor: string,
  windowDarkColor: string,
  rows = 12,
  cols = 6
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  const rowH = canvas.height / rows;
  for (let r = 0; r < rows; r++) {
    ctx.fillRect(0, r * rowH, canvas.width, 3);
  }

  const colW = canvas.width / cols;
  const padX = colW * 0.2;
  const padY = rowH * 0.22;
  const winW = colW - padX * 2;
  const winH = rowH - padY * 2;

  let seed = baseColor.charCodeAt(1) * 97 + windowLitColor.charCodeAt(1) * 31;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = rand() > 0.38;
      ctx.fillStyle = lit ? windowLitColor : windowDarkColor;
      ctx.fillRect(c * colW + padX, r * rowH + padY, winW, winH);
      if (lit) {
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(c * colW + padX, r * rowH + padY, winW, winH * 0.28);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createRoadTexture(asphaltColor: string, laneColor: string, stripeColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = asphaltColor;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2200; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = laneColor;
  ctx.fillRect(24, 0, 8, 512);
  ctx.fillRect(480, 0, 8, 512);

  ctx.fillStyle = stripeColor;
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(250, y, 12, 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  return tex;
}

export function createTileTexture(base: string, line: string, accent?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = line;
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  if (accent) {
    ctx.fillStyle = accent;
    ctx.fillRect(4, 4, 56, 56);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createClothPatternTexture(
  baseColor: string,
  accentColor: string,
  pattern: OutfitPattern = 'solid'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'gingham') {
    const cell = 32;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += cell) {
      for (let x = 0; x < 256; x += cell) {
        const rx = (x / cell) % 2 === 0;
        const ry = (y / cell) % 2 === 0;
        if (rx && ry) {
          ctx.fillStyle = baseColor;
          ctx.fillRect(x, y, cell, cell);
        } else if (rx || ry) {
          ctx.fillStyle = 'rgba(220, 38, 38, 0.42)';
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  } else if (pattern === 'striped') {
    ctx.fillStyle = '#ffffff';
    for (let y = 0; y < 256; y += 28) {
      ctx.fillRect(0, y, 256, 12);
    }
  } else if (pattern === 'chapan') {
    // Traditional Uzbek Chapan vertical stripes (blue, teal, gold)
    const palette = [baseColor, accentColor, '#1e3a8a', '#facc15', '#0f766e'];
    const stripeW = 24;
    for (let x = 0; x < 256; x += stripeW) {
      ctx.fillStyle = palette[(x / stripeW) % palette.length];
      ctx.fillRect(x, 0, stripeW, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + 4, 0, 4, 256);
    }
  } else if (pattern === 'suit') {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < 256; x += 16) {
      ctx.fillRect(x, 0, 2, 256);
    }
  } else if (pattern === 'school_crest') {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(178, 86, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.arc(178, 86, 13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Crisp woven fabric micro-grain
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, 256, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createChestBadgeTexture(badge: ChestBadgeType, customText?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  if (badge === 'timer_12') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 116, 14);
    ctx.fill();
    ctx.fillStyle = '#140f0b';
    ctx.beginPath();
    ctx.roundRect(18, 16, 220, 96, 10);
    ctx.fill();

    ctx.fillStyle = '#fb923c';
    ctx.font = '800 66px Outfit, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(customText || '12', 128, 56);

    ctx.fillStyle = '#f59e0b';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(36 + i * 24, 92, 16, 12);
    }
  } else if (badge === 'speed_10') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(128, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.font = '800 50px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(customText || '10', 128, 66);
  } else if (badge === 'dollar_tag') {
    ctx.fillStyle = '#064e3b';
    ctx.beginPath();
    ctx.roundRect(8, 12, 240, 104, 14);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 42px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(customText || '$12,000', 128, 64);
  } else {
    // vip_50k
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.roundRect(8, 12, 240, 104, 16);
    ctx.fill();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 46px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(customText || '50K VIP', 128, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPriceTagTexture(labelText: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(12, 14, 24, 0.9)';
  ctx.beginPath();
  ctx.roundRect(10, 14, 300, 100, 22);
  ctx.fill();

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = '800 46px Outfit, "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, 160, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createClockDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 10;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = i % 3 === 0 ? 7 : 3.5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
    ctx.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
    ctx.stroke();
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128, 54);
  ctx.moveTo(128, 128);
  ctx.lineTo(182, 152);
  ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(128, 128, 10, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTeaPatternTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#1d4ed8';
  ctx.fillStyle = '#2563eb';
  for (let x = 24; x < 256; x += 64) {
    for (let y = 24; y < 256; y += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + 24, y + 24, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFaceTexture(
  skinColor: string,
  expression: FacialExpression,
  accentColor: string,
  mouthOpen = false,
  facePreset: FacePreset = 'youth_bright'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle nose bridge shading
  ctx.fillStyle = 'rgba(130, 72, 48, 0.16)';
  ctx.beginPath();
  ctx.roundRect(120, 118, 16, 28, 7);
  ctx.fill();

  const cheekAlpha = facePreset === 'mom_glam' || facePreset === 'grandma_warm' ? 0.25 : 0.14;
  ctx.fillStyle = `rgba(235, 98, 92, ${cheekAlpha})`;
  ctx.beginPath();
  ctx.ellipse(64, 152, 22, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(192, 152, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (facePreset === 'cool_gamer') {
    ctx.fillStyle = 'rgba(140, 78, 46, 0.36)';
    for (const [fx, fy] of [[58, 146], [70, 150], [64, 157], [186, 150], [198, 146], [192, 157]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (facePreset === 'grandma_warm') {
    ctx.strokeStyle = 'rgba(120, 70, 48, 0.3)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(82, 122, 24, 0.2, 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(174, 122, 24, Math.PI - 0.85, Math.PI - 0.2);
    ctx.stroke();
  }

  const eyeY = 112;
  const leftX = 82;
  const rightX = 174;

  // Eyebrows
  ctx.strokeStyle = facePreset === 'grandma_warm' ? '#9ca3af' : facePreset === 'creepy_chef' ? '#581c0c' : '#1b1d26';
  ctx.lineWidth = facePreset === 'dad_mustache' || facePreset === 'strict_officer' ? 12 : facePreset === 'mom_glam' ? 7 : 9.5;
  ctx.lineCap = 'round';

  if (expression === 'determined' || expression === 'angry' || facePreset === 'creepy_chef') {
    const slope = expression === 'angry' || facePreset === 'creepy_chef' ? 18 : 10;
    ctx.beginPath();
    ctx.moveTo(54, eyeY - 38);
    ctx.lineTo(106, eyeY - 38 + slope);
    ctx.moveTo(202, eyeY - 38);
    ctx.lineTo(150, eyeY - 38 + slope);
    ctx.stroke();
  } else if (expression === 'shocked') {
    ctx.beginPath();
    ctx.moveTo(56, eyeY - 46);
    ctx.lineTo(104, eyeY - 54);
    ctx.moveTo(152, eyeY - 54);
    ctx.lineTo(200, eyeY - 46);
    ctx.stroke();
  } else if (expression === 'awakened') {
    ctx.strokeStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(54, eyeY - 38);
    ctx.lineTo(106, eyeY - 26);
    ctx.moveTo(202, eyeY - 38);
    ctx.lineTo(150, eyeY - 26);
    ctx.stroke();
  } else if (facePreset === 'mom_glam') {
    ctx.beginPath();
    ctx.moveTo(56, eyeY - 34);
    ctx.quadraticCurveTo(82, eyeY - 44, 106, eyeY - 34);
    ctx.moveTo(150, eyeY - 34);
    ctx.quadraticCurveTo(174, eyeY - 44, 200, eyeY - 34);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(56, eyeY - 34);
    ctx.lineTo(104, eyeY - 34);
    ctx.moveTo(152, eyeY - 34);
    ctx.lineTo(200, eyeY - 34);
    ctx.stroke();
  }

  // Expressive Eyes
  if (expression === 'awakened') {
    const glow = (x: number) => {
      const g = ctx.createRadialGradient(x, eyeY, 4, x, eyeY, 34);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, accentColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, eyeY, 34, 0, Math.PI * 2);
      ctx.fill();
    };
    glow(leftX);
    glow(rightX);
  } else if (facePreset === 'creepy_chef') {
    for (const ex of [leftX, rightX]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, eyeY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(ex, eyeY, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(ex, eyeY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 4, eyeY - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expression === 'smile' && facePreset === 'grandma_warm') {
    ctx.strokeStyle = '#111319';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(leftX, eyeY + 6, 18, Math.PI + 0.35, -0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightX, eyeY + 6, 18, Math.PI + 0.35, -0.35);
    ctx.stroke();
  } else {
    const eyeH = expression === 'shocked' ? 25 : 22;
    const irisColor =
      facePreset === 'mom_glam'
        ? '#0284c7'
        : facePreset === 'cool_gamer'
        ? '#2563eb'
        : facePreset === 'dad_mustache' || facePreset === 'strict_officer'
        ? '#451a03'
        : '#1e3a8a';

    for (const ex of [leftX, rightX]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 19, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = irisColor;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 1, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090a10';
      ctx.beginPath();
      ctx.arc(ex, eyeY + 1, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 4, eyeY - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 4, eyeY + 5, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (facePreset === 'mom_glam') {
      ctx.strokeStyle = '#111319';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(leftX - 18, eyeY - 6);
      ctx.lineTo(leftX - 28, eyeY - 14);
      ctx.moveTo(rightX + 18, eyeY - 6);
      ctx.lineTo(rightX + 28, eyeY - 14);
      ctx.stroke();
    }
  }

  // Mustache for Dad
  if (facePreset === 'dad_mustache') {
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.ellipse(114, 165, 22, 8, -0.1, 0, Math.PI * 2);
    ctx.ellipse(142, 165, 22, 8, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Mouth
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  const mouthY = facePreset === 'dad_mustache' ? 188 : 182;

  if (facePreset === 'creepy_chef') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(128, mouthY, 46, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Sharp Roblox toon teeth
    ctx.fillStyle = '#ffffff';
    for (let tx = 92; tx <= 156; tx += 14) {
      ctx.beginPath();
      ctx.moveTo(tx, mouthY - 18);
      ctx.lineTo(tx + 7, mouthY - 3);
      ctx.lineTo(tx + 14, mouthY - 18);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx, mouthY + 18);
      ctx.lineTo(tx + 7, mouthY + 3);
      ctx.lineTo(tx + 14, mouthY + 18);
      ctx.fill();
    }
  } else if (mouthOpen) {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(128, mouthY + 2, 18, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'shocked') {
    ctx.fillStyle = '#3f1d28';
    ctx.beginPath();
    ctx.ellipse(128, mouthY + 4, 15, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'angry') {
    ctx.beginPath();
    ctx.moveTo(96, mouthY + 10);
    ctx.quadraticCurveTo(128, mouthY - 10, 160, mouthY + 10);
    ctx.stroke();
  } else if (expression === 'smile' || expression === 'awakened' || facePreset === 'mom_glam' || facePreset === 'grandma_warm') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, mouthY - 6, 30, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (facePreset === 'strict_officer') {
    ctx.beginPath();
    ctx.moveTo(106, mouthY + 4);
    ctx.lineTo(150, mouthY + 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(100, mouthY);
    ctx.quadraticCurveTo(128, mouthY + 10, 156, mouthY);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDomeTexture(topColor: string, midColor: string, horizonColor: string, stars = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.55, midColor);
  grad.addColorStop(1, horizonColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  if (stars) {
    for (let i = 0; i < 160; i++) {
      const x = (i * 137) % 512;
      const y = (i * 79) % 280;
      const r = (i % 3) * 0.8 + 0.7;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + (i % 5) * 0.12})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 6; i++) {
      const cx = (i * 110 + 40) % 512;
      const cy = 90 + (i % 3) * 55;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 75, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  borderColor: string,
  textColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 54px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, 256, 78);

  if (subtitle) {
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = borderColor;
    ctx.fillText(subtitle, 256, 134);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const createBillboardTexture = createSignTexture;

export function createAwningTexture(stripeA: string, stripeB: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(x, 0, 32, 128);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 104, 256, 24);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createIntersectionTexture(asphaltColor: string, stripeColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = asphaltColor;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect((i * 89) % 512, (i * 151) % 512, 2, 2);
  }

  ctx.fillStyle = stripeColor;
  for (let i = 64; i <= 416; i += 44) {
    ctx.fillRect(i, 16, 24, 58);
    ctx.fillRect(i, 438, 24, 58);
    ctx.fillRect(16, i, 58, 24);
    ctx.fillRect(438, i, 58, 24);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(88, 86, 336, 8);
  ctx.fillRect(88, 418, 336, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftSmokeTexture(innerRgba: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.55, innerRgba.replace(/[\d.]+\)$/, '0.32)'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPortalTexture(colorA: string, colorB: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const cx = 128;
  const cy = 128;
  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 124);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.28, colorA);
  bg.addColorStop(0.72, colorB);
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(cx, cy);
  for (let arm = 0; arm < 5; arm++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 7;
    for (let r = 12; r < 110; r += 4) {
      const a = r * 0.055;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (r === 12) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createInteriorFloorTexture(tileA: string, tileB: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const size = 64;
  for (let y = 0; y < 256; y += size) {
    for (let x = 0; x < 256; x += size) {
      ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? tileA : tileB;
      ctx.fillRect(x, y, size, size);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function createWoodBoardwalkTexture(plankA: string, plankB: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const plankH = 32;
  for (let y = 0; y < 256; y += plankH) {
    ctx.fillStyle = (y / plankH) % 2 === 0 ? plankA : plankB;
    ctx.fillRect(0, y, 256, plankH - 3);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
    ctx.fillRect(0, y + plankH - 3, 256, 3);
    ctx.fillRect(((y * 3) % 192) + 32, y, 3, plankH);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 14);
  return tex;
}

export function createStoneTexture(base: string, mortar: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = mortar;
  ctx.lineWidth = 4;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = ((y / 32) % 2) * 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createFollowerBillboardTexture(
  handle: string,
  countText: string,
  badgeText: string,
  bgTop: string,
  bgBot: string,
  accent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(140, 22, 232, 38, 19);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 256, 42);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(handle, 256, 104);

  ctx.fillStyle = '#fde047';
  ctx.font = '800 66px Outfit, "Plus Jakarta Sans", sans-serif';
  ctx.fillText(countText, 256, 178);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 240);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassParkTexture(grassA: string, grassB: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = grassA;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = grassB;
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      if ((x / 32 + y / 32) % 2 === 0) ctx.fillRect(x, y, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}
