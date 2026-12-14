import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ambientAudio } from '../audio/ambientEngine';
import { LEVELS } from '../data/levels';
import { SHIP_MODELS } from '../data/ships';
import { WEAPONS } from '../data/weapons';
import {
  buildAsteroid3D,
  buildBlackHole3D,
  buildCosmicCreature3D,
  buildEnemyRobot3D,
  buildEnemyVillainCruiser3D,
  buildHypergate3D,
  buildKnowledgeProbe3D,
  buildPlanet3D,
  buildPlayerShip3D,
  buildSatellite3D,
} from '../three/models3d';
import {
  GameState,
  HudSnapshot,
  LevelRunSummary,
  PlayerSave,
  WeaponId,
} from '../types/game';

interface Game3DSceneProps {
  gameState: GameState;
  currentLevelId: number;
  playerSave: PlayerSave;
  runKey: number;
  boostSignal: number;
  onHudUpdate: (hud: HudSnapshot) => void;
  onTriggerTrivia: (source: 'probe' | 'gate') => void;
  onSelectWeapon: (weapon: WeaponId) => void;
  onToggleAutoFire: () => void;
  onGameOver: (summary: LevelRunSummary) => void;
  onTogglePause: () => void;
}

interface EnemyRuntime {
  kind: 'robot' | 'creature' | 'villain';
  mesh: THREE.Group;
  hp: number;
  maxHp: number;
  radius: number;
  speedZ: number;
  phase: number;
  shootTimer: number;
  points: number;
  starlightDrop: number;
}

interface ProjectileRuntime {
  fromPlayer: boolean;
  weapon: WeaponId | 'enemy';
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  radius: number;
  life: number;
  homing: boolean;
}

interface ObstacleRuntime {
  kind: 'asteroid' | 'meteorite' | 'satellite';
  mesh: THREE.Object3D;
  hp: number;
  radius: number;
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinY: number;
}

interface BlackHoleRuntime {
  mesh: THREE.Group;
  coreRadius: number;
  pullRadius: number;
  strength: number;
}

interface CollectibleRuntime {
  kind: 'starlight' | 'shield' | 'probe';
  mesh: THREE.Object3D;
  radius: number;
}

