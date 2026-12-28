import * as THREE from '../vendor/three.module.min.js';
import {
  FLAVOR_CONFIGS,
  createStudioEnvironmentTexture,
  createCondensationMaps,
  createFlavorLabelTexture,
  createBubbleSpriteTexture
} from './textures.js';

/**
 * Procedural 3D Sleek 330ml Can & Physics Particle Stage
 * Includes:
 * - Precision LatheGeometry Sleek 330ml Can Body + Brushed Aluminum Top/Bottom + Articulated Pull-Tab
 * - 280 Instanced 3D Condensation Water Droplets (including gravity-sliding beads)
 * - 320 Ambient Carbonation Bubbles + 220 Pressurized Rim Spray & Cold Mist Particles
 * - Unified Camera & Transform Choreographer across Prologue, Act I, and Act II Sandbox
 */

export class CocaColaStage3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.currentFlavor = 'classic';
    this.isOpened = false;

    // Transform & interaction states
    this.scrollProgress = 0;       // 0..1 across full document after Prologue
    this.targetScrollProgress = 0;
    this.openTransition = 0;       // 0 = macro Prologue close-up, 1 = unlocked hero stage
    this.targetOpenTransition = 0;

    this.pullTabAngle = 0;         // 0..0.68 rad
    this.targetPullTabAngle = 0;
    this.tearFlapAngle = 0;
    this.targetTearFlapAngle = 0;

    // User pointer & sandbox rotation inertia
    this.pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.sandboxRot = { x: 0, y: 0, vx: 0, vy: 0 };
    this.flavorSpinOffset = 0;
    this.flavorSpinVel = 0;

    // Spring shake physics
    this.shakeTime = 0;
    this.shakeIntensity = 0;

    this.clock = new THREE.Clock();
    this.flavorTextures = {};
    this._dummy = new THREE.Object3D();

    this._initRendererAndScene();
    this._initLights();
    this._buildSleekCan();
    this._buildCondensationDroplets();
    this._buildBubbleSystems();
    this._bindResize();
  }

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.scene = new THREE.Scene();
    this.studioEnv = createStudioEnvironmentTexture(this.renderer);
    this.scene.environment = this.studioEnv;

    this.camera = new THREE.PerspectiveCamera(
      36,
      window.innerWidth / window.innerHeight,
      0.1,
      50
    );
    this.camera.position.set(0, 2.35, 2.15);
    this.camera.lookAt(0, 1.82, 0.12);
  }

  _initLights() {
    const cfg = FLAVOR_CONFIGS[this.currentFlavor];

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.42);
    this.scene.add(this.ambientLight);

    // Crisp studio key spotlight
    this.keyLight = new THREE.DirectionalLight(0xfff7f4, 2.45);
    this.keyLight.position.set(3.6, 4.8, 4.5);
    this.scene.add(this.keyLight);

    // Flavor-reactive dramatic rim light (left back)
    this.rimLightA = new THREE.SpotLight(cfg.rimLightA, 16, 16, Math.PI * 0.34, 0.65, 1.4);
    this.rimLightA.position.set(-3.8, 2.2, -2.4);
    this.scene.add(this.rimLightA);

    // Ice highlight rim light (right)
    this.rimLightB = new THREE.SpotLight(cfg.rimLightB, 11, 16, Math.PI * 0.32, 0.7, 1.4);
    this.rimLightB.position.set(3.9, -1.2, 1.8);
    this.scene.add(this.rimLightB);

    // Top macro pull-tab highlighter
    this.topMacroLight = new THREE.PointLight(0xe6f7ff, 3.2, 7);
    this.topMacroLight.position.set(0.5, 3.6, 1.6);
    this.scene.add(this.topMacroLight);
  }

  _buildSleekCan() {
    this.canRoot = new THREE.Group();
    this.scene.add(this.canRoot);

    this.canGroup = new THREE.Group();
    this.canRoot.add(this.canGroup);

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    Object.keys(FLAVOR_CONFIGS).forEach((k) => {
      this.flavorTextures[k] = createFlavorLabelTexture(k, maxAniso);
    });
    const { bumpMap } = createCondensationMaps();

    // Sleek 330ml Can Dimensions: radius = 0.94, total height ~ 3.76 (-1.88 to +1.88)
    // 1. Printed Body Lathe Profile (-1.70 to +1.64)
    const bodyPoints = [
      new THREE.Vector2(0.77, -1.72),
      new THREE.Vector2(0.86, -1.62),
      new THREE.Vector2(0.925, -1.48),
      new THREE.Vector2(0.94, -1.32),
      new THREE.Vector2(0.94, 1.24),
      new THREE.Vector2(0.925, 1.38),
      new THREE.Vector2(0.85, 1.54),
      new THREE.Vector2(0.77, 1.68)
    ];
    const bodyGeo = new THREE.LatheGeometry(bodyPoints, 96);

    // Remap V cleanly by vertical Y so label never distorts along curves
    const pos = bodyGeo.attributes.position;
    const uv = bodyGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const vNorm = THREE.MathUtils.clamp((y - -1.72) / (1.68 - -1.72), 0, 1);
      uv.setY(i, vNorm);
    }
    uv.needsUpdate = true;

    const cfg = FLAVOR_CONFIGS[this.currentFlavor];
    this.bodyMaterial = new THREE.MeshPhysicalMaterial({
      map: this.flavorTextures[this.currentFlavor],
      bumpMap,
      bumpScale: 0.014,
      metalness: cfg.metalness,
      roughness: cfg.roughness,
      clearcoat: cfg.clearcoat,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.35
    });

    this.bodyMesh = new THREE.Mesh(bodyGeo, this.bodyMaterial);
    // Align u = 0.5 (phi = PI -> local -Z) directly to +Z facing the camera
    this.bodyMesh.rotation.y = Math.PI;
    this.canGroup.add(this.bodyMesh);

    // Shared bare brushed aluminum material for top seaming rim, lid, pull-tab & base chime
    this.aluminumMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe3e8ef,
      metalness: 0.96,
      roughness: 0.17,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.55
    });

    // 2. Top Rolled Seaming Rim & Recessed Lid Deck
    const lidPoints = [
      new THREE.Vector2(0.77, 1.68),
      new THREE.Vector2(0.795, 1.75),
      new THREE.Vector2(0.78, 1.80),
      new THREE.Vector2(0.735, 1.80),
      new THREE.Vector2(0.705, 1.71),
      new THREE.Vector2(0.0, 1.71)
    ];
    const lidGeo = new THREE.LatheGeometry(lidPoints, 80);
    const lidMesh = new THREE.Mesh(lidGeo, this.aluminumMaterial);
    this.canGroup.add(lidMesh);

    // 3. Dark Aperture & Articulated Scored Tear Flap on Top Lid (+Z front side of lid)
    const apertureShape = new THREE.Shape();
    apertureShape.absellipse(0, 0, 0.20, 0.25, 0, Math.PI * 2, false, 0);
    const apertureGeo = new THREE.ShapeGeometry(apertureShape, 32);

    const darkColaHoleMat = new THREE.MeshStandardMaterial({
      color: 0x090304,
      roughness: 0.22,
      metalness: 0.1
    });
    const apertureHole = new THREE.Mesh(apertureGeo, darkColaHoleMat);
    apertureHole.rotation.x = -Math.PI / 2;
    apertureHole.position.set(0, 1.713, 0.30);
    this.canGroup.add(apertureHole);

    // Tear flap lid piece that hinges downward into the dark cola opening when cracked!
    this.tearFlapPivot = new THREE.Group();
    this.tearFlapPivot.position.set(0, 1.716, 0.10);
    const flapMesh = new THREE.Mesh(apertureGeo, this.aluminumMaterial);
    flapMesh.rotation.x = -Math.PI / 2;
    flapMesh.position.set(0, 0, 0.20);
    this.tearFlapPivot.add(flapMesh);
    this.canGroup.add(this.tearFlapPivot);

    // 4. Sculpted Smooth 3D Metallic Pull-Tab Ring + Struts + Center Rivet
    const rivetGeo = new THREE.CylinderGeometry(0.056, 0.064, 0.036, 32);
    const rivetMesh = new THREE.Mesh(rivetGeo, this.aluminumMaterial);
    rivetMesh.position.set(0, 1.728, 0.0);
    this.canGroup.add(rivetMesh);

    this.pullTabPivot = new THREE.Group();
    this.pullTabPivot.position.set(0, 1.732, 0.0);

    // Back pierced finger pull-ring (smooth elliptical torus lying flat on lid)
    const fingerRingGeo = new THREE.TorusGeometry(0.145, 0.028, 24, 56);
    const fingerRingMesh = new THREE.Mesh(fingerRingGeo, this.aluminumMaterial);
    fingerRingMesh.rotation.x = Math.PI / 2;
    fingerRingMesh.scale.set(0.94, 1.16, 0.62);
    fingerRingMesh.position.set(0, 0.012, -0.24);
    this.pullTabPivot.add(fingerRingMesh);

    // Front pressing nose loop over the scored tear-panel (+Z side)
    const noseLoopGeo = new THREE.TorusGeometry(0.095, 0.025, 22, 44);
    const noseLoopMesh = new THREE.Mesh(noseLoopGeo, this.aluminumMaterial);
    noseLoopMesh.rotation.x = Math.PI / 2;
    noseLoopMesh.scale.set(0.95, 1.05, 0.58);
    noseLoopMesh.position.set(0, 0.012, 0.105);
    this.pullTabPivot.add(noseLoopMesh);

    // Central stamped aluminum collar around the rivet bridging ring & nose
    const bridgeGeo = new THREE.CylinderGeometry(0.115, 0.12, 0.022, 36);
    const bridgeMesh = new THREE.Mesh(bridgeGeo, this.aluminumMaterial);
    bridgeMesh.scale.set(0.92, 1, 0.78);
    bridgeMesh.position.set(0, 0.011, -0.02);
    this.pullTabPivot.add(bridgeMesh);

    this.canGroup.add(this.pullTabPivot);

    // 5. Bottom Concave Aluminum Chime Base
    const basePoints = [
      new THREE.Vector2(0.0, -1.66),
      new THREE.Vector2(0.56, -1.69),
      new THREE.Vector2(0.71, -1.84),
      new THREE.Vector2(0.745, -1.84),
      new THREE.Vector2(0.77, -1.72)
    ];
    const baseGeo = new THREE.LatheGeometry(basePoints, 72);
    const baseMesh = new THREE.Mesh(baseGeo, this.aluminumMaterial);
    this.canGroup.add(baseMesh);
  }

  _buildCondensationDroplets() {
    const count = 270;
    const dropGeo = new THREE.SphereGeometry(1, 14, 12);
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.04,
      roughness: 0.05,
      transmission: 0.9,
      ior: 1.333,
      thickness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.8
    });

    this.dropletsMesh = new THREE.InstancedMesh(dropGeo, dropMat, count);
    this.dropletData = [];

    for (let i = 0; i < count; i++) {
      const isSlider = i < 42; // 42 gravity-sliding larger water beads
      const theta = Math.random() * Math.PI * 2;
      const y = -1.35 + Math.random() * 2.68;
      const scale = isSlider
        ? 0.024 + Math.random() * 0.018
        : 0.01 + Math.pow(Math.random(), 2.0) * 0.022;
      const speed = isSlider ? 0.055 + Math.random() * 0.14 : 0;

      this.dropletData.push({
        theta,
        y,
        scale,
        speed,
        isSlider,
        wobblePhase: Math.random() * Math.PI * 2
      });
    }

    this._updateDropletInstances(0);
    this.canGroup.add(this.dropletsMesh);
  }

  _radiusAtY(y) {
    if (y > 1.24) {
      const t = THREE.MathUtils.clamp((y - 1.24) / (1.68 - 1.24), 0, 1);
      return THREE.MathUtils.lerp(0.94, 0.775, t * t * (3 - 2 * t));
    }
    if (y < -1.32) {
      const t = THREE.MathUtils.clamp((-1.32 - y) / (-1.32 - -1.72), 0, 1);
      return THREE.MathUtils.lerp(0.94, 0.775, t * t * (3 - 2 * t));
    }
    return 0.94;
  }

  _updateDropletInstances(dt) {
    const dummy = this._dummy;
    for (let i = 0; i < this.dropletData.length; i++) {
      const d = this.dropletData[i];
      if (d.isSlider && dt > 0) {
        const shakeBoost = 1 + this.shakeIntensity * 8;
        d.y -= d.speed * shakeBoost * dt;
        d.theta += Math.sin(d.y * 5 + d.wobblePhase) * 0.05 * dt;
        if (d.y < -1.48) {
          d.y = 1.38 + Math.random() * 0.18;
          d.theta = Math.random() * Math.PI * 2;
        }
      }

      const r = this._radiusAtY(d.y) + d.scale * 0.32;
      const x = Math.cos(d.theta) * r;
      const z = Math.sin(d.theta) * r;

      dummy.position.set(x, d.y, z);
      dummy.lookAt(x * 2, d.y, z * 2);
      // Flatten slightly against can wall & elongate sliding drops along gravity
      const stretchY = d.isSlider ? d.scale * 1.35 : d.scale * 1.06;
      dummy.scale.set(d.scale, stretchY, d.scale * 0.58);
      dummy.updateMatrix();
      this.dropletsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.dropletsMesh.instanceMatrix.needsUpdate = true;
  }

  _buildBubbleSystems() {
    const sprite = createBubbleSpriteTexture();
    const cfg = FLAVOR_CONFIGS[this.currentFlavor];

    // 1. Ambient Rising Effervescent Carbonation Bubbles (320 particles)
    this.ambientCount = 320;
    const ambPositions = new Float32Array(this.ambientCount * 3);
    const ambColors = new Float32Array(this.ambientCount * 3);
    this.ambientMeta = [];

    const colA = new THREE.Color(cfg.bubbleColorA);
    const colB = new THREE.Color(cfg.bubbleColorB);

    for (let i = 0; i < this.ambientCount; i++) {
      const radius = 1.05 + Math.random() * 3.8;
      const angle = Math.random() * Math.PI * 2;
      const y = -3.6 + Math.random() * 7.2;

      ambPositions[i * 3] = Math.cos(angle) * radius;
      ambPositions[i * 3 + 1] = y;
      ambPositions[i * 3 + 2] = Math.sin(angle) * radius - 0.5;

      const mixCol = colA.clone().lerp(colB, Math.random());
      ambColors[i * 3] = mixCol.r;
      ambColors[i * 3 + 1] = mixCol.g;
      ambColors[i * 3 + 2] = mixCol.b;

      this.ambientMeta.push({
        radius,
        angle,
        speedY: 0.35 + Math.random() * 0.95,
        swirlSpeed: (Math.random() - 0.5) * 0.45,
        colorMix: Math.random()
      });
    }

    const ambGeo = new THREE.BufferGeometry();
    ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPositions, 3));
    ambGeo.setAttribute('color', new THREE.BufferAttribute(ambColors, 3));

    this.ambientBubbleMat = new THREE.PointsMaterial({
      size: 0.085,
      map: sprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.ambientBubbles = new THREE.Points(ambGeo, this.ambientBubbleMat);
    this.scene.add(this.ambientBubbles);

    // 2. Pressurized Rim Burst & Cold Vapor System (anchored to can mouth!)
    this.burstCount = 240;
    const burstPos = new Float32Array(this.burstCount * 3);
    this.burstParticles = [];

    for (let i = 0; i < this.burstCount; i++) {
      burstPos[i * 3] = 0;
      burstPos[i * 3 + 1] = 1.75;
      burstPos[i * 3 + 2] = 0.25;
      this.burstParticles.push({
        x: 0,
        y: 1.75,
        z: 0.25,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1
      });
    }

    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));

    this.burstMat = new THREE.PointsMaterial({
      size: 0.072,
      map: sprite,
      color: 0xfff5ee,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.burstPoints = new THREE.Points(burstGeo, this.burstMat);
    this.canGroup.add(this.burstPoints);
  }

  /**
   * Triggers the Prologue Pull-Tab Crack animation & pressurized CO2 fizz eruption!
   */
  triggerOpenCan() {
    if (this.isOpened) return;
    this.isOpened = true;
    // Positive X-rotation lifts back finger-ring (-Z) UP into the air & presses front nose (+Z) down
    this.targetPullTabAngle = 0.62;
    this.targetTearFlapAngle = 0.62;
    this.emitRimFizzBurst(1.35);

    // Hold macro view briefly for 420ms so user sees the tab crack & mist erupt, then glide out
    window.setTimeout(() => {
      this.targetOpenTransition = 1;
    }, 420);
  }

  /**
   * Emits pressurized carbonation spray & frosty mist from the top opening.
   */
  emitRimFizzBurst(power = 1.0) {
    for (let i = 0; i < this.burstParticles.length; i++) {
      const p = this.burstParticles[i];
      const spread = 0.22 + Math.random() * 0.65 * power;
      const theta = Math.random() * Math.PI * 2;
      p.x = (Math.random() - 0.5) * 0.14;
      p.y = 1.74;
      p.z = 0.28 + (Math.random() - 0.5) * 0.14;
      p.vx = Math.cos(theta) * spread;
      p.vy = (1.35 + Math.random() * 2.8) * power;
      p.vz = Math.sin(theta) * spread + 0.25 * power;
      p.life = 0.001;
      p.maxLife = 0.55 + Math.random() * 0.95;
    }
  }

  /**
   * Switches between Classic Red, Zero Sugar Black, and Diet Silver with 360° spin & lighting shift.
   */
  setFlavor(flavorKey) {
    if (!FLAVOR_CONFIGS[flavorKey] || flavorKey === this.currentFlavor) return;
    this.currentFlavor = flavorKey;
    const cfg = FLAVOR_CONFIGS[flavorKey];

    // Add crisp 360-degree kinetic spin impulse
    this.flavorSpinVel += Math.PI * 2.35;

    // Swap texture & update PBR metallic characteristics
    this.bodyMaterial.map = this.flavorTextures[flavorKey];
    this.bodyMaterial.metalness = cfg.metalness;
    this.bodyMaterial.roughness = cfg.roughness;
    this.bodyMaterial.clearcoat = cfg.clearcoat;
    this.bodyMaterial.needsUpdate = true;

    // Update rim spotlights & ambient particle colors
    this.rimLightA.color.setHex(cfg.rimLightA);
    this.rimLightB.color.setHex(cfg.rimLightB);

    const colA = new THREE.Color(cfg.bubbleColorA);
    const colB = new THREE.Color(cfg.bubbleColorB);
    const colorAttr = this.ambientBubbles.geometry.attributes.color;
    for (let i = 0; i < this.ambientCount; i++) {
      const m = this.ambientMeta[i];
      const c = colA.clone().lerp(colB, m.colorMix);
      colorAttr.setXYZ(i, c.r, c.g, c.b);
    }
    colorAttr.needsUpdate = true;

    this.emitRimFizzBurst(0.75);
  }

  triggerShake() {
    this.shakeIntensity = 1.0;
    this.shakeTime = 0;
    this.emitRimFizzBurst(1.45);
  }

  resetSandboxView() {
    this.sandboxRot.vx = 0;
    this.sandboxRot.vy = 0;
    this.sandboxRot.x = 0;
    this.sandboxRot.y = 0;
    this.flavorSpinVel += Math.PI * 1.1;
  }

  addSandboxDrag(dx, dy) {
    this.sandboxRot.vy += dx * 0.0085;
    this.sandboxRot.vx += dy * 0.0065;
  }

  setPointerNormalized(nx, ny) {
    this.pointer.targetX = nx;
    this.pointer.targetY = ny;
  }

  setScrollProgress(p) {
    this.targetScrollProgress = THREE.MathUtils.clamp(p, 0, 1);
  }

  _bindResize() {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
  }

  update() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // 1. Smooth damping on scroll, Prologue unlock, pointer, and pull-tab hinge
    this.scrollProgress = THREE.MathUtils.lerp(this.scrollProgress, this.targetScrollProgress, 0.085);
    this.openTransition = THREE.MathUtils.lerp(this.openTransition, this.targetOpenTransition, 0.055);
    this.pullTabAngle = THREE.MathUtils.lerp(this.pullTabAngle, this.targetPullTabAngle, 0.16);
    this.tearFlapAngle = THREE.MathUtils.lerp(this.tearFlapAngle, this.targetTearFlapAngle, 0.14);

    // Return pull-tab halfway down gently after levering open (authentic real-can behavior)
    if (this.isOpened && Math.abs(this.pullTabAngle - this.targetPullTabAngle) < 0.04 && this.targetPullTabAngle > 0.5) {
      this.targetPullTabAngle = 0.34;
    }

    this.pullTabPivot.rotation.x = this.pullTabAngle;
    this.tearFlapPivot.rotation.x = this.tearFlapAngle;

    this.pointer.x = THREE.MathUtils.lerp(this.pointer.x, this.pointer.targetX, 0.07);
    this.pointer.y = THREE.MathUtils.lerp(this.pointer.y, this.pointer.targetY, 0.07);

    // 2. Three-Act Camera & Can Choreography Spline
    const isMobile = window.innerWidth < 820;
    const s = this.scrollProgress;

    // Prologue Macro Camera Pose (focused tightly on frosted top pull-tab ring)
    const macroCamPos = new THREE.Vector3(0.24, 2.58, 1.54);
    const macroLookAt = new THREE.Vector3(0.0, 1.73, -0.04);

    // Post-unlock Hero -> Act I Micro-Chill -> Act II Free Sandbox poses
    const storyCamPos = new THREE.Vector3();
    const storyLookAt = new THREE.Vector3();
    let storyCanX = 0;
    let storyCanY = 0;
    let storyRotX = 0;
    let storyRotY = 0;
    let storyRotZ = 0;

    if (s < 0.35) {
      // Full Sleek Can Hero -> Entering Act I Micro-Chill Macro Droplet Zoom
      const t = this._smoothstep(s / 0.35);
      storyCamPos.set(
        THREE.MathUtils.lerp(0, isMobile ? 0.12 : -0.48, t),
        THREE.MathUtils.lerp(0.12, 0.36, t),
        THREE.MathUtils.lerp(isMobile ? 8.6 : 7.25, isMobile ? 4.15 : 3.25, t)
      );
      storyLookAt.set(
        THREE.MathUtils.lerp(0, isMobile ? 0 : 0.35, t),
        THREE.MathUtils.lerp(0.02, 0.25, t),
        0
      );
      storyCanX = THREE.MathUtils.lerp(isMobile ? 0 : 1.38, isMobile ? 0.1 : 0.52, t);
      storyCanY = THREE.MathUtils.lerp(isMobile ? -0.15 : 0.05, 0, t);
      storyRotY = THREE.MathUtils.lerp(-0.14, 0.55, t);
      storyRotZ = THREE.MathUtils.lerp(0.07, -0.06, t);
      storyRotX = THREE.MathUtils.lerp(0.04, 0.12, t);
    } else if (s < 0.68) {
      // Act I Micro-Chill Wall Glide (sweeping along glistening 3D droplets & back telemetry)
      const t = this._smoothstep((s - 0.35) / 0.33);
      storyCamPos.set(
        THREE.MathUtils.lerp(isMobile ? 0.12 : -0.48, isMobile ? -0.1 : 0.45, t),
        THREE.MathUtils.lerp(0.36, -0.25, t),
        THREE.MathUtils.lerp(isMobile ? 4.15 : 3.25, isMobile ? 4.65 : 3.75, t)
      );
      storyLookAt.set(
        THREE.MathUtils.lerp(isMobile ? 0 : 0.35, isMobile ? 0 : -0.28, t),
        THREE.MathUtils.lerp(0.25, -0.12, t),
        0
      );
      storyCanX = THREE.MathUtils.lerp(isMobile ? 0.1 : 0.52, isMobile ? 0 : -0.78, t);
      storyRotY = THREE.MathUtils.lerp(0.55, Math.PI * 1.85, t);
      storyRotZ = THREE.MathUtils.lerp(-0.06, 0.12, t);
      storyRotX = THREE.MathUtils.lerp(0.12, -0.06, t);
    } else {
      // Act II: Full-Framed Center Stage Trinity Sandbox & Credits
      const t = this._smoothstep((s - 0.68) / 0.22);
      storyCamPos.set(
        THREE.MathUtils.lerp(isMobile ? -0.1 : 0.45, 0, t),
        THREE.MathUtils.lerp(-0.25, 0.15, t),
        THREE.MathUtils.lerp(isMobile ? 4.65 : 3.75, isMobile ? 9.2 : 8.1, t)
      );
      storyLookAt.set(
        THREE.MathUtils.lerp(isMobile ? 0 : -0.28, 0, t),
        THREE.MathUtils.lerp(-0.12, 0.1, t),
        0
      );
      storyCanX = THREE.MathUtils.lerp(isMobile ? 0 : -0.78, 0, t);
      storyCanY = THREE.MathUtils.lerp(0, isMobile ? 0.42 : 0.32, t);
      storyRotY = THREE.MathUtils.lerp(Math.PI * 1.85, Math.PI * 2.0, t);
      storyRotZ = THREE.MathUtils.lerp(0.12, 0.03, t);
      storyRotX = THREE.MathUtils.lerp(-0.06, 0.05, t);
    }

    // Blend between Prologue Macro Close-up and Story Stage
    const openEase = this._smoothstep(this.openTransition);
    const finalCamPos = macroCamPos.clone().lerp(storyCamPos, openEase);
    const finalLookAt = macroLookAt.clone().lerp(storyLookAt, openEase);

    // Subtle pointer camera parallax
    finalCamPos.x += this.pointer.x * 0.18 * openEase;
    finalCamPos.y += this.pointer.y * 0.14 * openEase;

    this.camera.position.copy(finalCamPos);
    this.camera.lookAt(finalLookAt);

    // 3. Sandbox Drag Inertia, Flavor Spin & Shake Physics
    this.sandboxRot.y += this.sandboxRot.vy;
    this.sandboxRot.x = THREE.MathUtils.clamp(this.sandboxRot.x + this.sandboxRot.vx, -0.75, 0.75);
    this.sandboxRot.vy *= 0.94;
    this.sandboxRot.vx *= 0.92;

    // Gently re-center user drag offset if user scrolls back up out of Sandbox into Act I
    if (s < 0.62) {
      this.sandboxRot.x *= 0.93;
      this.sandboxRot.y *= 0.95;
    }

    this.flavorSpinOffset += this.flavorSpinVel * dt;
    this.flavorSpinVel *= 0.88;

    let shakeOffsetX = 0;
    let shakeOffsetY = 0;
    let shakeRotZ = 0;
    if (this.shakeIntensity > 0.005) {
      this.shakeTime += dt * 46;
      shakeOffsetX = Math.sin(this.shakeTime * 1.3) * 0.11 * this.shakeIntensity;
      shakeOffsetY = Math.cos(this.shakeTime * 1.9) * 0.09 * this.shakeIntensity;
      shakeRotZ = Math.sin(this.shakeTime * 1.6) * 0.16 * this.shakeIntensity;
      this.shakeIntensity *= 0.91;
    }

    // Zero-gravity subtle float
    const floatY = Math.sin(elapsed * 1.65) * 0.055 * openEase;
    const floatRoll = Math.cos(elapsed * 1.15) * 0.018 * openEase;

    this.canRoot.position.set(
      storyCanX * openEase + shakeOffsetX,
      storyCanY * openEase + floatY + shakeOffsetY,
      0
    );

    this.canGroup.rotation.set(
      storyRotX * openEase + this.sandboxRot.x + this.pointer.y * 0.08 * openEase,
      storyRotY * openEase + this.sandboxRot.y + this.flavorSpinOffset + this.pointer.x * 0.14 * openEase,
      storyRotZ * openEase + floatRoll + shakeRotZ
    );

    // 4. Update 3D Sliding Water Droplets & Particle Systems
    this._updateDropletInstances(dt);
    this._updateBubbles(dt, elapsed);

    this.renderer.render(this.scene, this.camera);
  }

  _updateBubbles(dt, elapsed) {
    // Ambient rising bubbles
    const posAttr = this.ambientBubbles.geometry.attributes.position;
    const speedBoost = 1 + this.shakeIntensity * 3.5;

    for (let i = 0; i < this.ambientCount; i++) {
      const m = this.ambientMeta[i];
      let y = posAttr.getY(i) + m.speedY * speedBoost * dt;
      if (y > 3.7) y = -3.7;
      m.angle += m.swirlSpeed * dt;
      const x = Math.cos(m.angle + elapsed * 0.15) * m.radius;
      const z = Math.sin(m.angle + elapsed * 0.15) * m.radius - 0.5;
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;

    // Rim spray & continuous cold frost vapor after can is opened
    const bAttr = this.burstPoints.geometry.attributes.position;
    for (let i = 0; i < this.burstCount; i++) {
      const p = this.burstParticles[i];
      if (p.life > 0) {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vx *= 0.96;
        p.vz *= 0.96;
        p.vy -= 1.25 * dt; // soft buoyancy/gravity arc

        if (p.life >= p.maxLife) {
          p.life = 0;
        }
      } else if (this.isOpened && i < 55 && Math.random() < 0.08) {
        // Gentle continuous cold nitrogen/frost wisp rising from opened mouth
        p.x = (Math.random() - 0.5) * 0.15;
        p.y = 1.74;
        p.z = 0.28 + (Math.random() - 0.5) * 0.15;
        p.vx = (Math.random() - 0.5) * 0.18;
        p.vy = 0.32 + Math.random() * 0.45;
        p.vz = (Math.random() - 0.5) * 0.18;
        p.life = 0.001;
        p.maxLife = 0.8 + Math.random() * 0.9;
      }

      if (p.life > 0) {
        bAttr.setXYZ(i, p.x, p.y, p.z);
      } else {
        bAttr.setXYZ(i, 0, -999, 0); // hide inactive particles cleanly
      }
    }
    bAttr.needsUpdate = true;
  }

  _smoothstep(x) {
    const t = THREE.MathUtils.clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  }
}
