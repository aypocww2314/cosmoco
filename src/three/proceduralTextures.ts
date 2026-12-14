import * as THREE from 'three';
import { PlanetKind } from '../types/game';

export function createPlanetTexture(kind: PlanetKind): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'terran') {
    const ocean = ctx.createLinearGradient(0, 0, 0, 256);
    ocean.addColorStop(0, '#bae6fd');
    ocean.addColorStop(0.14, '#0369a1');
    ocean.addColorStop(0.5, '#0c4a6e');
    ocean.addColorStop(0.86, '#0369a1');
    ocean.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 512, 256);

    // Continents
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#15803d' : i % 3 === 1 ? '#22c55e' : '#ca8a04';
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * 512,
        40 + Math.random() * 176,
        18 + Math.random() * 44,
        10 + Math.random() * 24,
        Math.random() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Cloud swirls
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * 512,
        Math.random() * 256,
        24 + Math.random() * 68,
        4 + Math.random() * 8,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else if (kind === 'gas_giant') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#4c1d95');
    grad.addColorStop(0.2, '#be185d');
    grad.addColorStop(0.38, '#f472b6');
    grad.addColorStop(0.52, '#f59e0b');
    grad.addColorStop(0.7, '#9d174d');
    grad.addColorStop(0.88, '#581c87');
    grad.addColorStop(1, '#312e81');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Atmospheric storm bands
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.16)' : 'rgba(131, 24, 67, 0.25)';
      ctx.fillRect(0, Math.random() * 256, 512, 3 + Math.random() * 10);
    }

    // Great Storm Oval
    ctx.fillStyle = 'rgba(251, 146, 60, 0.65)';
    ctx.beginPath();
    ctx.ellipse(290, 145, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'ice_world') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#ecfeff');
    grad.addColorStop(0.3, '#67e8f9');
    grad.addColorStop(0.5, '#0891b2');
    grad.addColorStop(0.75, '#22d3ee');
    grad.addColorStop(1, '#cffafe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Crystalline rift lines
    ctx.strokeStyle = 'rgba(12, 74, 110, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      const sx = Math.random() * 512;
      const sy = Math.random() * 256;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (Math.random() - 0.5) * 140, sy + (Math.random() - 0.5) * 90);
      ctx.stroke();
    }
  } else if (kind === 'volcanic') {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, 512, 256);

    // Dark basalt texture
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#292524' : '#0c0a09';
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 256, 12 + Math.random() * 32, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing magma fissures
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 32; i++) {
      ctx.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 256;
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (Math.random() - 0.5) * 65;
        y += (Math.random() - 0.5) * 45;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else {
    // Elysium jewel world
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(0.35, '#4c1d95');
    grad.addColorStop(0.5, '#0284c7');
    grad.addColorStop(0.7, '#6d28d9');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Golden luminescent bands
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const y = 30 + i * 18;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + 14, 340, y - 14, 512, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createRingTexture(accentColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.15, accentColor);
  grad.addColorStop(0.38, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.08)'); // Cassini gap
  grad.addColorStop(0.55, accentColor);
  grad.addColorStop(0.82, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRadialGlowTexture(innerColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, innerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