interface ParticleRuntime {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// Reusable math objects (zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export const Game3DScene: React.FC<Game3DSceneProps> = ({
  gameState,
  currentLevelId,
  playerSave,
  runKey,
  boostSignal,
  onHudUpdate,
  onTriggerTrivia,
  onSelectWeapon,
  onToggleAutoFire,
  onGameOver,
  onTogglePause,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    gameState,
    currentLevelId,
    playerSave,
    onHudUpdate,
    onTriggerTrivia,
    onSelectWeapon,
    onToggleAutoFire,
    onGameOver,
    onTogglePause,
  });
  propsRef.current = {
    gameState,
    currentLevelId,
    playerSave,
    onHudUpdate,
    onTriggerTrivia,
    onSelectWeapon,
    onToggleAutoFire,
    onGameOver,
    onTogglePause,
  };

  const simRef = useRef({
    resetRequested: true,
    rebuildShipRequested: true,
    boostRequested: false,
    shipX: 0,
    shipY: 0,
    vx: 0,
    vy: 0,
    hull: 100,
    maxHull: 100,
    shield: 50,
    maxShield: 50,
    shieldRegenDelay: 0,
    invulnTimer: 0,
    boostCharge: 100,
    boostTimer: 0,
    fireCooldown: 0,
    distance: 0,
    levelStarlight: 0,
    score: 0,
    enemiesDestroyed: 0,
    enemyTimer: 1.4,
    obstacleTimer: 1.2,
    meteorTimer: 2.5,
    blackHoleTimer: 4.5,
    crystalTimer: 0.7,
    probeSpawned: false,
    gateSpawned: false,
    gateTriggered: false,
    shakeTimer: 0,
    hudAccum: 0,
    keys: new Set<string>(),
    pointerDown: false,
    pointerNdcX: 0,
    pointerNdcY: 0,
    pointerSteerActive: false,
    isTouchSteer: false,
    touchOriginClientX: 0,
    touchOriginClientY: 0,
    touchStartShipX: 0,
    touchStartShipY: 0,
    touchTargetX: 0,
    touchTargetY: 0,
    builtTier: playerSave.shipTier,
    builtSkin: playerSave.activeSkinId,
    builtLevelId: currentLevelId,
  });

  // Trigger reset when runKey or level changes
  useEffect(() => {
    simRef.current.resetRequested = true;
  }, [currentLevelId, runKey]);

  // Rebuild ship 3D model if tier or skin changed in Hangar
  useEffect(() => {
    if (
      simRef.current.builtTier !== playerSave.shipTier ||
      simRef.current.builtSkin !== playerSave.activeSkinId
    ) {
      simRef.current.rebuildShipRequested = true;
    }
  }, [playerSave.shipTier, playerSave.activeSkinId]);

  // Trigger boost from HUD button
  const prevBoostSig = useRef(boostSignal);
  useEffect(() => {
    if (boostSignal !== prevBoostSig.current) {
      prevBoostSig.current = boostSignal;
      simRef.current.boostRequested = true;
    }
  }, [boostSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL once cleanly
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initAspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(
      initAspect < 1 ? 74 : 62,
      initAspect,
      0.1,
      420
    );
    camera.position.set(0, 3.2, initAspect < 1 ? 18.6 : 15.5);

    // Studio Environment Reflection (RoomEnvironment) for metallic PBR ships & villains
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Cosmic Lighting
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1e1b4b, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
    sunLight.position.set(22, 26, 18);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xa78bfa, 1.1);
    rimLight.position.set(-18, -8, -24);
    scene.add(rimLight);

    // Dynamic World Groups
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 3D Starfield InstancedMesh (550 stars streaking past)
    const STAR_COUNT = 550;
    const starGeo = new THREE.SphereGeometry(0.16, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const starMesh = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
    starMesh.frustumCulled = false;
    const starPositions: { x: number; y: number; z: number; scale: number }[] = [];
    const starColors = [0xffffff, 0xbae6fd, 0xfef3c7, 0xfbcfe8, 0xa7f3d0];
    for (let i = 0; i < STAR_COUNT; i++) {
      starPositions.push({
        x: (Math.random() - 0.5) * 170,
        y: (Math.random() - 0.5) * 110,
        z: -Math.random() * 240 + 20,
        scale: 0.4 + Math.random() * 1.4,
      });
      starMesh.setColorAt(i, new THREE.Color(starColors[i % starColors.length]));
    }
    if (starMesh.instanceColor) starMesh.instanceColor.needsUpdate = true;
    scene.add(starMesh);

    // Shared projectile & particle geometries (reused for fast zero-stall pooling)
    const laserGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.2, 8);
    laserGeo.rotateX(Math.PI / 2);
    const plasmaGeo = new THREE.SphereGeometry(0.45, 12, 10);
    const missileGeo = new THREE.ConeGeometry(0.22, 1.2, 8);
    missileGeo.rotateX(-Math.PI / 2);
    const enemyBoltGeo = new THREE.SphereGeometry(0.32, 10, 8);
    const crystalGeo = new THREE.OctahedronGeometry(0.7, 0);
    const shieldCellGeo = new THREE.IcosahedronGeometry(0.75, 0);
    const particleGeo = new THREE.SphereGeometry(0.26, 6, 6);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.3,
      roughness: 0.15,
      metalness: 0.3,
    });
    const shieldCellMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.3,
      roughness: 0.15,
    });
    const enemyBoltMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

    // Runtime entity lists
    let playerShipMesh: THREE.Group | null = null;
    let playerShieldBubble: THREE.Mesh | null = null;
    let planetGroup: THREE.Group | null = null;
    let hypergateMesh: THREE.Group | null = null;

    let enemies: EnemyRuntime[] = [];
    let projectiles: ProjectileRuntime[] = [];
    let obstacles: ObstacleRuntime[] = [];
    let blackHoles: BlackHoleRuntime[] = [];
    let collectibles: CollectibleRuntime[] = [];
    let particles: ParticleRuntime[] = [];

    const clearDynamicEntities = () => {
      enemies.forEach((e) => worldGroup.remove(e.mesh));
      projectiles.forEach((p) => worldGroup.remove(p.mesh));
      obstacles.forEach((o) => worldGroup.remove(o.mesh));
      blackHoles.forEach((b) => worldGroup.remove(b.mesh));
      collectibles.forEach((c) => worldGroup.remove(c.mesh));
      particles.forEach((p) => worldGroup.remove(p.mesh));
      if (hypergateMesh) {
        worldGroup.remove(hypergateMesh);
        hypergateMesh = null;
      }
      enemies = [];
      projectiles = [];
      obstacles = [];
      blackHoles = [];
      collectibles = [];
      particles = [];
    };

    const rebuildPlayerShip = () => {
      const save = propsRef.current.playerSave;
      if (playerShipMesh) {
        scene.remove(playerShipMesh);
      }
      playerShipMesh = buildPlayerShip3D(save.shipTier, save.activeSkinId);
      const bubbleMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.12,
        wireframe: true,
      });
      playerShieldBubble = new THREE.Mesh(new THREE.SphereGeometry(2.15, 16, 12), bubbleMat);
      playerShieldBubble.scale.set(1.1, 0.75, 1.3);
      playerShipMesh.add(playerShieldBubble);
      scene.add(playerShipMesh);

      simRef.current.builtTier = save.shipTier;
      simRef.current.builtSkin = save.activeSkinId;
      simRef.current.rebuildShipRequested = false;
    };

    const rebuildSectorEnvironment = (levelId: number) => {
      const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
      scene.background = new THREE.Color(level.fogHex);
      scene.fog = new THREE.FogExp2(level.fogHex, 0.0046);
      hemiLight.groundColor.setHex(level.nebulaHex);

      if (planetGroup) {
        scene.remove(planetGroup);
      }
      planetGroup = buildPlanet3D(level);
      planetGroup.position.set(levelId % 2 === 1 ? 36 : -36, 10, -145);
      scene.add(planetGroup);
      simRef.current.builtLevelId = levelId;
    };

    const spawnExplosion = (pos: THREE.Vector3, colorHex: number, count: number, scale = 1) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.copy(pos);
        mesh.scale.setScalar(scale * (0.6 + Math.random() * 0.9));
        worldGroup.add(mesh);
        particles.push({
          mesh,
          vx: (Math.random() - 0.5) * 24 * scale,
          vy: (Math.random() - 0.5) * 24 * scale,
          vz: (Math.random() - 0.5) * 24 * scale,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
        });
      }
    };

    const resetRunState = () => {
      const save = propsRef.current.playerSave;
      const level = LEVELS.find((l) => l.id === propsRef.current.currentLevelId) ?? LEVELS[0];
      const shipSpec = SHIP_MODELS[save.shipTier];
      const maxHull = shipSpec.baseHull + (save.upgrades.hullLevel - 1) * 30;
      const maxShield = shipSpec.baseShield + (save.upgrades.shieldRegenLevel - 1) * 25;

      clearDynamicEntities();
      rebuildSectorEnvironment(level.id);
      rebuildPlayerShip();

      const sim = simRef.current;
      sim.shipX = 0;
      sim.shipY = 0;
      sim.vx = 0;
      sim.vy = 0;
      sim.hull = maxHull;
      sim.maxHull = maxHull;
      sim.shield = maxShield;
      sim.maxShield = maxShield;
      sim.shieldRegenDelay = 0;
      sim.invulnTimer = 1.0;
      sim.boostCharge = 100;
      sim.boostTimer = 0;
      sim.fireCooldown = 0;
      sim.distance = 0;
      sim.levelStarlight = 0;
      sim.score = 0;
      sim.enemiesDestroyed = 0;
      sim.enemyTimer = 1.2;
      sim.obstacleTimer = 1.0;
      sim.meteorTimer = 2.6;
      sim.blackHoleTimer = 4.2;
      sim.crystalTimer = 0.6;
      sim.probeSpawned = false;
      sim.gateSpawned = false;
      sim.gateTriggered = false;
      sim.shakeTimer = 0;
      sim.resetRequested = false;

      propsRef.current.onHudUpdate({
        hull: maxHull,
        maxHull,
        shield: maxShield,
        maxShield,
        boostCharge: 100,
        speedUnits: Math.round(level.cruiseSpeed * shipSpec.baseSpeed * 12),
        progress: 0,
        distance: 0,
        distanceGoal: level.distanceGoal,
        levelStarlight: 0,
        score: 0,
        enemiesDestroyed: 0,
        nearBlackHole: false,
        meteorWarning: false,
      });
    };

    const firePlayerWeapon = () => {
      const save = propsRef.current.playerSave;
      const sim = simRef.current;
      const weaponId = save.activeWeapon;
      const spec = WEAPONS[weaponId];
      const wLvl = save.weaponLevels[weaponId] ?? 1;
      const reactorMult = 1 + (save.upgrades.weaponPowerLevel - 1) * 0.2;
      const weaponLvlMult = 1 + (wLvl - 1) * 0.3;
      const damage = spec.baseDamage * reactorMult * weaponLvlMult;
      const fireRateMult = 1 + (save.upgrades.weaponPowerLevel - 1) * 0.08 + (wLvl - 1) * 0.1;

      sim.fireCooldown = spec.fireInterval / fireRateMult;
      ambientAudio.playWeaponFire(weaponId);

      const spawnBullet = (
        offsetX: number,
        offsetY: number,
        vx: number,
        vy: number,
        vz: number,
        geo: THREE.BufferGeometry,
        colorHex: string,
        radius: number,
        homing = false
      ) => {
        const mat = new THREE.MeshBasicMaterial({ color: colorHex });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(sim.shipX + offsetX, sim.shipY + offsetY, -1.8);
        if (vx !== 0 || vy !== 0) {
          mesh.rotation.y = Math.atan2(-vx, -vz);
        }
        worldGroup.add(mesh);
        projectiles.push({
          fromPlayer: true,
          weapon: weaponId,
          mesh,
          vx,
          vy,
          vz,
          damage,
          radius,
          life: 2.2,
          homing,
        });
      };

      if (weaponId === 'laser') {
        spawnBullet(-0.85, 0, 0, 0, -spec.projectileSpeed, laserGeo, spec.color, 0.75);
        spawnBullet(0.85, 0, 0, 0, -spec.projectileSpeed, laserGeo, spec.color, 0.75);
      } else if (weaponId === 'plasma') {
        spawnBullet(0, 0, 0, 0, -spec.projectileSpeed, plasmaGeo, spec.color, 1.35);
      } else if (weaponId === 'missile') {
        spawnBullet(-0.9, -0.1, -6, 0, -spec.projectileSpeed, missileGeo, spec.color, 1.0, true);
        spawnBullet(0.9, -0.1, 6, 0, -spec.projectileSpeed, missileGeo, spec.color, 1.0, true);
      } else {
        // Quantum Tri-Beam
        spawnBullet(0, 0, 0, 0, -spec.projectileSpeed, laserGeo, '#38bdf8', 0.9);
        spawnBullet(-0.6, 0, -18, 0, -spec.projectileSpeed * 0.96, laserGeo, spec.color, 0.9);
        spawnBullet(0.6, 0, 18, 0, -spec.projectileSpeed * 0.96, laserGeo, spec.color, 0.9);
      }
    };

    const applyPlayerDamage = (amount: number) => {
      const sim = simRef.current;
      if (sim.invulnTimer > 0) return;

      sim.shieldRegenDelay = 2.8;
      sim.shakeTimer = 0.25;
      ambientAudio.playHit();

      if (sim.shield > 0) {
        const absorbed = Math.min(sim.shield, amount);
        sim.shield -= absorbed;
        const leftover = amount - absorbed;
        sim.invulnTimer = 0.55;
        spawnExplosion(_vec3.set(sim.shipX, sim.shipY, 0), 0x38bdf8, 10, 0.8);
        if (leftover > 0) sim.hull = Math.max(0, sim.hull - leftover);
      } else {
        sim.hull = Math.max(0, sim.hull - amount);
        sim.invulnTimer = 0.85;
        spawnExplosion(_vec3.set(sim.shipX, sim.shipY, 0), 0xf43f5e, 14, 1.0);
      }

      if (sim.hull <= 0) {
        const level = LEVELS.find((l) => l.id === propsRef.current.currentLevelId) ?? LEVELS[0];
        propsRef.current.onGameOver({
          levelId: level.id,
          levelName: level.name,
          starlightEarned: sim.levelStarlight,
          scoreEarned: Math.floor(sim.score),
          enemiesDestroyed: sim.enemiesDestroyed,
          triviaCorrect: 0,
          triviaTotal: 0,
          hullRemainingPct: 0,
          victory: false,
        });
      }
    };

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Keyboard & Pointer controls
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const state = propsRef.current.gameState;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) && state === 'PLAYING') {
        e.preventDefault();
      }
      if ((code === 'Escape' || code === 'KeyP') && (state === 'PLAYING' || state === 'PAUSED')) {
        propsRef.current.onTogglePause();
        return;
      }
      if (state === 'PLAYING') {
        if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
          simRef.current.boostRequested = true;
        }
        const unlocked = propsRef.current.playerSave.unlockedWeapons;
        if (code === 'Digit1' && unlocked.includes('laser')) propsRef.current.onSelectWeapon('laser');
        if (code === 'Digit2' && unlocked.includes('plasma')) propsRef.current.onSelectWeapon('plasma');
        if (code === 'Digit3' && unlocked.includes('missile')) propsRef.current.onSelectWeapon('missile');
        if (code === 'Digit4' && unlocked.includes('quantum')) propsRef.current.onSelectWeapon('quantum');
        if (code === 'KeyQ') propsRef.current.onToggleAutoFire();
      }
      simRef.current.keys.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.code);
    };

    const domEl = renderer.domElement;
    const updateMousePointer = (e: PointerEvent) => {
      const rect = domEl.getBoundingClientRect();
      simRef.current.pointerNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      simRef.current.pointerNdcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    const updateTouchDrag = (e: PointerEvent) => {
      const sim = simRef.current;
      const minDim = Math.max(320, Math.min(window.innerWidth, window.innerHeight));
      const dxPx = e.clientX - sim.touchOriginClientX;
      const dyPx = e.clientY - sim.touchOriginClientY;
      sim.touchTargetX = THREE.MathUtils.clamp(sim.touchStartShipX + (dxPx / minDim) * 44, -15.5, 15.5);
      sim.touchTargetY = THREE.MathUtils.clamp(sim.touchStartShipY - (dyPx / minDim) * 28, -8.5, 8.5);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (propsRef.current.gameState !== 'PLAYING') return;
      const sim = simRef.current;
      sim.pointerDown = true;
      sim.pointerSteerActive = true;
      if (e.pointerType === 'touch') {
        sim.isTouchSteer = true;
        sim.touchOriginClientX = e.clientX;
        sim.touchOriginClientY = e.clientY;
        sim.touchStartShipX = sim.shipX;
        sim.touchStartShipY = sim.shipY;
        sim.touchTargetX = sim.shipX;
        sim.touchTargetY = sim.shipY;
      } else {
        sim.isTouchSteer = false;
        updateMousePointer(e);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.gameState !== 'PLAYING') return;
      const sim = simRef.current;
      if (sim.pointerDown) {
        if (sim.isTouchSteer && e.pointerType === 'touch') {
          updateTouchDrag(e);
        } else if (!sim.isTouchSteer) {
          updateMousePointer(e);
        }
      }
    };
    const onPointerUp = () => {
      simRef.current.pointerDown = false;
      simRef.current.pointerSteerActive = false;
      simRef.current.isTouchSteer = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    if (!isSoftwareGl) {
      resetRunState();
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const sim = simRef.current;
      const { gameState: state, currentLevelId: levelId, playerSave: save } = propsRef.current;

      if (sim.resetRequested) {
        resetRunState();
      }
      if (sim.rebuildShipRequested) {
        rebuildPlayerShip();
      }
      if (sim.builtLevelId !== levelId) {
        rebuildSectorEnvironment(levelId);
      }

      const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
      const shipSpec = SHIP_MODELS[save.shipTier];
      const isPlaying = state === 'PLAYING';
      const isScenic = state === 'TITLE_MENU' || state === 'HANGAR';

      // Scroll 3D Starfield
      const activeSpeed = isPlaying
        ? level.cruiseSpeed * shipSpec.baseSpeed * (sim.boostTimer > 0 ? 1.65 : 1)
        : 16;

      for (let i = 0; i < STAR_COUNT; i++) {
        const st = starPositions[i];
        if (isPlaying || isScenic) {
          st.z += activeSpeed * dt * 1.4;
          if (st.z > 22) {
            st.z = -220;
            st.x = (Math.random() - 0.5) * 170;
            st.y = (Math.random() - 0.5) * 110;
          }
        }
        _dummy.position.set(st.x, st.y, st.z);
        const streak = sim.boostTimer > 0 ? 3.4 : Math.max(1, activeSpeed / 36);
        _dummy.scale.set(st.scale, st.scale, st.scale * streak);
        _dummy.updateMatrix();
        starMesh.setMatrixAt(i, _dummy.matrix);
      }
      starMesh.instanceMatrix.needsUpdate = true;

      // Animate Distant Planet & Moon
      if (planetGroup) {
        planetGroup.traverse((child) => {
          if (child.userData.isPlanetCore) {
            child.rotation.y += dt * 0.08;
          }
          if (child.userData.isMoonOrbit) {
            child.rotation.y += dt * 0.25;
          }
        });
        if (isPlaying) {
          planetGroup.position.z += activeSpeed * 0.06 * dt;
        }
      }

      const isPortrait = camera.aspect < 1;

      if (isScenic && playerShipMesh) {
        // Gentle scenic cruising flight behind Title/Hangar
        const sx = Math.sin(elapsed * 0.7) * 2.8;
        const sy = Math.cos(elapsed * 0.9) * 1.1;
        playerShipMesh.position.set(sx, sy, 0);
        playerShipMesh.rotation.z = -Math.cos(elapsed * 0.7) * 0.16;
        playerShipMesh.rotation.x = Math.sin(elapsed * 0.9) * 0.08;
        playerShipMesh.traverse((child) => {
          if (child.userData.isOrbitRing) child.rotation.z += dt * 1.8;
        });
        camera.fov = THREE.MathUtils.damp(camera.fov, isPortrait ? 72 : 62, 7, dt);
        camera.updateProjectionMatrix();
        camera.position.set(sx * 0.3, sy * 0.3 + 2.8, isPortrait ? 15.5 : 12.5);
        camera.lookAt(sx * 0.5, sy * 0.5, -18);
      }

      if (isPlaying && playerShipMesh) {
        // Handle Boost trigger
        if (sim.boostRequested) {
          sim.boostRequested = false;
          if (sim.boostCharge >= 30 && sim.boostTimer <= 0) {
            sim.boostCharge = Math.max(0, sim.boostCharge - 35);
            sim.boostTimer = 0.52;
            ambientAudio.playBoost();
          }
        }

        const magnetBoostBonus = 1 + (save.upgrades.magnetBoostLevel - 1) * 0.35;
        if (sim.boostTimer > 0) {
          sim.boostTimer = Math.max(0, sim.boostTimer - dt);
        } else {
          sim.boostCharge = Math.min(100, sim.boostCharge + 18 * magnetBoostBonus * dt);
        }

        if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
        if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);

        // Shield regeneration
        if (sim.shieldRegenDelay > 0) {
          sim.shieldRegenDelay = Math.max(0, sim.shieldRegenDelay - dt);
        } else if (sim.shield < sim.maxShield) {
          const regenSpeed = 6.5 * (1 + (save.upgrades.shieldRegenLevel - 1) * 0.25);
          sim.shield = Math.min(sim.maxShield, sim.shield + regenSpeed * dt);
        }

        // Player 3D Maneuvering
        const thrusterBonus = 1 + (save.upgrades.thrusterLevel - 1) * 0.14;
        const steerAccel = 95 * shipSpec.baseAgility * thrusterBonus * (sim.boostTimer > 0 ? 1.45 : 1);
        let ax = 0;
        let ay = 0;

        if (sim.keys.has('KeyA') || sim.keys.has('ArrowLeft')) ax -= 1;
        if (sim.keys.has('KeyD') || sim.keys.has('ArrowRight')) ax += 1;
        if (sim.keys.has('KeyW') || sim.keys.has('ArrowUp')) ay += 1;
        if (sim.keys.has('KeyS') || sim.keys.has('ArrowDown')) ay -= 1;

        if (ax !== 0 || ay !== 0) {
          const len = Math.hypot(ax, ay);
          ax /= len;
          ay /= len;
        } else if (sim.pointerSteerActive) {
          const targetX = sim.isTouchSteer ? sim.touchTargetX : sim.pointerNdcX * 15;
          const targetY = sim.isTouchSteer ? sim.touchTargetY : sim.pointerNdcY * 8.5;
          const dx = targetX - sim.shipX;
          const dy = targetY - sim.shipY;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.3) {
            const f = Math.min(1, dist / 3.6);
            ax = (dx / dist) * f;
            ay = (dy / dist) * f;
          }
        }

        sim.vx += ax * steerAccel * dt;
        sim.vy += ay * steerAccel * dt;

        // Black Hole 3D Gravity Wells
        let nearBlackHole = false;
        const gravResist = Math.max(0.32, 1 - (save.upgrades.gravShieldLevel - 1) * 0.15);

        for (let i = blackHoles.length - 1; i >= 0; i--) {
          const bh = blackHoles[i];
          bh.mesh.position.z += activeSpeed * dt;
          bh.mesh.traverse((c) => {
            if (c.userData.spinAxis === 'z') c.rotation.z += dt * 1.4;
          });

          const dx = bh.mesh.position.x - sim.shipX;
          const dy = bh.mesh.position.y - sim.shipY;
          const dz = bh.mesh.position.z;
          const dist3D = Math.hypot(dx, dy, dz);

          if (dist3D < bh.pullRadius && dist3D > 0.1) {
            nearBlackHole = true;
            const pull = bh.strength * (1 - dist3D / bh.pullRadius) * gravResist * (sim.boostTimer > 0 ? 0.35 : 1);
            sim.vx += (dx / dist3D) * pull * dt;
            sim.vy += (dy / dist3D) * pull * dt;
          }

          if (dist3D < bh.coreRadius + 1.4) {
            applyPlayerDamage(36 * gravResist);
            sim.vx = -(dx / Math.max(0.2, dist3D)) * 28;
            sim.vy = -(dy / Math.max(0.2, dist3D)) * 28;
          }

          if (bh.mesh.position.z > 24) {
            worldGroup.remove(bh.mesh);
            blackHoles.splice(i, 1);
          }
        }

        // Smooth exponential velocity damping
        const damp = Math.pow(0.012, dt);
        sim.vx *= damp;
        sim.vy *= damp;
        sim.shipX = THREE.MathUtils.clamp(sim.shipX + sim.vx * dt, -15.5, 15.5);
        sim.shipY = THREE.MathUtils.clamp(sim.shipY + sim.vy * dt, -8.5, 8.5);

        // Update Ship 3D Mesh transform & animations
        playerShipMesh.position.set(sim.shipX, sim.shipY, 0);
        const targetRoll = THREE.MathUtils.clamp(-sim.vx * 0.032, -0.58, 0.58);
        const targetPitch = THREE.MathUtils.clamp(sim.vy * 0.025, -0.35, 0.35);
        playerShipMesh.rotation.z = THREE.MathUtils.damp(playerShipMesh.rotation.z, targetRoll, 10, dt);
        playerShipMesh.rotation.x = THREE.MathUtils.damp(playerShipMesh.rotation.x, targetPitch, 10, dt);
        playerShipMesh.visible = sim.invulnTimer <= 0 || Math.floor(sim.invulnTimer * 14) % 2 === 0;

        playerShipMesh.traverse((child) => {
          if (child.userData.isOrbitRing) {
            child.rotation.z += dt * 2.2;
          }
          if (child.userData.isFlame) {
            const stretch = (sim.boostTimer > 0 ? 1.85 : 1.0) * (0.85 + Math.sin(elapsed * 30) * 0.15);
            child.scale.set(1, stretch, 1);
          }
        });

        if (playerShieldBubble) {
          playerShieldBubble.visible = sim.shield > 0;
        }

        // Smooth Chase Camera + Portrait adaptation + Boost FOV widening + Impact Shake
        const baseFov = isPortrait ? 74 : 62;
        const baseCamZ = isPortrait ? 18.6 : 15.2;
        const targetCamX = sim.shipX * 0.52 + (sim.shakeTimer > 0 ? (Math.random() - 0.5) * 0.8 : 0);
        const targetCamY = sim.shipY * 0.45 + 3.1 + (sim.shakeTimer > 0 ? (Math.random() - 0.5) * 0.8 : 0);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 8, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 8, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, sim.boostTimer > 0 ? baseCamZ + 1.8 : baseCamZ, 6, dt);
        camera.fov = THREE.MathUtils.damp(camera.fov, sim.boostTimer > 0 ? baseFov + 10 : baseFov, 7, dt);
        camera.updateProjectionMatrix();
        camera.lookAt(sim.shipX * 0.72, sim.shipY * 0.65, -24);

        // Weapon Firing (Auto-fire or Manual F / Enter / Pointer)
        sim.fireCooldown = Math.max(0, sim.fireCooldown - dt);
        const wantsFire =
          save.autoFire ||
          sim.pointerDown ||
          sim.keys.has('KeyF') ||
          sim.keys.has('Enter');

        if (wantsFire && sim.fireCooldown <= 0) {
          firePlayerWeapon();
        }

        // Advance Sector Distance
        sim.distance += activeSpeed * dt;
        sim.score += activeSpeed * dt * 0.8;
        const progress = Math.min(1, sim.distance / level.distanceGoal);

        // Spawn Research Probe at 42%
        if (!sim.probeSpawned && progress >= 0.42) {
          sim.probeSpawned = true;
          const probe = buildKnowledgeProbe3D();
          probe.position.set(0, 0, -140);
          worldGroup.add(probe);
          collectibles.push({ kind: 'probe', mesh: probe, radius: 2.6 });
        }

        // Spawn Hypergate at 92% and trigger Sector Verification Trivia at 100%
        if (!sim.gateSpawned && progress >= 0.92) {
          sim.gateSpawned = true;
          hypergateMesh = buildHypergate3D();
          hypergateMesh.position.set(0, 0, -155);
          worldGroup.add(hypergateMesh);
        }
        if (hypergateMesh) {
          hypergateMesh.position.z += activeSpeed * dt;
          hypergateMesh.rotation.z += dt * 0.7;
        }
        if (!sim.gateTriggered && progress >= 1) {
          sim.gateTriggered = true;
          propsRef.current.onHudUpdate({
            hull: Math.ceil(sim.hull),
            maxHull: sim.maxHull,
            shield: Math.ceil(sim.shield),
            maxShield: sim.maxShield,
            boostCharge: Math.floor(sim.boostCharge),
            speedUnits: Math.round(activeSpeed * 12),
            progress: 1,
            distance: level.distanceGoal,
            distanceGoal: level.distanceGoal,
            levelStarlight: sim.levelStarlight,
            score: Math.floor(sim.score),
            enemiesDestroyed: sim.enemiesDestroyed,
            nearBlackHole: false,
            meteorWarning: false,
          });
          propsRef.current.onTriggerTrivia('gate');
        }

        // Spawn 3D Enemies (Evil Robots, Cosmic Creatures, Heavy Villain Cruisers)
        sim.enemyTimer -= dt;
        if (sim.enemyTimer <= 0 && progress < 0.92) {
          sim.enemyTimer = level.enemySpawnInterval * (0.75 + Math.random() * 0.5);
          const roll = Math.random();
          let kind: EnemyRuntime['kind'] = 'robot';
          if (level.id >= 2 && roll > 0.45 && roll <= 0.82) kind = 'creature';
          else if (level.id >= 2 && roll > 0.82) kind = 'villain';

          const mesh =
            kind === 'robot'
              ? buildEnemyRobot3D()
              : kind === 'creature'
                ? buildCosmicCreature3D()
                : buildEnemyVillainCruiser3D();

          const hpBase = kind === 'robot' ? 36 : kind === 'creature' ? 58 : 125;
          const hp = hpBase * level.enemyHpMultiplier;
          mesh.position.set(
            (Math.random() - 0.5) * 24,
            (Math.random() - 0.5) * 12,
            -145 - Math.random() * 35
          );
          worldGroup.add(mesh);

          enemies.push({
            kind,
            mesh,
            hp,
            maxHp: hp,
            radius: kind === 'villain' ? 2.8 : 1.9,
            speedZ: activeSpeed * (kind === 'creature' ? 0.85 : 0.65),
            phase: Math.random() * Math.PI * 2,
            shootTimer: 0.9 + Math.random() * 1.1,
            points: kind === 'villain' ? 450 : kind === 'creature' ? 240 : 180,
            starlightDrop: kind === 'villain' ? 3 : kind === 'creature' ? 2 : 1,
          });
        }

        // Spawn Obstacles (Asteroids & Satellites)
        sim.obstacleTimer -= dt;
        if (sim.obstacleTimer <= 0 && progress < 0.92) {
          sim.obstacleTimer = level.obstacleInterval * (0.8 + Math.random() * 0.45);
          const isSat = Math.random() < 0.25;
          const radius = isSat ? 2.1 : 1.5 + Math.random() * 1.6;
          const mesh = isSat ? buildSatellite3D() : buildAsteroid3D(radius);
          mesh.position.set(
            (Math.random() - 0.5) * 28,
            (Math.random() - 0.5) * 14,
            -155 - Math.random() * 30
          );
          worldGroup.add(mesh);
          obstacles.push({
            kind: isSat ? 'satellite' : 'asteroid',
            mesh,
            hp: isSat ? 35 : 42 * level.enemyHpMultiplier,
            radius,
            vx: 0,
            vy: 0,
            vz: activeSpeed,
            spinX: (Math.random() - 0.5) * 1.4,
            spinY: (Math.random() - 0.5) * 1.6,
          });
        }

        // Spawn Streaking Meteorites
        let meteorWarning = false;
        if (level.meteoriteRate > 0 && progress < 0.92) {
          sim.meteorTimer -= dt;
          if (sim.meteorTimer <= 0) {
            sim.meteorTimer = (2.6 / level.meteoriteRate) * (0.7 + Math.random() * 0.5);
            const meteorMesh = new THREE.Mesh(
              new THREE.DodecahedronGeometry(1.4, 0),
              new THREE.MeshStandardMaterial({
                color: 0xea580c,
                emissive: 0xc2410c,
                emissiveIntensity: 1.2,
                roughness: 0.7,
              })
            );
            const fromRight = Math.random() < 0.5;
            meteorMesh.position.set(
              fromRight ? 28 : -28,
              (Math.random() - 0.5) * 12,
              -120
            );
            worldGroup.add(meteorMesh);
            obstacles.push({
              kind: 'meteorite',
              mesh: meteorMesh,
              hp: 30,
              radius: 1.6,
              vx: fromRight ? -16 : 16,
              vy: (Math.random() - 0.5) * 4,
              vz: activeSpeed * 1.45,
              spinX: 3.5,
              spinY: 4.2,
            });
          }
        }

        // Spawn 3D Black Holes (Sectors 3-5)
        if (level.blackHoleRate > 0 && progress < 0.85 && blackHoles.length < 2) {
          sim.blackHoleTimer -= dt;
          if (sim.blackHoleTimer <= 0) {
            sim.blackHoleTimer = (4.5 / level.blackHoleRate) * (0.85 + Math.random() * 0.35);
            const bhMesh = buildBlackHole3D(2.6);
            bhMesh.position.set(
              (Math.random() - 0.5) * 20,
              (Math.random() - 0.5) * 9,
              -165
            );
            worldGroup.add(bhMesh);
            blackHoles.push({
              mesh: bhMesh,
              coreRadius: 2.6,
              pullRadius: 19,
              strength: 56 + level.id * 9,
            });
          }
        }

        // Spawn Starlight Crystals & Shield Cells
        sim.crystalTimer -= dt;
        if (sim.crystalTimer <= 0) {
          sim.crystalTimer = 0.8 + Math.random() * 0.65;
          const isShield = Math.random() < 0.14 && (sim.shield < sim.maxShield || sim.hull < sim.maxHull);
          const mesh = new THREE.Mesh(
            isShield ? shieldCellGeo : crystalGeo,
            isShield ? shieldCellMat : crystalMat
          );
          mesh.position.set(
            (Math.random() - 0.5) * 24,
            (Math.random() - 0.5) * 12,
            -145
          );
          worldGroup.add(mesh);
          collectibles.push({
            kind: isShield ? 'shield' : 'starlight',
            mesh,
            radius: 1.5,
          });
        }

        // Update Enemies & Enemy Shooting
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          e.mesh.position.z += e.speedZ * dt;
          e.phase += dt * 2.2;

          if (e.kind === 'robot') {
            e.mesh.position.x += Math.sin(e.phase) * 8 * dt;
            e.mesh.rotation.z = -Math.cos(e.phase) * 0.35;
            e.mesh.traverse((c) => {
              if (c.userData.spinAxis === 'z') c.rotation.z += dt * 5;
            });
          } else if (e.kind === 'creature') {
            e.mesh.position.x += Math.cos(e.phase * 0.8) * 6.5 * dt;
            e.mesh.position.y += Math.sin(e.phase * 1.1) * 4.2 * dt;
            e.mesh.traverse((c) => {
              if (c.userData.tentaclePhase !== undefined) {
                c.rotation.x = Math.sin(elapsed * 5 + c.userData.tentaclePhase) * 0.35;
                c.rotation.y = Math.cos(elapsed * 4 + c.userData.tentaclePhase) * 0.25;
              }
            });
          } else {
            e.mesh.position.x += Math.sin(e.phase * 0.5) * 3.5 * dt;
          }

          // Enemy attacks player when in medium range
          if (e.mesh.position.z > -105 && e.mesh.position.z < -12) {
            e.shootTimer -= dt;
            if (e.shootTimer <= 0) {
              e.shootTimer = e.kind === 'villain' ? 1.45 : 2.1;
              const dx = sim.shipX - e.mesh.position.x;
              const dy = sim.shipY - e.mesh.position.y;
              const dz = -e.mesh.position.z;
              const dist = Math.hypot(dx, dy, dz) || 1;
              const boltSpeed = 48 + level.id * 5;

              const bolt = new THREE.Mesh(enemyBoltGeo, enemyBoltMat);
              bolt.position.copy(e.mesh.position);
              worldGroup.add(bolt);
              projectiles.push({
                fromPlayer: false,
                weapon: 'enemy',
                mesh: bolt,
                vx: (dx / dist) * boltSpeed,
                vy: (dy / dist) * boltSpeed,
                vz: (dz / dist) * boltSpeed,
                damage: e.kind === 'villain' ? 22 : 14,
                radius: 0.7,
                life: 3.5,
                homing: false,
              });
            }
          }

          // Ship-to-enemy collision
          if (
            Math.abs(e.mesh.position.z) < 2.4 &&
            Math.hypot(e.mesh.position.x - sim.shipX, e.mesh.position.y - sim.shipY) < e.radius + 1.3
          ) {
            applyPlayerDamage(26);
            spawnExplosion(e.mesh.position, 0xf43f5e, 14, 1.2);
            worldGroup.remove(e.mesh);
            enemies.splice(i, 1);
            continue;
          }

          if (e.mesh.position.z > 20) {
            worldGroup.remove(e.mesh);
            enemies.splice(i, 1);
          }
        }

        // Update Obstacles & Meteorites
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.mesh.position.x += o.vx * dt;
          o.mesh.position.y += o.vy * dt;
          o.mesh.position.z += o.vz * dt;
          o.mesh.rotation.x += o.spinX * dt;
          o.mesh.rotation.y += o.spinY * dt;

          if (o.kind === 'meteorite' && o.mesh.position.z > -95 && o.mesh.position.z < 0) {
            meteorWarning = true;
          }

          if (
            Math.abs(o.mesh.position.z) < o.radius + 1.1 &&
            Math.hypot(o.mesh.position.x - sim.shipX, o.mesh.position.y - sim.shipY) < o.radius + 1.15
          ) {
            applyPlayerDamage(o.kind === 'meteorite' ? 28 : 22);
            spawnExplosion(o.mesh.position, 0xfb923c, 12, 1.0);
            worldGroup.remove(o.mesh);
            obstacles.splice(i, 1);
            continue;
          }

          if (o.mesh.position.z > 20) {
            worldGroup.remove(o.mesh);
            obstacles.splice(i, 1);
          }
        }

        // Update Projectiles & Combat Hits
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.life -= dt;

          if (p.fromPlayer && p.homing && enemies.length > 0) {
            // Find nearest enemy ahead of missile
            let bestEnemy: EnemyRuntime | null = null;
            let bestDist = Infinity;
            for (const e of enemies) {
              if (e.mesh.position.z < p.mesh.position.z) {
                const d = p.mesh.position.distanceTo(e.mesh.position);
                if (d < bestDist) {
                  bestDist = d;
                  bestEnemy = e;
                }
              }
            }
            if (bestEnemy) {
              const dir = _vec3.subVectors(bestEnemy.mesh.position, p.mesh.position).normalize();
              p.vx = THREE.MathUtils.lerp(p.vx, dir.x * 88, Math.min(1, dt * 6.5));
              p.vy = THREE.MathUtils.lerp(p.vy, dir.y * 88, Math.min(1, dt * 6.5));
              p.vz = THREE.MathUtils.lerp(p.vz, dir.z * 88, Math.min(1, dt * 6.5));
            }
          }

          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;

          let hit = false;

          if (p.fromPlayer) {
            // Check Enemy Hits
            for (let ei = enemies.length - 1; ei >= 0; ei--) {
              const e = enemies[ei];
              if (p.mesh.position.distanceTo(e.mesh.position) < e.radius + p.radius) {
                e.hp -= p.damage;
                hit = true;
                spawnExplosion(p.mesh.position, 0x38bdf8, 5, 0.55);

                if (e.hp <= 0) {
                  const isHeavy = e.kind === 'villain';
                  ambientAudio.playExplosion(isHeavy);
                  spawnExplosion(
                    e.mesh.position,
                    e.kind === 'creature' ? 0xc084fc : 0xfb923c,
                    isHeavy ? 24 : 14,
                    isHeavy ? 1.5 : 1.0
                  );
                  sim.score += e.points;
                  sim.enemiesDestroyed += 1;

                  // Drop Starlight Crystals where enemy exploded
                  for (let d = 0; d < e.starlightDrop; d++) {
                    const drop = new THREE.Mesh(crystalGeo, crystalMat);
                    drop.position.set(
                      e.mesh.position.x + (Math.random() - 0.5) * 3,
                      e.mesh.position.y + (Math.random() - 0.5) * 2,
                      e.mesh.position.z
                    );
                    worldGroup.add(drop);
                    collectibles.push({ kind: 'starlight', mesh: drop, radius: 1.6 });
                  }

                  worldGroup.remove(e.mesh);
                  enemies.splice(ei, 1);
                }
                break;
              }
            }

            // Check Asteroid / Meteorite Destruction
            if (!hit) {
              for (let oi = obstacles.length - 1; oi >= 0; oi--) {
                const o = obstacles[oi];
                if (o.kind !== 'satellite' && p.mesh.position.distanceTo(o.mesh.position) < o.radius + p.radius) {
                  o.hp -= p.damage;
                  hit = true;
                  if (o.hp <= 0) {
                    ambientAudio.playExplosion(false);
                    spawnExplosion(o.mesh.position, 0x94a3b8, 10, 0.85);
                    sim.score += 65;
                    worldGroup.remove(o.mesh);
                    obstacles.splice(oi, 1);
                  }
                  break;
                }
              }
            }
          } else {
            // Enemy projectile vs Player Ship
            if (
              Math.abs(p.mesh.position.z) < 1.8 &&
              Math.hypot(p.mesh.position.x - sim.shipX, p.mesh.position.y - sim.shipY) < p.radius + 1.25
            ) {
              applyPlayerDamage(p.damage);
              hit = true;
            }
          }

          if (hit || p.life <= 0 || p.mesh.position.z < -190 || p.mesh.position.z > 20) {
            worldGroup.remove(p.mesh);
            projectiles.splice(i, 1);
          }
        }

        // Update Collectibles (Magnetic Pull + Pickup)
        const magnetRange = 9.5 * magnetBoostBonus;
        for (let i = collectibles.length - 1; i >= 0; i--) {
          const c = collectibles[i];
          c.mesh.position.z += activeSpeed * (c.kind === 'probe' ? 0.8 : 1) * dt;
          c.mesh.rotation.y += dt * 2.4;
          c.mesh.traverse((child) => {
            if (child.userData.spinAxis === 'y') child.rotation.y += dt * 2.5;
            if (child.userData.spinAxis === 'x') child.rotation.x += dt * 2.5;
          });

          const dx = sim.shipX - c.mesh.position.x;
          const dy = sim.shipY - c.mesh.position.y;
          const dz = -c.mesh.position.z;
          const dist = Math.hypot(dx, dy, dz);

          if (c.kind !== 'probe' && dist < magnetRange && dist > 0.1) {
            c.mesh.position.x += (dx / dist) * 32 * dt;
            c.mesh.position.y += (dy / dist) * 32 * dt;
            c.mesh.position.z += (dz / dist) * 32 * dt;
          }

          if (dist < c.radius + 1.8) {
            if (c.kind === 'starlight') {
              sim.levelStarlight += 12;
              sim.score += 60;
              ambientAudio.playCollectStarlight();
              spawnExplosion(c.mesh.position, 0xfde68a, 7, 0.6);
            } else if (c.kind === 'shield') {
              sim.shield = Math.min(sim.maxShield, sim.shield + 35);
              sim.hull = Math.min(sim.maxHull, sim.hull + 15);
              ambientAudio.playCollectStarlight();
              spawnExplosion(c.mesh.position, 0x34d399, 8, 0.7);
            } else if (c.kind === 'probe') {
              ambientAudio.playTriviaResult(true);
              spawnExplosion(c.mesh.position, 0x38bdf8, 16, 1.1);
              propsRef.current.onTriggerTrivia('probe');
            }
            worldGroup.remove(c.mesh);
            collectibles.splice(i, 1);
            continue;
          }

          if (c.mesh.position.z > 20) {
            worldGroup.remove(c.mesh);
            collectibles.splice(i, 1);
          }
        }

        // Update 3D Explosion Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          const mat = pt.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, pt.life / pt.maxLife);
          if (pt.life <= 0) {
            worldGroup.remove(pt.mesh);
            mat.dispose();
            particles.splice(i, 1);
          }
        }

        // Throttled HUD updates
        sim.hudAccum += dt;
        if (sim.hudAccum >= 0.065) {
          sim.hudAccum = 0;
          propsRef.current.onHudUpdate({
            hull: Math.ceil(sim.hull),
            maxHull: sim.maxHull,
            shield: Math.ceil(sim.shield),
            maxShield: sim.maxShield,
            boostCharge: Math.floor(sim.boostCharge),
            speedUnits: Math.round(activeSpeed * 12),
            progress,
            distance: Math.floor(sim.distance),
            distanceGoal: level.distanceGoal,
            levelStarlight: sim.levelStarlight,
            score: Math.floor(sim.score),
            enemiesDestroyed: sim.enemiesDestroyed,
            nearBlackHole,
            meteorWarning,
          });
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="fixed inset-0 h-full w-full touch-none select-none" />;
};
