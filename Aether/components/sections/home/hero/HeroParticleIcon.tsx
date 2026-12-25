'use client';

import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import styles from './HeroParticleIcon.module.css';

const HERO_SVG_SRC = '/assets/images/hero/aether-icon.svg';
const SAMPLE_CANVAS_WIDTH = 750;
const SAMPLE_PADDING = 12;
const LATTICE_STEP = 4;
const ALPHA_THRESHOLD = 90;
const WORLD_WIDTH = 9;
const WORLD_OFFSET_Y = 0.2;
const FRAME_HEADROOM = 0.55;
const WORLD_DEPTH = 0.85;
const CAMERA_FOV = 48;
const CAMERA_MARGIN = 1.04;

const INTRO_DURATION = 2.8;
const INTRO_SCATTER_MIN = 2.4;
const INTRO_SCATTER_RADIUS = 6.8;

const BURST_DECAY_PER_SEC = 0.7;
const BURST_MAX_OFFSET = 3.5;
const BURST_DISTANCE_MIN = 0.2;
const BURST_DISTANCE_RANGE = 3.5;
const CLICK_HIT_RADIUS = 0.85;

const SPRING = 0.14;
const DAMPING = 0.55;
const REPULSION_RADIUS = 1.6;
const REPULSION_IMPULSE = 0.054;
const IDLE_AMPLITUDE_XY = 0.025;
const IDLE_AMPLITUDE_Z = 0.06;
const PARALLAX_RANGE = 0.3;
const PARALLAX_LERP = 0.06;
const DPR_CAP = 2;
const GLOW_SPRITE_SIZE = 64;
const BASE_POINT_SCALE = 32;
const CONFIG_LERP = 0.14;
const COLOR_LERP = 0.12;
const FADE_LERP = 0.14;

export type ParticleColorMode = 'solid' | 'gradient';

export interface ParticleConfig {
  density: number;
  size: number;
  repulsion: number;
  glow: number;
  colorMode: ParticleColorMode;
  customColor: string;
  gradientEnd: string;
  gradientAngle: number;
}

export const PARTICLE_LIMITS = {
  density: { min: 25, max: 100, step: 1 },
  size: { min: 0.5, max: 2, step: 0.05 },
  repulsion: { min: 0, max: 2.5, step: 0.1 },
  glow: { min: 0, max: 1, step: 0.05 },
  gradientAngle: { min: 0, max: 360, step: 1 },
} as const;

export const DEFAULT_PARTICLE_CONFIG: ParticleConfig = {
  density: 55,
  size: 1,
  repulsion: 1,
  glow: 0.45,
  colorMode: 'solid',
  customColor: '',
  gradientEnd: '',
  gradientAngle: 135,
};

const VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aBright;
  attribute vec2 aNormPos;

  uniform float uSizeScale;
  uniform float uGlow;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vBright;
  varying float vCoreRadius;
  varying vec2 vNormPos;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float corePx = aSize * uSizeScale * uPixelRatio * (${BASE_POINT_SCALE.toFixed(1)} / max(1.0, -mvPosition.z));
    float haloMultiplier = 1.0 + uGlow * mix(1.4, 3.2, aBright);
    float finalPx = max(1.5, corePx * haloMultiplier);

    gl_PointSize = finalPx;
    gl_Position = projectionMatrix * mvPosition;

    vAlpha = aAlpha;
    vBright = aBright;
    vCoreRadius = clamp(0.5 * (corePx / finalPx), 0.04, 0.5);
    vNormPos = aNormPos;
  }
