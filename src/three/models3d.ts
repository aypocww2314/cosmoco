import * as THREE from 'three';
import { SHIP_MODELS, SHIP_SKINS } from '../data/ships';
import { LevelConfig, ShipTier } from '../types/game';
import { createPlanetTexture, createRingTexture } from './proceduralTextures';

/**
 * Builds a composite 5-10 part 3D PBR spacecraft pointing forward along -Z.
 */
export function buildPlayerShip3D(tier: ShipTier, skinId: string): THREE.Group {
  const group = new THREE.Group();
  const baseSpec = SHIP_MODELS[tier];
  const skin = SHIP_SKINS.find((s) => s.id === skinId);

  const hullColor = new THREE.Color(skin ? skin.hullTint : baseSpec.primaryColor);
  const accentColor = new THREE.Color(skin ? skin.accentColor : baseSpec.accentColor);
  const thrusterColor = new THREE.Color(skin ? skin.thrusterColor : baseSpec.thrusterColor);

  const hullMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    metalness: 0.65,
    roughness: 0.28,
  });

  const darkWingMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.42,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.7,
    metalness: 0.4,
    roughness: 0.2,
  });

  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1.0,
    emissive: accentColor,
    emissiveIntensity: 0.25,
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: thrusterColor,
    transparent: true,
    opacity: 0.9,
  });

  const addEngineFlame = (x: number, y: number, z: number, scale = 1) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24 * scale, 0.055 * scale, 8, 20), accentMat);
    ring.position.set(x, y, z);
    group.add(ring);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2 * scale, 1.3 * scale, 14), flameMat);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(x, y, z + 0.68 * scale);
    flame.userData.isFlame = true;
    group.add(flame);
  };

  if (tier === 1) {
    // MK-I Искра-1: Classic delta scout
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 8), hullMat);
    nose.rotation.x = -Math.PI / 2;
    nose.scale.set(1.1, 1, 0.6);
    nose.position.z = -0.35;
    group.add(nose);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.38, 1.4), hullMat);
    body.position.set(0, 0, 0.5);
    group.add(body);

    // Swept delta wings
    const wingGeo = new THREE.BoxGeometry(2.9, 0.09, 1.0);
    const wings = new THREE.Mesh(wingGeo, darkWingMat);
    wings.position.set(0, -0.02, 0.55);
    group.add(wings);

    const wingTipTrim = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 0.14), accentMat);
    wingTipTrim.position.set(0, 0.03, 0.85);
    group.add(wingTipTrim);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.65, 0.8), darkWingMat);
    fin.position.set(0, 0.36, 0.78);
    group.add(fin);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), canopyMat);
    canopy.scale.set(0.85, 0.6, 1.8);
    canopy.position.set(0, 0.22, -0.15);
    group.add(canopy);

    addEngineFlame(0, 0, 1.22, 1.0);
  } else if (tier === 2) {
    // MK-II Астра-II: Swept-wing twin-engine interceptor
    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.52, 3.3, 6), hullMat);
    fuselage.rotation.x = -Math.PI / 2;
    fuselage.scale.set(1.0, 1, 0.55);
    fuselage.position.z = -0.3;
    group.add(fuselage);

    // Angled swept wings
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.9), darkWingMat);
      wing.position.set(side * 1.1, 0, 0.65);
      wing.rotation.y = side * 0.42;
      wing.rotation.z = side * -0.1;
      group.add(wing);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.5, 12), hullMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side * 0.72, -0.04, 0.55);
      group.add(pod);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.1), accentMat);
      strip.position.set(side * 1.15, 0.05, 0.75);
      strip.rotation.y = side * 0.42;
      group.add(strip);

      addEngineFlame(side * 0.72, -0.04, 1.32, 0.85);
    });

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), canopyMat);
    canopy.scale.set(0.8, 0.55, 2.0);
    canopy.position.set(0, 0.22, -0.3);
    group.add(canopy);
  } else if (tier === 3) {
    // MK-III Зенит-III: Twin-pronged cruiser with glowing energy core ring
    const coreHull = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 2.1), hullMat);
    coreHull.position.set(0, 0, 0.2);
    group.add(coreHull);

    // Twin prongs forward
    [-1, 1].forEach((side) => {
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.0, 6), hullMat);
      prong.rotation.x = -Math.PI / 2;
      prong.position.set(side * 0.52, 0, -1.25);
      group.add(prong);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.2), darkWingMat);
      blade.position.set(side * 1.35, 0.06, 0.45);
      blade.rotation.y = side * 0.35;
      blade.rotation.z = side * 0.14;
      group.add(blade);

      addEngineFlame(side * 0.58, 0, 1.28, 0.82);
    });

    // Dorsal energy ring
    const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 10, 24), accentMat);
    reactorRing.rotation.x = Math.PI / 2;
    reactorRing.position.set(0, 0.28, 0.4);
    group.add(reactorRing);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), canopyMat);
    canopy.scale.set(1.1, 0.55, 1.8);
    canopy.position.set(0, 0.24, -0.35);
    group.add(canopy);

    addEngineFlame(0, 0, 1.32, 1.05);
  } else if (tier === 4) {
    // MK-IV Солярис-IV: Crescent solar-sail cruiser with floating nacelles
    const lance = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.8, 8), hullMat);
    lance.rotation.x = -Math.PI / 2;
    lance.scale.set(1.2, 1, 0.55);
    lance.position.z = -0.35;
    group.add(lance);

    // Crescent sail arc
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.12, 10, 28, Math.PI * 1.15), darkWingMat);
    crescent.rotation.x = Math.PI / 2;
    crescent.rotation.z = -Math.PI * 0.075;
    crescent.position.set(0, 0, 1.1);
    group.add(crescent);

    const crescentTrim = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.045, 8, 28, Math.PI * 1.1), accentMat);
    crescentTrim.rotation.x = Math.PI / 2;
    crescentTrim.rotation.z = -Math.PI * 0.05;
    crescentTrim.position.set(0, 0.05, 1.1);
    group.add(crescentTrim);

    // Floating side magnetic nacelles
    [-1, 1].forEach((side) => {
      const pod = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), hullMat);
      pod.scale.set(0.85, 0.65, 2.3);
      pod.position.set(side * 1.65, 0.08, 0.45);
      group.add(pod);
      addEngineFlame(side * 1.65, 0.08, 1.18, 0.75);
    });

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), canopyMat);
    canopy.scale.set(0.95, 0.55, 2.1);
    canopy.position.set(0, 0.24, -0.45);
    group.add(canopy);

    addEngineFlame(0, 0, 1.55, 1.15);
  } else {
    // MK-V Элизиум-V: Quantum flagship with 3 orbiting energy crystals
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4.1, 8), hullMat);
    spine.rotation.x = -Math.PI / 2;
    spine.scale.set(1.25, 1, 0.5);
    spine.position.z = -0.45;
    group.add(spine);

    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 1.35), darkWingMat);
      wing.position.set(side * 1.25, -0.02, 0.55);
      wing.rotation.y = side * 0.5;
      wing.rotation.z = side * -0.08;
      group.add(wing);

      const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.06, 0.14), accentMat);
      ridge.position.set(side * 1.25, 0.05, 0.72);
      ridge.rotation.y = side * 0.5;
      ridge.rotation.z = side * -0.08;
      group.add(ridge);

      addEngineFlame(side * 0.85, 0, 1.48, 0.85);
    });

    const canopy = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), canopyMat);
    canopy.scale.set(0.85, 0.45, 2.2);
    canopy.position.set(0, 0.24, -0.4);
    group.add(canopy);

    // Orbiting quantum prism stabilizers
    const orbitGroup = new THREE.Group();
    orbitGroup.userData.isOrbitRing = true;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
      crystal.position.set(Math.cos(a) * 2.1, Math.sin(a) * 1.2, 0.2);
      orbitGroup.add(crystal);
    }
    group.add(orbitGroup);

    addEngineFlame(0, 0, 1.62, 1.25);
  }

  return group;
}

