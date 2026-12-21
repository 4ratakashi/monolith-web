'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import styles from './HeroParticleIcon.module.css';

const HERO_SVG_SRC = '/assets/images/hero/aether-icon.svg';
const SAMPLE_CANVAS_WIDTH = 750;
const SAMPLE_PADDING = 12;
const LATTICE_STEP = 4;
const ALPHA_THRESHOLD = 90;
const WORLD_WIDTH = 9;
const WORLD_OFFSET_Y = 0.9;
const FRAME_HEADROOM = 0.55;
const WORLD_DEPTH = 0.85;
const CAMERA_FOV = 48;
const CAMERA_MARGIN = 0.9;
const INTRO_DURATION = 0.85;
const INTRO_SCATTER_RADIUS = 1.6;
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
const BASE_POINT_SCALE = 25;
const CONFIG_LERP = 0.14;
const COLOR_LERP = 0.12;
const FADE_LERP = 0.14;

export type ParticleColorToken =
  | '--color-text-primary'
  | '--color-accent-text'
  | '--color-atmosphere';

export interface ParticleConfig {
  density: number;
  size: number;
  repulsion: number;
  glow: number;
  color: ParticleColorToken;
}

export const PARTICLE_LIMITS = {
  density: { min: 25, max: 100, step: 1 },
  size: { min: 0.5, max: 2, step: 0.05 },
  repulsion: { min: 0, max: 2.5, step: 0.1 },
  glow: { min: 0, max: 1, step: 0.05 },
} as const;

export const DEFAULT_PARTICLE_CONFIG: ParticleConfig = {
  density: 55,
  size: 1,
  repulsion: 1,
  glow: 0.45,
  color: '--color-text-primary',
};

const VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aBright;

  uniform float uSizeScale;
  uniform float uGlow;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vBright;
  varying float vCoreRadius;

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
  }
`;

const FRAGMENT_SHADER = `
  uniform vec3 uColor;
  uniform float uGlow;
  uniform sampler2D uGlowTexture;

  varying float vAlpha;
  varying float vBright;
  varying float vCoreRadius;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;

    float coreEdge = max(0.03, vCoreRadius * 0.45);
    float core = 1.0 - smoothstep(max(0.0, vCoreRadius - coreEdge), vCoreRadius + coreEdge, dist);
    float sprite = texture2D(uGlowTexture, gl_PointCoord).a;
    float haloWeight = uGlow * mix(0.28, 0.92, vBright);
    float intensity = clamp(core * mix(0.85, 1.0, vBright) + sprite * haloWeight, 0.0, 1.0);

    gl_FragColor = vec4(uColor, intensity * vAlpha);
  }