`;

const FRAGMENT_SHADER = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uUseGradient;
  uniform float uGradientAngle;
  uniform float uGlow;
  uniform sampler2D uGlowTexture;

  varying float vAlpha;
  varying float vBright;
  varying float vCoreRadius;
  varying vec2 vNormPos;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;

    vec2 dir = vec2(cos(uGradientAngle), sin(uGradientAngle));
    float proj = clamp(dot(vNormPos - vec2(0.5), dir) + 0.5, 0.0, 1.0);
    vec3 color = mix(uColorA, uColorB, proj * uUseGradient);

    float coreEdge = max(0.03, vCoreRadius * 0.45);
    float core = 1.0 - smoothstep(max(0.0, vCoreRadius - coreEdge), vCoreRadius + coreEdge, dist);
    float sprite = texture2D(uGlowTexture, gl_PointCoord).a;
    float haloWeight = uGlow * mix(0.28, 0.92, vBright);
    float intensity = clamp(core * mix(0.85, 1.0, vBright) + sprite * haloWeight, 0.0, 1.0);

    gl_FragColor = vec4(color, intensity * vAlpha);
  }
`;

export function normalizeHex(input: string): string | null {
  const trimmed = input.trim();
  const match = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(trimmed);
  if (!match) return null;
  const raw = match[1].toUpperCase();
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
  }
  return `#${raw}`;
}

function hexToSrgbVec3(hex: string, target: THREE.Vector3): THREE.Vector3 {
  const normalized = normalizeHex(hex);
  if (!normalized) return target;
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;
  return target.set(r, g, b);
}

export function resolveTokenHex(
  token: '--color-text-primary' | '--color-accent-text' | '--color-atmosphere'
): string {
  if (typeof window === 'undefined') return '';
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const normalized = normalizeHex(value);
  if (normalized) return normalized;
  const fallback = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-text-primary')
    .trim();
  return normalizeHex(fallback) ?? '';
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const sprite = document.createElement('canvas');
  sprite.width = GLOW_SPRITE_SIZE;
  sprite.height = GLOW_SPRITE_SIZE;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const half = GLOW_SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.24, 'rgba(255, 255, 255, 0.5)');
    gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.1)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GLOW_SPRITE_SIZE, GLOW_SPRITE_SIZE);
  }
  const texture = new THREE.CanvasTexture(sprite);
  texture.needsUpdate = true;
  return texture;
}

interface SamplePoint {
  x: number;
  y: number;
  u: number;
  v: number;
}

function shuffleInPlace<T>(items: T[]): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
}