/**
 * Builds a rich 3D Planet with procedural CanvasTexture, atmospheric glow halo, optional rings, and orbiting moon.
 */
export function buildPlanet3D(level: LevelConfig): THREE.Group {
  const group = new THREE.Group();
  const radius = 24;

  const surfaceTex = createPlanetTexture(level.planetKind);
  const planetMat = new THREE.MeshStandardMaterial({
    map: surfaceTex,
    roughness: level.planetKind === 'ice_world' ? 0.32 : 0.78,
    metalness: 0.08,
    emissive: level.planetKind === 'volcanic' ? new THREE.Color(0x7c2d12) : new THREE.Color(0x000000),
    emissiveIntensity: level.planetKind === 'volcanic' ? 0.55 : 0,
  });

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 36), planetMat);
  sphere.userData.isPlanetCore = true;
  group.add(sphere);

  // Subtle atmospheric halo shell
  const atmoMat = new THREE.MeshBasicMaterial({
    color: level.accentHex,
    transparent: true,
    opacity: 0.14,
    side: THREE.BackSide,
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.09, 36, 24), atmoMat);
  group.add(atmo);

  // Planetary Rings
  if (level.hasRings) {
    const accentCss = '#' + new THREE.Color(level.accentHex).getHexString();
    const ringTex = createRingTexture(accentCss);
    const ringGeo = new THREE.RingGeometry(radius * 1.32, radius * 2.15, 72);
    // Remap UVs radially so ring texture spans inner->outer radius
    const pos = ringGeo.attributes.position;
    const uv = ringGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const r = Math.hypot(vx, vy);
      const t = (r - radius * 1.32) / (radius * (2.15 - 1.32));
      uv.setXY(i, t, 0.5);
    }
    const ringMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.35;
    ring.rotation.y = 0.25;
    group.add(ring);
  }

  // Orbiting Moon
  const moonOrbit = new THREE.Group();
  moonOrbit.userData.isMoonOrbit = true;
  const moonMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.85,
    metalness: 0.1,
  });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 16), moonMat);
  moon.position.set(radius * 1.9, 4, 0);
  moonOrbit.add(moon);
  group.add(moonOrbit);

  return group;
}

