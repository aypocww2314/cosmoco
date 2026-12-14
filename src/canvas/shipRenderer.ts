import { SHIP_MODELS, SHIP_SKINS } from '../data/ships';
import { ShipTier } from '../types/game';

export interface ShipRenderOptions {
  x: number;
  y: number;
  angle: number;
  tier: ShipTier;
  skinId?: string;
  time: number;
  thrust: number; // 0..1
  isBoosting: boolean;
  shieldRatio: number; // 0..1
  shieldFlash: number; // 0..1
  invulnTimer: number; // seconds remaining
  scale?: number;
}

export function drawSpacecraft(
  ctx: CanvasRenderingContext2D,
  opts: ShipRenderOptions
): void {
  const {
    x,
    y,
    angle,
    tier,
    skinId,
    time,
    thrust,
    isBoosting,
    shieldRatio,
    shieldFlash,
    invulnTimer,
    scale = 1,
  } = opts;

  if (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
  } else {
    ctx.save();
  }

  const baseSpec = SHIP_MODELS[tier];
  const skin = skinId ? SHIP_SKINS.find((s) => s.id === skinId) : undefined;
  const spec = skin && skin.id !== 'ether_cyan'
    ? {
        ...baseSpec,
        primaryColor: skin.hullTint,
        accentColor: skin.accentColor,
        thrusterColor: skin.thrusterColor,
      }
    : baseSpec;

  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const flamePower = isBoosting ? 1.65 : 0.45 + thrust * 0.75;
  const pulse = 0.9 + Math.sin(time * 24) * 0.12;

  // Helper for thruster flame
  const drawFlame = (fx: number, fy: number, len: number, width: number, color: string) => {
    const actualLen = len * flamePower * pulse;
    const grad = ctx.createLinearGradient(fx, fy, fx - actualLen, fy);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx, fy - width);
    ctx.quadraticCurveTo(fx - actualLen * 0.6, fy, fx - actualLen, fy);
    ctx.quadraticCurveTo(fx - actualLen * 0.6, fy, fx, fy + width);
    ctx.closePath();
    ctx.fill();
  };

  if (tier === 1) {
    // MK-I: Искра-1 (Classic compact delta scout)
    drawFlame(-16, 0, 26, 4.5, spec.thrusterColor);

    // Main wings
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-14, -15);
    ctx.lineTo(-11, -5);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-11, 5);
    ctx.lineTo(-14, 15);
    ctx.closePath();
    ctx.fill();

    // Fuselage
    const hullGrad = ctx.createLinearGradient(-15, -7, 22, 7);
    hullGrad.addColorStop(0, '#64748b');
    hullGrad.addColorStop(0.5, spec.primaryColor);
    hullGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(4, -7);
    ctx.lineTo(-15, -5);
    ctx.lineTo(-17, 0);
    ctx.lineTo(-15, 5);
    ctx.lineTo(4, 7);
    ctx.closePath();
    ctx.fill();

    // Accent stripes
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -9);
    ctx.lineTo(5, -4);
    ctx.moveTo(-6, 9);
    ctx.lineTo(5, 4);
    ctx.stroke();

    // Cockpit glass
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.ellipse(6, 0, 6.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(7.5, -0.8, 2.8, 1.0, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (tier === 2) {
    // MK-II: Астра-II (Swept-wing interceptor with twin plasma engines)
    drawFlame(-16, -7, 28, 3.8, spec.thrusterColor);
    drawFlame(-16, 7, 28, 3.8, spec.thrusterColor);

    // Swept wings
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(8, -3);
    ctx.lineTo(-10, -21);
    ctx.lineTo(-17, -19);
    ctx.lineTo(-12, -5);
    ctx.lineTo(-12, 5);
    ctx.lineTo(-17, 19);
    ctx.lineTo(-10, 21);
    ctx.lineTo(8, 3);
    ctx.closePath();
    ctx.fill();

    // Forward canards
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.lineTo(9, -10);
    ctx.lineTo(6, -3);
    ctx.moveTo(16, 2);
    ctx.lineTo(9, 10);
    ctx.lineTo(6, 3);
    ctx.fill();

    // Sleek central needle hull
    const hullGrad = ctx.createLinearGradient(-16, 0, 26, 0);
    hullGrad.addColorStop(0, '#94a3b8');
    hullGrad.addColorStop(0.6, spec.primaryColor);
    hullGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(8, -6);
    ctx.lineTo(-16, -9);
    ctx.lineTo(-13, 0);
    ctx.lineTo(-16, 9);
    ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();

    // Wingtip neon trims
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, -19);
    ctx.lineTo(4, -5);
    ctx.moveTo(-14, 19);
    ctx.lineTo(4, 5);
    ctx.stroke();

    // Cockpit
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(5, -3.2);
    ctx.lineTo(-2, 0);
    ctx.lineTo(5, 3.2);
    ctx.closePath();
    ctx.fill();
  } else if (tier === 3) {
    // MK-III: Зенит-III (Twin-prong cruiser with energy core ring)
    drawFlame(-18, -8, 30, 3.8, spec.thrusterColor);
    drawFlame(-20, 0, 34, 4.6, '#a7f3d0');
    drawFlame(-18, 8, 30, 3.8, spec.thrusterColor);

    // Outer stabilizer blades
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(-12, -23);
    ctx.lineTo(-20, -16);
    ctx.lineTo(-14, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, 8);
    ctx.lineTo(-12, 23);
    ctx.lineTo(-20, 16);
    ctx.lineTo(-14, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin-pronged forward hull
    const hullGrad = ctx.createLinearGradient(-18, 0, 28, 0);
    hullGrad.addColorStop(0, spec.primaryColor);
    hullGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(27, -4);
    ctx.lineTo(14, -2);
    ctx.lineTo(27, 4);
    ctx.lineTo(27, 6);
    ctx.lineTo(6, 9);
    ctx.lineTo(-17, 10);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-17, -10);
    ctx.lineTo(6, -9);
    ctx.lineTo(27, -6);
    ctx.closePath();
    ctx.fill();

    // Glowing core ring
    ctx.save();
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = spec.accentColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(-2, 0, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Bridge canopy
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.ellipse(9, 0, 5.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (tier === 4) {
    // MK-IV: Солярис-IV (Curved solar-sail ship with floating magnetic nacelles)
    const nacelleBob = Math.sin(time * 4) * 1.4;

    drawFlame(-18, 0, 38, 5, spec.thrusterColor);
    drawFlame(-14, -18 - nacelleBob, 24, 3, '#38bdf8');
    drawFlame(-14, 18 + nacelleBob, 24, 3, '#38bdf8');

    // Floating magnetic nacelles
    [-1, 1].forEach((dir) => {
      const ny = dir * (18 + nacelleBob);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(9, ny);
      ctx.lineTo(-4, ny - dir * 4);
      ctx.lineTo(-15, ny);
      ctx.lineTo(-4, ny + dir * 3);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = spec.accentColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });

    // Crescent photonic wings
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.quadraticCurveTo(2, -14, -18, -14);
    ctx.quadraticCurveTo(-9, 0, -18, 14);
    ctx.quadraticCurveTo(2, 14, 15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sleek central lance
    const lanceGrad = ctx.createLinearGradient(-14, 0, 30, 0);
    lanceGrad.addColorStop(0, spec.primaryColor);
    lanceGrad.addColorStop(0.5, '#ffffff');
    lanceGrad.addColorStop(1, spec.primaryColor);
    ctx.fillStyle = lanceGrad;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(6, -6.5);
    ctx.lineTo(-15, -5);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-15, 5);
    ctx.lineTo(6, 6.5);
    ctx.closePath();
    ctx.fill();

    // Solar canopy
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.ellipse(9, 0, 7, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // MK-V: Элизиум-V (Quantum flagship with orbiting crystal stabilizers)
    drawFlame(-18, 0, 44, 5.5, spec.accentColor);
    drawFlame(-15, -10, 32, 3.6, spec.thrusterColor);
    drawFlame(-15, 10, 32, 3.6, spec.thrusterColor);

    // Subtle quantum energy halo behind wings
    ctx.save();
    ctx.strokeStyle = spec.accentColor;
    ctx.globalAlpha *= 0.48;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-1, 0, 24, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.stroke();
    ctx.restore();

    // Sculpted futuristic delta wings
    const wingGrad = ctx.createLinearGradient(-20, -24, 20, 24);
    wingGrad.addColorStop(0, '#0f172a');
    wingGrad.addColorStop(0.5, '#1e293b');
    wingGrad.addColorStop(1, spec.accentColor);
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(0, -13);
    ctx.lineTo(-19, -24);
    ctx.lineTo(-12, -8);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-12, 8);
    ctx.lineTo(-19, 24);
    ctx.lineTo(0, 13);
    ctx.closePath();
    ctx.fill();

    // Luminous pearl-white inner spine
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(10, -6);
    ctx.lineTo(-16, -7);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-16, 7);
    ctx.lineTo(10, 6);
    ctx.closePath();
    ctx.fill();

    // Iridescent wing ridges
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-16, -21);
    ctx.moveTo(22, 0);
    ctx.lineTo(-16, 21);
    ctx.stroke();

    // Quantum prism core
    ctx.save();
    ctx.fillStyle = spec.accentColor;
    ctx.shadowColor = spec.accentColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(7, -3.5);
    ctx.lineTo(0, 0);
    ctx.lineTo(7, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3 orbiting quantum crystals around the flagship
    for (let i = 0; i < 3; i++) {
      const orbAngle = time * 2.4 + (i * Math.PI * 2) / 3;
      const ox = Math.cos(orbAngle) * 26;
      const oy = Math.sin(orbAngle) * 22;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(orbAngle + Math.PI / 4);
      ctx.fillStyle = i === 0 ? '#fde68a' : spec.accentColor;
      ctx.shadowColor = spec.accentColor;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(0, -2.5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(0, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Energy Shield Aura
  if (shieldRatio > 0 || shieldFlash > 0) {
    const alpha = Math.min(0.85, (shieldRatio > 0 ? 0.14 : 0) + shieldFlash * 0.65);
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
    ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.14})`;
    ctx.lineWidth = 1.6 + shieldFlash * 1.5;
    ctx.beginPath();
    ctx.ellipse(2, 0, 32, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
