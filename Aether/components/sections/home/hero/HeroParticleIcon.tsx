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
const IDLE_AMPLITUDE = 0.1;
const IDLE_SPEED = 1.6;
const PARALLAX_RANGE = 0.3;
const PARALLAX_LERP = 0.06;
const DPR_CAP = 2;
const GLOW_SPRITE_SIZE = 64;
const GLOW_SIZE_MULTIPLIER = 3.4;
const GLOW_MAX_OPACITY = 0.55;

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
  density: { min: 20, max: 100, step: 1 },
  size: { min: 0.04, max: 0.22, step: 0.01 },
  repulsion: { min: 0, max: 2.5, step: 0.1 },
  glow: { min: 0, max: 1, step: 0.05 },
} as const;

export const DEFAULT_PARTICLE_CONFIG: ParticleConfig = {
  density: 100,
  size: 0.1,
  repulsion: 1,
  glow: 0.35,
  color: '--color-text-primary',
};

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const sprite = document.createElement('canvas');
  sprite.width = GLOW_SPRITE_SIZE;
  sprite.height = GLOW_SPRITE_SIZE;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const half = GLOW_SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.28, 'rgba(255, 255, 255, 0.55)');
    gradient.addColorStop(0.65, 'rgba(255, 255, 255, 0.12)');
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
  const applyConfigRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeRef.current = active;
    if (active) activateRef.current?.();
  }, [active]);

  useEffect(() => {
    configRef.current = config;
    applyConfigRef.current?.();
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
    let material: THREE.PointsMaterial | null = null;
    let glowMaterial: THREE.PointsMaterial | null = null;
    let glowTexture: THREE.CanvasTexture | null = null;
    let glowPoints: THREE.Points | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let positions: Float32Array | null = null;
    let origins: Float32Array | null = null;
    let targets: Float32Array | null = null;
    let velocities: Float32Array | null = null;
    let geoAttr: THREE.BufferAttribute | null = null;
    let pointCount = 0;
    let planeHeight = 2;
    let cameraDistance = 7.2;
    let introStartedAt = 0;
    let ready = false;
    let lastColorToken: ParticleColorToken | null = null;
    const pointerWorld = { x: 9999, y: 9999 };
    const pointerNdc = { x: 0, y: 0 };
    const parallax = { x: 0, y: 0 };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyConfig = () => {
      if (!geometry || !material || !glowMaterial || !glowPoints || pointCount <= 0) return;
      const current = configRef.current;
      const clampedDensity = Math.max(
        PARTICLE_LIMITS.density.min,
        Math.min(PARTICLE_LIMITS.density.max, current.density)
      );
      const drawCount = Math.max(1, Math.round((pointCount * clampedDensity) / 100));
      geometry.setDrawRange(0, drawCount);

      material.size = current.size;
      glowMaterial.size = current.size * GLOW_SIZE_MULTIPLIER;
      glowMaterial.opacity = Math.max(0, Math.min(1, current.glow)) * GLOW_MAX_OPACITY;
      glowPoints.visible = current.glow > 0;

      if (lastColorToken !== current.color) {
        lastColorToken = current.color;
        const resolved = new THREE.Color(resolveTokenColor(current.color));
        material.color.copy(resolved);
        glowMaterial.color.copy(resolved);
      }

      if (renderer && scene && camera && (!running || reducedMotion)) {
        renderer.render(scene, camera);
      }
    };
    applyConfigRef.current = applyConfig;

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

    const resize = () => {
      if (!renderer || !camera || !scene) return;
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
      renderer.setSize(width, height, false);
      fitCamera();
      applyCameraPose();
      if (reducedMotion) renderer.render(scene, camera);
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
      const xs: number[] = [];
      const ys: number[] = [];
      for (let y = 0; y < offH; y += LATTICE_STEP) {
        for (let x = 0; x < offW; x += LATTICE_STEP) {
          const alpha = pixels[(y * offW + x) * 4 + 3];
          if (alpha <= ALPHA_THRESHOLD) continue;
          xs.push((x / offW - 0.5) * WORLD_WIDTH);
          ys.push(-(y / offH - 0.5) * (WORLD_WIDTH * (offH / offW)) + WORLD_OFFSET_Y);
        }
      }
      if (!xs.length) return;
      planeHeight = WORLD_WIDTH * (offH / offW);
      pointCount = xs.length;
      for (let i = pointCount - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmpX = xs[i];
        xs[i] = xs[j];
        xs[j] = tmpX;
        const tmpY = ys[i];
        ys[i] = ys[j];
        ys[j] = tmpY;
      }
      positions = new Float32Array(pointCount * 3);
      origins = new Float32Array(pointCount * 3);
      targets = new Float32Array(pointCount * 3);
      velocities = new Float32Array(pointCount * 3);
      for (let i = 0; i < pointCount; i++) {
        const base = i * 3;
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * INTRO_SCATTER_RADIUS;
        const tz = (Math.random() - 0.5) * WORLD_DEPTH;
        targets[base] = xs[i];
        targets[base + 1] = ys[i];
        targets[base + 2] = tz;
        origins[base] = xs[i] + Math.cos(angle) * radius;
        origins[base + 1] = ys[i] + Math.sin(angle) * radius * 0.65;
        origins[base + 2] = tz + (Math.random() - 0.5) * WORLD_DEPTH * 2;
        positions[base] = origins[base];
        positions[base + 1] = origins[base + 1];
        positions[base + 2] = origins[base + 2];
      }
      geometry = new THREE.BufferGeometry();
      geoAttr = new THREE.BufferAttribute(positions, 3);
      geometry.setAttribute('position', geoAttr);
      const initialColor = new THREE.Color(resolveTokenColor(configRef.current.color));
      lastColorToken = configRef.current.color;
      material = new THREE.PointsMaterial({
        color: initialColor,
        size: configRef.current.size,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      glowTexture = createGlowSpriteTexture();
      glowMaterial = new THREE.PointsMaterial({
        color: initialColor.clone(),
        map: glowTexture,
        size: configRef.current.size * GLOW_SIZE_MULTIPLIER,
        sizeAttenuation: true,
        transparent: true,
        opacity: configRef.current.glow * GLOW_MAX_OPACITY,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      glowPoints = new THREE.Points(geometry, glowMaterial);
      glowPoints.visible = configRef.current.glow > 0;
      scene.add(glowPoints);
      scene.add(new THREE.Points(geometry, material));
      applyConfig();
    };

    const settleStatic = () => {
      if (!positions || !targets || !geoAttr || !renderer || !scene || !camera) return;
      positions.set(targets);
      geoAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      frame = 0;
      if (!renderer || !scene || !camera) return;
      if (!positions || !origins || !targets || !velocities || !geoAttr) return;
      const t = (now - introStartedAt) / 1000;
      if (t < INTRO_DURATION) {
        const p = Math.max(0, Math.min(1, t / INTRO_DURATION));
        const eased = 1 - Math.pow(1 - p, 4);
        for (let i = 0; i < pointCount; i++) {
          const ix = i * 3;
          positions[ix] = origins[ix] + (targets[ix] - origins[ix]) * eased;
          positions[ix + 1] = origins[ix + 1] + (targets[ix + 1] - origins[ix + 1]) * eased;
          positions[ix + 2] = origins[ix + 2] + (targets[ix + 2] - origins[ix + 2]) * eased;
        }
      } else {
        for (let i = 0; i < pointCount; i++) {
          const ix = i * 3;
          const x = positions[ix];
          const y = positions[ix + 1];
          const z = positions[ix + 2];
          const tx = targets[ix];
          const ty = targets[ix + 1];
          const tz = targets[ix + 2] + Math.sin(t * IDLE_SPEED + tx) * IDLE_AMPLITUDE;
          const dx = x - pointerWorld.x;
          const dy = y - pointerWorld.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const repulsionStrength = configRef.current.repulsion;
          if (repulsionStrength > 0 && dist < REPULSION_RADIUS && dist > 0.001) {
            const force =
              (1 - dist / REPULSION_RADIUS) * REPULSION_IMPULSE * repulsionStrength;
            velocities[ix] += (dx / dist) * force;
            velocities[ix + 1] += (dy / dist) * force;
            velocities[ix + 2] += (Math.random() - 0.5) * force;
          }
          velocities[ix] = (velocities[ix] + (tx - x) * SPRING) * DAMPING;
          velocities[ix + 1] = (velocities[ix + 1] + (ty - y) * SPRING) * DAMPING;
          velocities[ix + 2] = (velocities[ix + 2] + (tz - z) * SPRING) * DAMPING;
          positions[ix] += velocities[ix];
          positions[ix + 1] += velocities[ix + 1];
          positions[ix + 2] += velocities[ix + 2];
        }
      }
      geoAttr.needsUpdate = true;
      parallax.x += (pointerNdc.x * PARALLAX_RANGE - parallax.x) * PARALLAX_LERP;
      parallax.y += (pointerNdc.y * PARALLAX_RANGE - parallax.y) * PARALLAX_LERP;
      applyCameraPose();
      renderer.render(scene, camera);
      if (running) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (reducedMotion || !activeRef.current || !ready || !awake || !visible || running || !renderer) return;
      running = true;
      frame = requestAnimationFrame(tick);
    };

    const sleep = () => {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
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

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      activateRef.current = null;
      applyConfigRef.current = null;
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
      glowMaterial?.dispose();
      glowTexture?.dispose();
      renderer?.dispose();
      canvas.remove();
    };

    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;

    const startIfActive = () => {
      if (disposed || !ready || !activeRef.current) return;
      if (reducedMotion) {
        settleStatic();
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