`;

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

function resolveTokenColor(token: ParticleColorToken): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (value) return value;
  const fallback = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-text-primary')
    .trim();
  return fallback || getComputedStyle(document.body).color;
}

interface SamplePoint {
  x: number;
  y: number;
  priority: number;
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
}: {
  active?: boolean;
  config?: ParticleConfig;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const configRef = useRef<ParticleConfig>(config);
  const activateRef = useRef<(() => void) | null>(null);
  const notifyConfigRef = useRef<(() => void) | null>(null);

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
    canvas.className = styles.canvas;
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
    let ready = false;
    let lastColorToken: ParticleColorToken | null = null;

    const currentColor = new THREE.Color();
    const targetColor = new THREE.Color();
    let currentSizeScale = configRef.current.size;
    let currentGlow = configRef.current.glow;
    let currentDpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);

    const pointerWorld = { x: 9999, y: 9999 };
    const pointerNdc = { x: 0, y: 0 };
    const parallax = { x: 0, y: 0 };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const syncTargetColor = () => {
      const token = configRef.current.color;
      if (lastColorToken === token) return;
      lastColorToken = token;
      targetColor.set(resolveTokenColor(token));
    };

    const fitCamera = () => {
      if (!camera) return;
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      camera.aspect = width / height;
      const half = Math.tan((CAMERA_FOV * Math.PI) / 360);
      const verticalExtent = planeHeight / 2 + WORLD_OFFSET_Y + FRAME_HEADROOM;
      const distanceForHeight = (verticalExtent / half) * CAMERA_MARGIN;
      const distanceForWidth =
        ((WORLD_WIDTH / 2 + FRAME_HEADROOM) / (half * camera.aspect)) * CAMERA_MARGIN;
      cameraDistance = Math.max(distanceForHeight, distanceForWidth);
      camera.updateProjectionMatrix();
    };

    const applyCameraPose = () => {
      if (!camera) return;
      camera.position.set(parallax.x, parallax.y, cameraDistance);
      camera.lookAt(0, 0, 0);
    };

    const renderStaticSnapshot = () => {
      if (!renderer || !scene || !camera || !material) return;
      if (!positions || !targets || !alphas || !fades || !posAttr || !alphaAttr) return;
      syncTargetColor();
      currentColor.copy(targetColor);
      currentSizeScale = configRef.current.size;
      currentGlow = configRef.current.glow;
      material.uniforms.uColor.value.copy(currentColor);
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
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      currentDpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      renderer.setPixelRatio(currentDpr);
      renderer.setSize(width, height, false);
      if (material) material.uniforms.uPixelRatio.value = currentDpr;
      fitCamera();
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
            priority: emptyNeighbors,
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
      alphas = new Float32Array(pointCount);
      fades = new Float32Array(pointCount);
      phases = new Float32Array(pointCount);
      speeds = new Float32Array(pointCount);
      minOpacities = new Float32Array(pointCount);
      maxOpacities = new Float32Array(pointCount);
      zBiases = new Float32Array(pointCount);
      const sizes = new Float32Array(pointCount);
      const brights = new Float32Array(pointCount);

      const initialActiveCount = Math.max(
        1,
        Math.round((pointCount * configRef.current.density) / 100)
      );

      for (let i = 0; i < pointCount; i++) {
        const pt = ordered[i];
        const base = i * 3;
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * INTRO_SCATTER_RADIUS;
        const tz = (Math.random() - 0.5) * WORLD_DEPTH;

        targets[base] = pt.x;
        targets[base + 1] = pt.y;
        targets[base + 2] = tz;
        origins[base] = pt.x + Math.cos(angle) * radius;
        origins[base + 1] = pt.y + Math.sin(angle) * radius * 0.65;
        origins[base + 2] = tz + (Math.random() - 0.5) * WORLD_DEPTH * 2;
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

      glowTexture = createGlowSpriteTexture();
      currentColor.set(resolveTokenColor(configRef.current.color));
      targetColor.copy(currentColor);
      lastColorToken = configRef.current.color;

      material = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: currentColor.clone() },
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
      currentColor.lerp(targetColor, COLOR_LERP);
      currentSizeScale += (configRef.current.size - currentSizeScale) * CONFIG_LERP;
      currentGlow += (configRef.current.glow - currentGlow) * CONFIG_LERP;

      material.uniforms.uColor.value.copy(currentColor);
      material.uniforms.uSizeScale.value = currentSizeScale;
      material.uniforms.uGlow.value = currentGlow;

      const clampedDensity = Math.max(
        PARTICLE_LIMITS.density.min,
        Math.min(PARTICLE_LIMITS.density.max, configRef.current.density)
      );
      const activeCount = Math.max(1, Math.round((pointCount * clampedDensity) / 100));
      const t = (now - introStartedAt) / 1000;
      const inIntro = t < INTRO_DURATION;
      const introEased = inIntro ? 1 - Math.pow(1 - Math.max(0, t / INTRO_DURATION), 4) : 1;
      const repulsionStrength = configRef.current.repulsion;

      for (let i = 0; i < pointCount; i++) {
        const ix = i * 3;
        const phase = phases[i];
        const targetFade = i < activeCount ? 1 : 0;
        const nextFade = fades[i] + (targetFade - fades[i]) * FADE_LERP;
        fades[i] = Math.abs(targetFade - nextFade) < 0.002 ? targetFade : nextFade;

        const twinkleWave = 0.5 + 0.5 * Math.sin(t * speeds[i] + phase);
        const twinkleOpacity =
          minOpacities[i] + (maxOpacities[i] - minOpacities[i]) * twinkleWave;
        alphas[i] = fades[i] * twinkleOpacity;

        if (inIntro) {
          positions[ix] = origins[ix] + (targets[ix] - origins[ix]) * introEased;
          positions[ix + 1] =
            origins[ix + 1] + (targets[ix + 1] - origins[ix + 1]) * introEased;
          positions[ix + 2] =
            origins[ix + 2] + (targets[ix + 2] - origins[ix + 2]) * introEased;
        } else {
          const x = positions[ix];
          const y = positions[ix + 1];
          const z = positions[ix + 2];
          const tx = targets[ix] + Math.sin(t * 0.7 + phase) * IDLE_AMPLITUDE_XY;
          const ty = targets[ix + 1] + Math.cos(t * 0.6 + phase * 1.3) * IDLE_AMPLITUDE_XY;
          const tz = targets[ix + 2] + Math.sin(t * 0.9 + phase) * IDLE_AMPLITUDE_Z;

          if (repulsionStrength > 0 && fades[i] > 0.05) {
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
      if (reducedMotion) {
        renderStaticSnapshot();
        return;
      }
      wake();
    };
    notifyConfigRef.current = onConfigUpdate;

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
      const vector = new THREE.Vector3(pointerNdc.x, pointerNdc.y, 0.5).unproject(camera);
      const dir = vector.sub(camera.position).normalize();
      const distance = -camera.position.z / dir.z;
      const point = camera.position.clone().add(dir.multiplyScalar(distance));
      pointerWorld.x = point.x;
      pointerWorld.y = point.y;
      wake();
    };

    const onPointerLeave = () => {
      pointerWorld.x = 9999;
      pointerWorld.y = 9999;
      pointerNdc.x = 0;
      pointerNdc.y = 0;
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
      container.removeEventListener('pointerdown', onPointerMove);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      geometry?.dispose();
      material?.dispose();
      glowTexture?.dispose();
      renderer?.dispose();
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
  }, []);

  return <div ref={containerRef} className={styles.icon} aria-hidden="true" />;
}
