'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import styles from './HeroParticleIcon.module.css';

const HERO_SVG_SRC = '/assets/images/hero/aether-icon.svg';
const POINT_TARGET = 9000;
const POINT_TARGET_SMALL = 5000;
const SMALL_BREAKPOINT = 480;
const SAMPLE_GRID = 160;
const SUPER_SAMPLING = 4;
const PLANE_WIDTH = 4;
const CAMERA_FOV = 32;
const CAMERA_MARGIN = 1.25;
const INTRO_STAGGER_SECONDS = 1.2;
const INTRO_DURATION_MIN = 0.9;
const INTRO_DURATION_RANGE = 0.6;
const IDLE_AMPLITUDE = 0.03;
const IDLE_SPEED = 0.6;
const PARALLAX_RANGE = 0.35;
const PARALLAX_LERP = 0.06;
const POINTER_LERP = 0.18;
const REPULSION_RADIUS_RATIO = 0.16;
const REPULSION_STRENGTH = 0.35;
const DPR_CAP = 2;
const POINT_SIZE = 0.035;

type Silhouette = {
  xs: Float32Array;
  ys: Float32Array;
  weights: Float32Array;
  cumulative: Float32Array;
  planeHeight: number;
};

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

async function loadSilhouette(): Promise<Silhouette | null> {
  const img = new Image();
  img.src = HERO_SVG_SRC;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('hero icon failed to load'));
  });
  const srcW = Math.max(1, img.naturalWidth);
  const srcH = Math.max(1, img.naturalHeight);
  const gridW = SAMPLE_GRID;
  const gridH = Math.max(1, Math.round((gridW * srcH) / srcW));
  const canvas = document.createElement('canvas');
  canvas.width = gridW * SUPER_SAMPLING;
  canvas.height = gridH * SUPER_SAMPLING;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const xs: number[] = [];
  const ys: number[] = [];
  const weights: number[] = [];
  const block = SUPER_SAMPLING * SUPER_SAMPLING * 255;
  for (let row = 0; row < gridH; row++) {
    for (let col = 0; col < gridW; col++) {
      let sum = 0;
      for (let y = 0; y < SUPER_SAMPLING; y++) {
        for (let x = 0; x < SUPER_SAMPLING; x++) {
          const px = col * SUPER_SAMPLING + x;
          const py = row * SUPER_SAMPLING + y;
          sum += data[(py * canvas.width + px) * 4 + 3];
        }
      }
      const coverage = sum / block;
      if (coverage < 0.15) continue;
      const edge = coverage * (1 - coverage) * 4;
      xs.push((col + 0.5) / gridW - 0.5);
      ys.push(0.5 - (row + 0.5) / gridH);
      weights.push(coverage * (0.35 + edge));
    }
  }
  if (!xs.length) return null;
  const cumulative = new Float32Array(xs.length);
  let total = 0;
  for (let i = 0; i < xs.length; i++) {
    total += weights[i];
    cumulative[i] = total;
  }
  return {
    xs: new Float32Array(xs),
    ys: new Float32Array(ys),
    weights: new Float32Array(weights),
    cumulative,
    planeHeight: PLANE_WIDTH * (srcH / srcW),
  };
}