/**
 * Enemy 1: Злой робот-перехватчик («Кибер-Оса») — 6-part mechanical villain drone
 */
export function buildEnemyRobot3D(): THREE.Group {
  const group = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    metalness: 0.85,
    roughness: 0.3,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Core chassis
  const torso = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), armorMat);
  torso.scale.set(1.1, 0.85, 1.35);
  group.add(torso);

  // Glowing cyclops visor eye facing player (+Z)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.45), crimsonMat);
  visor.position.set(0, 0.15, 0.92);
  group.add(visor);

  // Twin swept blaster wings
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.85), armorMat);
    wing.position.set(side * 1.25, 0.1, -0.1);
    wing.rotation.z = side * -0.38;
    group.add(wing);

    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.2, 8), crimsonMat);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(side * 1.55, -0.15, 0.3);
    group.add(gun);
  });

  // Spinning rear gyro ring
  const gyro = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 8, 20), crimsonMat);
  gyro.position.set(0, 0, -0.95);
  gyro.userData.spinAxis = 'z';
  group.add(gyro);

  return group;
}

/**
 * Enemy 2: Тяжёлый злодей-крейсер («Титан-Уничтожитель») — 8-part armored mech boss cruiser
 */
export function buildEnemyVillainCruiser3D(): THREE.Group {
  const group = new THREE.Group();

  const heavyArmor = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.88,
    roughness: 0.35,
  });
  const trimArmor = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    metalness: 0.6,
    roughness: 0.4,
  });
  const coreGlow = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.6,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 2.4), heavyArmor);
  group.add(hull);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 1.2), trimArmor);
  bridge.position.set(0, 0.72, -0.2);
  group.add(bridge);

  const reactor = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 14), coreGlow);
  reactor.position.set(0, 0, 1.15);
  group.add(reactor);

  // Armored horns & twin shoulder cannons
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 1.6), trimArmor);
    shoulder.position.set(side * 1.75, 0.25, 0);
    group.add(shoulder);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.4, 6), heavyArmor);
    horn.rotation.x = Math.PI / 2;
    horn.position.set(side * 1.45, -0.1, 1.55);
    group.add(horn);

    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 10), coreGlow);
    emitter.rotation.x = Math.PI / 2;
    emitter.position.set(side * 1.85, 0.28, 0.95);
    group.add(emitter);
  });

  return group;
}

/**
 * Enemy 3: Космическое существо («Левиафан Бездны») — bio-luminescent alien monster with undulating 3D tentacles
 */