export function HeroParticleIcon({
  active = true,
  config = DEFAULT_PARTICLE_CONFIG,
  exitProgressRef,
  className,
  canvasClassName,
}: {
  active?: boolean;
  config?: ParticleConfig;
  exitProgressRef?: RefObject<number> | null;
  className?: string;
  canvasClassName?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const configRef = useRef<ParticleConfig>(config);
  const exitRef = useRef<RefObject<number> | null>(exitProgressRef ?? null);
  const activateRef = useRef<(() => void) | null>(null);
  const notifyConfigRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    exitRef.current = exitProgressRef ?? null;
  }, [exitProgressRef]);

  useEffect(() => {
    activeRef.current = active;
    if (active) activateRef.current?.();
  }, [active]);

  useEffect(() => {
    configRef.current = config;
    notifyConfigRef.current?.();
  }, [config]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let frame = 0;
    let running = false;
    let visible = true;
    let awake = true;

    const canvas = document.createElement('canvas');
    canvas.className = canvasClassName ?? styles.canvas;
    container.appendChild(canvas);

    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let glowTexture: THREE.CanvasTexture | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;

    let positions: Float32Array | null = null;
    let origins: Float32Array | null = null;
    let targets: Float32Array | null = null;
    let velocities: Float32Array | null = null;
    let burstOffsets: Float32Array | null = null;
    let alphas: Float32Array | null = null;
    let fades: Float32Array | null = null;
    let phases: Float32Array | null = null;
    let speeds: Float32Array | null = null;
    let minOpacities: Float32Array | null = null;
    let maxOpacities: Float32Array | null = null;
    let zBiases: Float32Array | null = null;
    let posAttr: THREE.BufferAttribute | null = null;
    let alphaAttr: THREE.BufferAttribute | null = null;

    let pointCount = 0;
    let planeHeight = 2;
    let cameraDistance = 7.2;
    let introStartedAt = 0;
    let lastFrameAt = 0;
    let ready = false;

    const currentColorA = new THREE.Vector3(1, 1, 1);
    const currentColorB = new THREE.Vector3(1, 1, 1);
    const targetColorA = new THREE.Vector3(1, 1, 1);
    const targetColorB = new THREE.Vector3(1, 1, 1);
    let currentUseGradient = 0;
    let currentAngleRad = (configRef.current.gradientAngle * Math.PI) / 180;
    let currentSizeScale = configRef.current.size;
    let currentGlow = configRef.current.glow;
    let currentDpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);

    const pointerWorld = { x: 9999, y: 9999 };
    const pointerNdc = { x: 0, y: 0 };
    const parallax = { x: 0, y: 0 };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const syncTargetColor = () => {
      const cfg = configRef.current;
      const startHex =
        normalizeHex(cfg.customColor) ?? resolveTokenHex('--color-text-primary');
      if (cfg.colorMode === 'gradient') {
        const endHex =
          normalizeHex(cfg.gradientEnd) ?? resolveTokenHex('--color-accent-text');
        hexToSrgbVec3(startHex, targetColorA);
        hexToSrgbVec3(endHex, targetColorB);
      } else {
        hexToSrgbVec3(startHex, targetColorA);
        targetColorB.copy(targetColorA);
      }
    };

    const syncCursorMeta = () => {
      if (!camera || reducedMotion || configRef.current.repulsion <= 0) {
        delete container.dataset.cursor;
        delete container.dataset.cursorRadius;
        return;
      }
      const halfHeightWorld = cameraDistance * Math.tan((CAMERA_FOV * Math.PI) / 360);
      if (halfHeightWorld <= 0 || canvas.clientHeight <= 0) return;
      const pxPerWorld = (canvas.clientHeight / 2) / halfHeightWorld;
      const radiusPx = Math.round(REPULSION_RADIUS * pxPerWorld);
      container.dataset.cursor = 'particle';
      container.dataset.cursorRadius = String(radiusPx);
    };

    const fitCamera = () => {
      if (!camera) return;
      const containerWidth = Math.max(1, container.clientWidth);
      const containerHeight = Math.max(1, container.clientHeight);
      const canvasWidth = Math.max(1, canvas.clientWidth);
      const canvasHeight = Math.max(1, canvas.clientHeight);
      camera.aspect = canvasWidth / canvasHeight;
      const half = Math.tan((CAMERA_FOV * Math.PI) / 360);
      const verticalExtent = planeHeight / 2 + Math.abs(WORLD_OFFSET_Y) + FRAME_HEADROOM;
      const horizontalExtent = WORLD_WIDTH / 2 + FRAME_HEADROOM;
      const distanceForHeight =
        (verticalExtent / half) * CAMERA_MARGIN * (canvasHeight / containerHeight);
      const distanceForWidth =
        ((horizontalExtent * canvasHeight) / (half * containerWidth)) * CAMERA_MARGIN;
      cameraDistance = Math.max(distanceForHeight, distanceForWidth);
      camera.updateProjectionMatrix();
    };

    const applyCameraPose = () => {
      if (!camera) return;
      camera.position.set(parallax.x, parallax.y, cameraDistance);
      camera.lookAt(0, 0, 0);
    };

    const unprojectPointer = (clientX: number, clientY: number): THREE.Vector3 | null => {
      if (!camera) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
      const vector = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
      const dir = vector.sub(camera.position).normalize();
      if (Math.abs(dir.z) < 0.0001) return null;
      const distance = -camera.position.z / dir.z;
      return camera.position.clone().add(dir.multiplyScalar(distance));
    };

    const isPointNearActiveParticle = (worldX: number, worldY: number): boolean => {
      if (!targets || !fades) return false;
      const hitRadiusSq = CLICK_HIT_RADIUS * CLICK_HIT_RADIUS;
      for (let i = 0; i < pointCount; i++) {
        if (fades[i] < 0.25) continue;
        const ix = i * 3;
        const dx = targets[ix] - worldX;
        const dy = targets[ix + 1] - worldY;
        if (dx * dx + dy * dy <= hitRadiusSq) return true;
      }
      return false;
    };

    const renderStaticSnapshot = () => {
      if (!renderer || !scene || !camera || !material) return;
      if (!positions || !targets || !alphas || !fades || !posAttr || !alphaAttr) return;
      syncTargetColor();
      currentColorA.copy(targetColorA);
      currentColorB.copy(targetColorB);
      currentUseGradient = configRef.current.colorMode === 'gradient' ? 1 : 0;
      currentAngleRad = (configRef.current.gradientAngle * Math.PI) / 180;
      currentSizeScale = configRef.current.size;
      currentGlow = configRef.current.glow;

      material.uniforms.uColorA.value.copy(currentColorA);
      material.uniforms.uColorB.value.copy(currentColorB);
      material.uniforms.uUseGradient.value = currentUseGradient;
      material.uniforms.uGradientAngle.value = currentAngleRad;
      material.uniforms.uSizeScale.value = currentSizeScale;
      material.uniforms.uGlow.value = currentGlow;

      const clampedDensity = Math.max(
        PARTICLE_LIMITS.density.min,
        Math.min(PARTICLE_LIMITS.density.max, configRef.current.density)
      );
      const activeCount = Math.max(1, Math.round((pointCount * clampedDensity) / 100));
      for (let i = 0; i < pointCount; i++) {
        const visibleFactor = i < activeCount ? 1 : 0;
        fades[i] = visibleFactor;
        alphas[i] = visibleFactor * (maxOpacities ? maxOpacities[i] : 0.9);
      }
      positions.set(targets);
      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    const resize = () => {
      if (!renderer || !camera || !scene) return;
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      currentDpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      renderer.setPixelRatio(currentDpr);
      renderer.setSize(width, height, false);
      if (material) material.uniforms.uPixelRatio.value = currentDpr;
      fitCamera();
      syncCursorMeta();
      applyCameraPose();
      if (reducedMotion) renderStaticSnapshot();
    };

    const buildPoints = (image: HTMLImageElement) => {
      if (!scene) return;
      const srcW = Math.max(1, image.naturalWidth);
      const srcH = Math.max(1, image.naturalHeight);
      const offW = SAMPLE_CANVAS_WIDTH;
      const offH = Math.max(1, Math.round((offW * srcH) / srcW));
      const off = document.createElement('canvas');
      off.width = offW;
      off.height = offH;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const scale = Math.min(
        (offW - SAMPLE_PADDING * 2) / srcW,
        (offH - SAMPLE_PADDING * 2) / srcH
      );
      const drawW = srcW * scale;
      const drawH = srcH * scale;
      ctx.drawImage(image, (offW - drawW) / 2, (offH - drawH) / 2, drawW, drawH);
      const pixels = ctx.getImageData(0, 0, offW, offH).data;

      const isSolid = (x: number, y: number): boolean => {
        if (x < 0 || y < 0 || x >= offW || y >= offH) return false;
        return pixels[(y * offW + x) * 4 + 3] > ALPHA_THRESHOLD;
      };

      const corners: SamplePoint[] = [];
      const edges: SamplePoint[] = [];
      const interior: SamplePoint[] = [];

      let minX = offW;
      let maxX = 0;
      let minY = offH;
      let maxY = 0;

      for (let y = 0; y < offH; y += LATTICE_STEP) {
        for (let x = 0; x < offW; x += LATTICE_STEP) {
          if (!isSolid(x, y)) continue;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }

      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);

      for (let y = 0; y < offH; y += LATTICE_STEP) {
        for (let x = 0; x < offW; x += LATTICE_STEP) {
          if (!isSolid(x, y)) continue;
          let emptyNeighbors = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              if (!isSolid(x + dx * LATTICE_STEP, y + dy * LATTICE_STEP)) {
                emptyNeighbors++;
              }
            }
          }
          const point: SamplePoint = {
            x: (x / offW - 0.5) * WORLD_WIDTH,
            y: -(y / offH - 0.5) * (WORLD_WIDTH * (offH / offW)) + WORLD_OFFSET_Y,
            u: (x - minX) / spanX,
            v: 1 - (y - minY) / spanY,
          };
          if (emptyNeighbors >= 4) corners.push(point);
          else if (emptyNeighbors >= 1) edges.push(point);
          else interior.push(point);
        }
      }

      if (!corners.length && !edges.length && !interior.length) return;
      shuffleInPlace(corners);
      shuffleInPlace(edges);
      shuffleInPlace(interior);
      const ordered = corners.concat(edges, interior);

      planeHeight = WORLD_WIDTH * (offH / offW);
      pointCount = ordered.length;

      positions = new Float32Array(pointCount * 3);
      origins = new Float32Array(pointCount * 3);
      targets = new Float32Array(pointCount * 3);
      velocities = new Float32Array(pointCount * 3);
      burstOffsets = new Float32Array(pointCount * 3);
      alphas = new Float32Array(pointCount);
      fades = new Float32Array(pointCount);
      phases = new Float32Array(pointCount);
      speeds = new Float32Array(pointCount);
      minOpacities = new Float32Array(pointCount);
      maxOpacities = new Float32Array(pointCount);
      zBiases = new Float32Array(pointCount);
      const sizes = new Float32Array(pointCount);
      const brights = new Float32Array(pointCount);
      const normPos = new Float32Array(pointCount * 2);

      const initialActiveCount = Math.max(
        1,
        Math.round((pointCount * configRef.current.density) / 100)
      );

      for (let i = 0; i < pointCount; i++) {
        const pt = ordered[i];
        const base = i * 3;
        const uvBase = i * 2;
        const angle = Math.random() * Math.PI * 2;
        const radius = INTRO_SCATTER_MIN + Math.random() * INTRO_SCATTER_RADIUS;
        const tz = (Math.random() - 0.5) * WORLD_DEPTH;

        normPos[uvBase] = pt.u;
        normPos[uvBase + 1] = pt.v;

        targets[base] = pt.x;
        targets[base + 1] = pt.y;
        targets[base + 2] = tz;
        origins[base] = pt.x + Math.cos(angle) * radius;
        origins[base + 1] = pt.y + Math.sin(angle) * radius * 0.78;
        origins[base + 2] = tz + (Math.random() - 0.5) * WORLD_DEPTH * 7;
        positions[base] = origins[base];
        positions[base + 1] = origins[base + 1];
        positions[base + 2] = origins[base + 2];

        const roll = Math.random();
        if (roll >= 0.95) {
          brights[i] = 1;
          sizes[i] = 1.65 + Math.random() * 0.55;
          minOpacities[i] = 0.55 + Math.random() * 0.15;
          maxOpacities[i] = 0.95 + Math.random() * 0.05;
        } else if (roll >= 0.72) {
          brights[i] = 0.35;
          sizes[i] = 0.95 + Math.random() * 0.35;
          minOpacities[i] = 0.4 + Math.random() * 0.12;
          maxOpacities[i] = 0.8 + Math.random() * 0.15;
        } else {
          brights[i] = 0;
          sizes[i] = 0.55 + Math.random() * 0.3;
          minOpacities[i] = 0.35 + Math.random() * 0.1;
          maxOpacities[i] = 0.68 + Math.random() * 0.18;
        }

        const periodSeconds = 1.5 + Math.random() * 3.5;
        speeds[i] = (Math.PI * 2) / periodSeconds;
        phases[i] = Math.random() * Math.PI * 2;
        zBiases[i] = Math.random() * 2 - 1;
        fades[i] = i < initialActiveCount ? 1 : 0;
        alphas[i] = fades[i] * maxOpacities[i];
      }

      geometry = new THREE.BufferGeometry();
      posAttr = new THREE.BufferAttribute(positions, 3);
      alphaAttr = new THREE.BufferAttribute(alphas, 1);
      geometry.setAttribute('position', posAttr);
      geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geometry.setAttribute('aAlpha', alphaAttr);
      geometry.setAttribute('aBright', new THREE.BufferAttribute(brights, 1));
      geometry.setAttribute('aNormPos', new THREE.BufferAttribute(normPos, 2));

      glowTexture = createGlowSpriteTexture();
      syncTargetColor();
      currentColorA.copy(targetColorA);
      currentColorB.copy(targetColorB);
      currentUseGradient = configRef.current.colorMode === 'gradient' ? 1 : 0;
      currentAngleRad = (configRef.current.gradientAngle * Math.PI) / 180;

      material = new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: currentColorA.clone() },
          uColorB: { value: currentColorB.clone() },
          uUseGradient: { value: currentUseGradient },
          uGradientAngle: { value: currentAngleRad },
          uSizeScale: { value: currentSizeScale },
          uGlow: { value: currentGlow },
          uPixelRatio: { value: currentDpr },
          uGlowTexture: { value: glowTexture },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      scene.add(new THREE.Points(geometry, material));
    };

    const tick = (now: number) => {
      frame = 0;
      if (!renderer || !scene || !camera || !material) return;
      if (
        !positions ||
        !origins ||
        !targets ||
        !velocities ||
        !burstOffsets ||
        !alphas ||
        !fades ||
        !phases ||
        !speeds ||
        !minOpacities ||
        !maxOpacities ||
        !zBiases ||
        !posAttr ||
        !alphaAttr
      ) {
        return;
      }

      syncTargetColor();
      currentColorA.lerp(targetColorA, COLOR_LERP);
      currentColorB.lerp(targetColorB, COLOR_LERP);
      const targetUseGradient = configRef.current.colorMode === 'gradient' ? 1 : 0;
      currentUseGradient += (targetUseGradient - currentUseGradient) * CONFIG_LERP;
      const targetAngleRad = (configRef.current.gradientAngle * Math.PI) / 180;
      currentAngleRad += (targetAngleRad - currentAngleRad) * CONFIG_LERP;
      currentSizeScale += (configRef.current.size - currentSizeScale) * CONFIG_LERP;
      currentGlow += (configRef.current.glow - currentGlow) * CONFIG_LERP;

      material.uniforms.uColorA.value.copy(currentColorA);
      material.uniforms.uColorB.value.copy(currentColorB);
      material.uniforms.uUseGradient.value = currentUseGradient;
      material.uniforms.uGradientAngle.value = currentAngleRad;
      material.uniforms.uSizeScale.value = currentSizeScale;
      material.uniforms.uGlow.value = currentGlow;

      const clampedDensity = Math.max(
        PARTICLE_LIMITS.density.min,
        Math.min(PARTICLE_LIMITS.density.max, configRef.current.density)
      );
      const activeCount = Math.max(1, Math.round((pointCount * clampedDensity) / 100));
      const t = (now - introStartedAt) / 1000;
      const inIntro = t < INTRO_DURATION;
      const introProgress = Math.max(0, Math.min(1, t / INTRO_DURATION));
      const introEased = inIntro ? 1 - Math.pow(1 - introProgress, 3.2) : 1;
      const introAlpha = inIntro ? 0.15 + 0.85 * Math.pow(introProgress, 1.35) : 1;
      const exitRaw = Math.min(1, Math.max(0, exitRef.current?.current ?? 0));
      const exitEased = exitRaw * exitRaw;
      const exitFade = 1 - exitEased;
      const repulsionStrength = configRef.current.repulsion;

      const dt = lastFrameAt > 0 ? Math.min(0.05, Math.max(0.001, (now - lastFrameAt) / 1000)) : 1 / 60;
      lastFrameAt = now;
      const burstDecay = Math.exp(-BURST_DECAY_PER_SEC * dt);

      for (let i = 0; i < pointCount; i++) {
        const ix = i * 3;
        const phase = phases[i];
        const targetFade = i < activeCount ? 1 : 0;
        const nextFade = fades[i] + (targetFade - fades[i]) * FADE_LERP;
        fades[i] = Math.abs(targetFade - nextFade) < 0.002 ? targetFade : nextFade;

        const twinkleWave = 0.5 + 0.5 * Math.sin(t * speeds[i] + phase);
        const twinkleOpacity =
          minOpacities[i] + (maxOpacities[i] - minOpacities[i]) * twinkleWave;
        alphas[i] = fades[i] * twinkleOpacity * introAlpha * exitFade;

        if (inIntro) {
          const scatterBlend = introEased * (1 - exitEased);
          positions[ix] = origins[ix] + (targets[ix] - origins[ix]) * scatterBlend;
          positions[ix + 1] =
            origins[ix + 1] + (targets[ix + 1] - origins[ix + 1]) * scatterBlend;
          positions[ix + 2] =
            origins[ix + 2] + (targets[ix + 2] - origins[ix + 2]) * scatterBlend;
        } else {
          burstOffsets[ix] *= burstDecay;
          burstOffsets[ix + 1] *= burstDecay;
          burstOffsets[ix + 2] *= burstDecay;
          if (Math.abs(burstOffsets[ix]) < 0.001) burstOffsets[ix] = 0;
          if (Math.abs(burstOffsets[ix + 1]) < 0.001) burstOffsets[ix + 1] = 0;
          if (Math.abs(burstOffsets[ix + 2]) < 0.001) burstOffsets[ix + 2] = 0;

          const x = positions[ix];
          const y = positions[ix + 1];
          const z = positions[ix + 2];
          const scatterDx = (origins[ix] - targets[ix]) * 1.1 * exitEased;
          const scatterDy = (origins[ix + 1] - targets[ix + 1]) * 1.1 * exitEased;
          const scatterDz = (origins[ix + 2] - targets[ix + 2]) * 1.1 * exitEased;
          const tx =
            targets[ix] +
            scatterDx +
            burstOffsets[ix] +
            Math.sin(t * 0.7 + phase) * IDLE_AMPLITUDE_XY;
          const ty =
            targets[ix + 1] +
            scatterDy +
            burstOffsets[ix + 1] +
            Math.cos(t * 0.6 + phase * 1.3) * IDLE_AMPLITUDE_XY;
          const tz =
            targets[ix + 2] +
            scatterDz +
            burstOffsets[ix + 2] +
            Math.sin(t * 0.9 + phase) * IDLE_AMPLITUDE_Z;

          if (repulsionStrength > 0 && fades[i] > 0.05 && exitRaw < 0.25) {
            const dx = x - pointerWorld.x;
            const dy = y - pointerWorld.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < REPULSION_RADIUS * REPULSION_RADIUS && distSq > 0.000001) {
              const dist = Math.sqrt(distSq);
              const force =
                (1 - dist / REPULSION_RADIUS) * REPULSION_IMPULSE * repulsionStrength;
              velocities[ix] += (dx / dist) * force;
              velocities[ix + 1] += (dy / dist) * force;
              velocities[ix + 2] += zBiases[i] * force * 0.65;
            }
          }

          velocities[ix] = (velocities[ix] + (tx - x) * SPRING) * DAMPING;
          velocities[ix + 1] = (velocities[ix + 1] + (ty - y) * SPRING) * DAMPING;
          velocities[ix + 2] = (velocities[ix + 2] + (tz - z) * SPRING) * DAMPING;
          positions[ix] += velocities[ix];
          positions[ix + 1] += velocities[ix + 1];
          positions[ix + 2] += velocities[ix + 2];
        }
      }

      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;

      parallax.x += (pointerNdc.x * PARALLAX_RANGE - parallax.x) * PARALLAX_LERP;
      parallax.y += (pointerNdc.y * PARALLAX_RANGE - parallax.y) * PARALLAX_LERP;
      applyCameraPose();
      renderer.render(scene, camera);

      if (running) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (
        reducedMotion ||
        !activeRef.current ||
        !ready ||
        !awake ||
        !visible ||
        running ||
        !renderer
      ) {
        return;
      }
      running = true;
      frame = requestAnimationFrame(tick);
    };

    const sleep = () => {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    const onConfigUpdate = () => {
      if (!ready) return;
      syncCursorMeta();
      if (reducedMotion) {
        renderStaticSnapshot();
        return;
      }
      wake();
    };
    notifyConfigRef.current = onConfigUpdate;

    const onClick = (event: MouseEvent) => {
      if (reducedMotion || !ready || !targets || !burstOffsets || !phases || !zBiases) {
        return;
      }
      const hit = unprojectPointer(event.clientX, event.clientY);
      if (!hit || !isPointNearActiveParticle(hit.x, hit.y)) return;
      const originX = hit.x;
      const originY = hit.y;

      for (let i = 0; i < pointCount; i++) {
        const ix = i * 3;
        const dx = (positions ? positions[ix] : targets[ix]) - originX;
        const dy = (positions ? positions[ix + 1] : targets[ix + 1]) - originY;
        const len = Math.sqrt(dx * dx + dy * dy);
        const dirX = len > 0.05 ? dx / len : Math.cos(phases[i]);
        const dirY = len > 0.05 ? dy / len : Math.sin(phases[i]);
        const spread =
          BURST_DISTANCE_MIN + (0.5 + 0.5 * Math.sin(phases[i] * 3.1)) * BURST_DISTANCE_RANGE;
        let nextX = burstOffsets[ix] + dirX * spread;
        let nextY = burstOffsets[ix + 1] + dirY * spread;
        let nextZ = burstOffsets[ix + 2] + zBiases[i] * spread * 0.75;
        const mag = Math.sqrt(nextX * nextX + nextY * nextY + nextZ * nextZ);
        if (mag > BURST_MAX_OFFSET) {
          const scale = BURST_MAX_OFFSET / mag;
          nextX *= scale;
          nextY *= scale;
          nextZ *= scale;
        }
        burstOffsets[ix] = nextX;
        burstOffsets[ix + 1] = nextY;
        burstOffsets[ix + 2] = nextZ;
      }

      wake();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!camera || reducedMotion) return;
      const rect = container.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      ) {
        return;
      }
      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      const point = unprojectPointer(event.clientX, event.clientY);
      if (point) {
        pointerWorld.x = point.x;
        pointerWorld.y = point.y;
        container.classList.toggle(
          styles.interactive,
          isPointNearActiveParticle(point.x, point.y)
        );
      } else {
        container.classList.remove(styles.interactive);
      }
      wake();
    };

    const onPointerLeave = () => {
      pointerWorld.x = 9999;
      pointerWorld.y = 9999;
      pointerNdc.x = 0;
      pointerNdc.y = 0;
      container.classList.remove(styles.interactive);
      wake();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') onPointerLeave();
    };

    const onVisibility = () => {
      awake = !document.hidden;
      if (awake) wake();
      else sleep();
    };

    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      activateRef.current = null;
      notifyConfigRef.current = null;
      sleep();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      container.removeEventListener('click', onClick);
      container.removeEventListener('pointerdown', onPointerMove);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      geometry?.dispose();
      material?.dispose();
      glowTexture?.dispose();
      renderer?.dispose();
      delete container.dataset.cursor;
      delete container.dataset.cursorRadius;
      canvas.remove();
    };

    const startIfActive = () => {
      if (disposed || !ready || !activeRef.current) return;
      if (reducedMotion) {
        renderStaticSnapshot();
        return;
      }
      if (!introStartedAt) introStartedAt = performance.now();
      wake();
    };
    activateRef.current = startIfActive;

    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setClearColor(0x000000, 0);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
      buildPoints(image);
      ready = true;
      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible) wake();
          else sleep();
        },
        { threshold: 0 }
      );
      intersectionObserver.observe(container);
      document.addEventListener('visibilitychange', onVisibility);
      container.addEventListener('click', onClick);
      container.addEventListener('pointerdown', onPointerMove);
      container.addEventListener('pointermove', onPointerMove);
      container.addEventListener('pointerup', onPointerUp);
      container.addEventListener('pointercancel', onPointerUp);
      container.addEventListener('pointerleave', onPointerLeave);
      startIfActive();
    };
    image.onerror = () => dispose();
    image.src = HERO_SVG_SRC;

    return dispose;
  }, [canvasClassName]);

  return (
    <div
      ref={containerRef}
      className={className ?? styles.icon}
      aria-hidden="true"
    />
  );
}