export function HeroParticleIcon() {
  const containerRef = useRef<HTMLDivElement>(null);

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
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let silhouette: Silhouette | null = null;
    let positions: Float32Array | null = null;
    let starts: Float32Array | null = null;
    let targets: Float32Array | null = null;
    let phases: Float32Array | null = null;
    let delays: Float32Array | null = null;
    let durations: Float32Array | null = null;
    let pointCount = 0;
    let introStartedAt = 0;
    const pointerNdc = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const parallax = { x: 0, y: 0 };
    const repulsionWorld = { x: 0, y: 0, active: false };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const prefersReduced = () => reducedMotion;

    const tokenColor = () => {
      const root = getComputedStyle(document.documentElement);
      const value = root.getPropertyValue('--color-text-primary').trim();
      if (value) return value;
      return getComputedStyle(document.body).color;
    };

    const fitCamera = () => {
      if (!camera) return;
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      camera.aspect = width / height;
      const planeHeight = silhouette?.planeHeight ?? 2;
      const planeWidth = PLANE_WIDTH;
      const half = Math.tan((CAMERA_FOV * Math.PI) / 360);
      let distance = ((planeHeight / 2) / half) * CAMERA_MARGIN;
      const halfWidthAtDistance = distance * half * camera.aspect;
      if (halfWidthAtDistance < planeWidth / 2) {
        distance = ((planeWidth / 2) / (half * camera.aspect)) * CAMERA_MARGIN;
      }
      camera.position.set(0, 0, distance);
      camera.updateProjectionMatrix();
    };

    const resize = () => {
      if (!renderer || !camera) return;
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
      renderer.setSize(width, height, false);
      fitCamera();
      if (prefersReduced()) renderer.render(scene!, camera);
    };

    const buildPoints = () => {
      if (!silhouette || !scene || !camera) return;
      const width = Math.max(1, container.clientWidth);
      pointCount =
        width < SMALL_BREAKPOINT ? POINT_TARGET_SMALL : POINT_TARGET;
      positions = new Float32Array(pointCount * 3);
      starts = new Float32Array(pointCount * 3);
      targets = new Float32Array(pointCount * 3);
      phases = new Float32Array(pointCount);
      delays = new Float32Array(pointCount);
      durations = new Float32Array(pointCount);
      const { xs, ys, cumulative, planeHeight } = silhouette;
      const total = cumulative[cumulative.length - 1];
      for (let i = 0; i < pointCount; i++) {
        const pick = Math.random() * total;
        let low = 0;
        let high = cumulative.length - 1;
        while (low < high) {
          const mid = (low + high) >> 1;
          if (cumulative[mid] < pick) low = mid + 1;
          else high = mid;
        }
        const cell = low;
        const jitterX = (Math.random() - 0.5) / SAMPLE_GRID;
        const jitterY = (Math.random() - 0.5) * (planeHeight / PLANE_WIDTH);
        const tx = (xs[cell] + jitterX) * PLANE_WIDTH;
        const ty = (ys[cell] + jitterY) * planeHeight;
        const tz = (Math.random() - 0.5) * 0.7;
        const angle = Math.random() * Math.PI * 2;
        const radius = 3.5 + Math.random() * 3.5;
        const base = i * 3;
        starts[base] = Math.cos(angle) * radius;
        starts[base + 1] = Math.sin(angle) * radius * 0.6;
        starts[base + 2] = (Math.random() - 0.5) * 5;
        targets[base] = tx;
        targets[base + 1] = ty;
        targets[base + 2] = tz;
        phases[i] = Math.random() * Math.PI * 2;
        delays[i] = Math.random() * INTRO_STAGGER_SECONDS;
        durations[i] = INTRO_DURATION_MIN + Math.random() * INTRO_DURATION_RANGE;
        positions[base] = starts[base];
        positions[base + 1] = starts[base + 1];
        positions[base + 2] = starts[base + 2];
      }
      geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      material = new THREE.PointsMaterial({
        color: new THREE.Color(tokenColor()),
        size: POINT_SIZE,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      scene.add(new THREE.Points(geometry, material));
    };

    const applyStaticTargets = () => {
      if (!positions || !targets || !geometry) return;
      positions.set(targets);
      geometry.attributes.position.needsUpdate = true;
    };

    const tick = (now: number) => {
      frame = 0;
      if (!renderer || !scene || !camera || !positions || !starts || !targets) return;
      if (!delays || !durations || !phases || !geometry) return;
      const elapsed = (now - introStartedAt) / 1000;
      const planeHeight = silhouette?.planeHeight ?? 2;
      const repulsionRadius = Math.max(planeHeight, PLANE_WIDTH) * REPULSION_RADIUS_RATIO;
      pointerSmooth.x += (pointerNdc.x - pointerSmooth.x) * POINTER_LERP;
      pointerSmooth.y += (pointerNdc.y - pointerSmooth.y) * POINTER_LERP;
      const pointerActive = repulsionWorld.active;
      for (let i = 0; i < pointCount; i++) {
        const base = i * 3;
        let x: number;
        let y: number;
        let z: number;
        const local = Math.min(1, Math.max(0, (elapsed - delays[i]) / durations[i]));
        const eased = easeOutCubic(local);
        const phase = phases[i];
        x = starts[base] + (targets[base] - starts[base]) * eased;
        y = starts[base + 1] + (targets[base + 1] - starts[base + 1]) * eased;
        z = starts[base + 2] + (targets[base + 2] - starts[base + 2]) * eased;
        const drift = Math.sin(elapsed * IDLE_SPEED + phase) * IDLE_AMPLITUDE * eased;
        x += drift;
        y += Math.cos(elapsed * IDLE_SPEED * 1.3 + phase) * IDLE_AMPLITUDE * eased;
        if (pointerActive) {
          const dx = x - repulsionWorld.x;
          const dy = y - repulsionWorld.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.0001 && dist < repulsionRadius) {
            const falloff = Math.pow(1 - dist / repulsionRadius, 2) * REPULSION_STRENGTH;
            x += (dx / dist) * falloff;
            y += (dy / dist) * falloff;
          }
        }
        positions[base] = x;
        positions[base + 1] = y;
        positions[base + 2] = z;
      }
      geometry.attributes.position.needsUpdate = true;
      parallax.x += (pointerSmooth.x * PARALLAX_RANGE - parallax.x) * PARALLAX_LERP;
      parallax.y += (pointerSmooth.y * PARALLAX_RANGE - parallax.y) * PARALLAX_LERP;
      camera.position.x = parallax.x;
      camera.position.y = parallax.y;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      if (running) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (prefersReduced() || !awake || !visible || running || !renderer) return;
      running = true;
      frame = requestAnimationFrame(tick);
    };

    const sleep = () => {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!camera || prefersReduced()) return;
      const rect = container.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right) return;
      if (event.clientY < rect.top || event.clientY > rect.bottom) return;
      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      const vector = new THREE.Vector3(pointerNdc.x, pointerNdc.y, 0.5).unproject(camera);
      const dir = vector.sub(camera.position).normalize();
      const distance = -camera.position.z / dir.z;
      const point = camera.position.clone().add(dir.multiplyScalar(distance));
      repulsionWorld.x = point.x;
      repulsionWorld.y = point.y;
      repulsionWorld.active = true;
      wake();
    };

    const onPointerLeave = () => {
      repulsionWorld.active = false;
      pointerNdc.x = 0;
      pointerNdc.y = 0;
      wake();
    };

    const onVisibility = () => {
      awake = !document.hidden;
      if (awake) wake();
      else sleep();
    };

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      sleep();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
      canvas.remove();
    };

    loadSilhouette()
      .then((result) => {
        if (disposed) return;
        silhouette = result;
        if (!silhouette) return;
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        renderer.setClearColor(0x000000, 0);
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
        buildPoints();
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
        container.addEventListener('pointermove', onPointerMove);
        container.addEventListener('pointerleave', onPointerLeave);
        if (prefersReduced()) {
          applyStaticTargets();
          renderer.render(scene, camera);
          return;
        }
        introStartedAt = performance.now();
        wake();
      })
      .catch(() => {
        dispose();
      });

    return dispose;
  }, []);

  return <div ref={containerRef} className={styles.icon} aria-hidden="true" />;
}