export function buildCosmicCreature3D(): THREE.Group {
  const group = new THREE.Group();

  const bioShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x7e22ce,
    metalness: 0.15,
    roughness: 0.22,
    clearcoat: 0.9,
    emissive: 0x581c87,
    emissiveIntensity: 0.55,
  });

  const glowOrganMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.5,
  });

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Dome carapace head
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 16), bioShellMat);
  head.scale.set(1.15, 0.9, 1.35);
  group.add(head);

  // Pulsing bioluminescent core
  const nucleus = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), glowOrganMat);
  nucleus.position.set(0, 0.25, 0.6);
  group.add(nucleus);

  // 3 predatory eyes
  [-0.55, 0, 0.55].forEach((ex, idx) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 0.22 : 0.16, 10, 10), eyeMat);
    eye.position.set(ex, idx === 1 ? 0.35 : 0.12, 1.25);
    group.add(eye);
  });

  // 4 articulated tentacles trailing behind (-Z)
  for (let i = 0; i < 4; i++) {
    const tentacleGroup = new THREE.Group();
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    tentacleGroup.position.set(Math.cos(angle) * 0.65, Math.sin(angle) * 0.5, -0.7);
    tentacleGroup.userData.tentaclePhase = i * 1.4;

    for (let seg = 0; seg < 4; seg++) {
      const r = 0.24 - seg * 0.045;
      const segMesh = new THREE.Mesh(
        new THREE.SphereGeometry(r, 10, 8),
        seg % 2 === 0 ? bioShellMat : glowOrganMat
      );
      segMesh.position.set(0, 0, -seg * 0.52);
      tentacleGroup.add(segMesh);
    }
    group.add(tentacleGroup);
  }

  return group;
}

/**
 * Detailed Orbital Satellite
 */
export function buildSatellite3D(): THREE.Group {
  const group = new THREE.Group();
  const goldFoil = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.28 });
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, metalness: 0.6, roughness: 0.25, emissive: 0x0c4a6e, emissiveIntensity: 0.4 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.3 });

  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 10), goldFoil);
  group.add(bus);

  const solarL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.9), solarMat);
  solarL.position.x = -1.9;
  group.add(solarL);

  const solarR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.9), solarMat);
  solarR.position.x = 1.9;
  group.add(solarR);

  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.4, 14, 1, true), metalMat);
  dish.position.y = 0.95;
  dish.rotation.x = Math.PI;
  group.add(dish);

  return group;
}

/**
 * 3D Black Hole with Event Horizon Sphere & Swirling Accretion Rings
 */
export function buildBlackHole3D(coreRadius = 2.6): THREE.Group {
  const group = new THREE.Group();

  const coreMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(coreRadius, 28, 24), coreMat);
  group.add(core);

  const photonMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.72,
    side: THREE.BackSide,
  });
  const photonRing = new THREE.Mesh(new THREE.SphereGeometry(coreRadius * 1.14, 28, 24), photonMat);
  group.add(photonRing);

  const disk1 = new THREE.Mesh(
    new THREE.TorusGeometry(coreRadius * 1.85, 0.22, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.82 })
  );
  disk1.rotation.x = Math.PI / 2.4;
  disk1.userData.spinAxis = 'z';
  group.add(disk1);

  const disk2 = new THREE.Mesh(
    new THREE.TorusGeometry(coreRadius * 2.55, 0.14, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.45 })
  );
  disk2.rotation.x = Math.PI / 2.2;
  disk2.rotation.y = 0.35;
  disk2.userData.spinAxis = 'z';
  group.add(disk2);

  return group;
}

export function buildAsteroid3D(radius: number): THREE.Mesh {
  const geo = new THREE.DodecahedronGeometry(radius, 1);
  // Perturb vertices slightly for organic asteroid silhouette
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const scale = 0.82 + ((i * 37) % 100) / 260;
    pos.setXYZ(i, pos.getX(i) * scale, pos.getY(i) * scale, pos.getZ(i) * scale);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.88,
    metalness: 0.15,
    flatShading: true,
  });
  return new THREE.Mesh(geo, mat);
}

export function buildKnowledgeProbe3D(): THREE.Group {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
  });

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), coreMat);
  group.add(diamond);

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.08, 10, 28), ringMat);
  ring1.userData.spinAxis = 'y';
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.06, 8, 28), coreMat);
  ring2.rotation.x = Math.PI / 2;
  ring2.userData.spinAxis = 'x';
  group.add(ring2);

  return group;
}

export function buildHypergate3D(): THREE.Group {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.4,
  });
  const outer = new THREE.Mesh(new THREE.TorusGeometry(9, 0.45, 16, 56), ringMat);
  group.add(outer);

  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.25, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.8 })
  );
  group.add(inner);

  return group;
}
