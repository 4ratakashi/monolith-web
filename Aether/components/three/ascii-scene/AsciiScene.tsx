'use client';

import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber';
import { useFBO, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { asciiFragmentShader, asciiVertexShader } from './ascii-shader';
import { createCharAtlasTexture, DEFAULT_CHAR_RAMP, readMonolithPalette } from './ascii-utils';
import styles from './AsciiScene.module.css';

export type AsciiCameraMode = 'fixed-cinematic' | 'cinematic-perspective' | 'fixed';

export interface AsciiSceneProps {
  modelUrl?: string;
  dracoPath?: string;
  charRamp?: string;
  cellSize?: number;
  contrast?: number;
  cameraMode?: AsciiCameraMode;
  posterSrc?: string;
  loadingLabel?: string;
  fallbackLabel?: string;
  className?: string;
  ariaLabel?: string;
  onReady?: () => void;
}

interface ErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('[AsciiScene] Scene error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface ModelContentProps {
  modelUrl: string;
  dracoPath: string;
  cameraMode: AsciiCameraMode;
  reducedMotion: boolean;
  groupRef: React.RefObject<THREE.Group | null>;
  onLoaded: () => void;
}

function MegastructureModel({
  modelUrl,
  dracoPath,
  cameraMode,
  reducedMotion,
  groupRef,
  onLoaded,
}: ModelContentProps) {
  const gltf = useGLTF(modelUrl, dracoPath);
  const scrollRef = useRef(0);

  const normalized = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = 3.25 / maxDim;

    clone.position.sub(center);
    const pivot = new THREE.Group();
    pivot.add(clone);
    pivot.scale.setScalar(scale);
    return pivot;
  }, [gltf.scene]);

  useEffect(() => {
    onLoaded();
  }, [onLoaded]);

  useEffect(() => {
    if (cameraMode !== 'fixed-cinematic') return;
    const handleScroll = () => {
      const h = Math.max(window.innerHeight, 1);
      scrollRef.current = THREE.MathUtils.clamp(window.scrollY / h, 0, 1);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [cameraMode]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    if (cameraMode === 'fixed' || reducedMotion) {
      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, 0.35, 3, delta);
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, 0.14, 3, delta);
      group.position.y = THREE.MathUtils.damp(group.position.y, 0, 3, delta);
      return;
    }

    const elapsed = state.clock.getElapsedTime();

    if (cameraMode === 'fixed-cinematic') {
      const scroll = scrollRef.current;
      const targetY = 0.35 + scroll * 0.42 + Math.sin(elapsed * 0.18) * 0.08;
      const targetX = 0.14 - scroll * 0.08 + Math.cos(elapsed * 0.14) * 0.025;
      const targetPosY = scroll * -0.18;

      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetY, 3.6, delta);
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetX, 3.6, delta);
      group.position.y = THREE.MathUtils.damp(group.position.y, targetPosY, 3.6, delta);
      return;
    }

    const targetY = 0.35 + Math.sin(elapsed * 0.22) * 0.22 + state.pointer.x * 0.24;
    const targetX = 0.14 + Math.cos(elapsed * 0.16) * 0.05 - state.pointer.y * 0.12;

    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetY, 3.2, delta);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetX, 3.2, delta);
  });

  return (
    <group ref={groupRef}>
      <primitive object={normalized} />
    </group>
  );
}

interface AsciiPipelineProps {
  modelUrl: string;
  dracoPath: string;
  charRamp: string;
  cellSize: number;
  contrast: number;
  cameraMode: AsciiCameraMode;
  reducedMotion: boolean;
  onModelLoaded: () => void;
}

function AsciiPipeline({
  modelUrl,
  dracoPath,
  charRamp,
  cellSize,
  contrast,
  cameraMode,
  reducedMotion,
  onModelLoaded,
}: AsciiPipelineProps) {
  const { gl, size, camera } = useThree();
  const groupRef = useRef<THREE.Group | null>(null);
  const revealStartRef = useRef<number | null>(null);
  const modelReadyRef = useRef(false);
  const quadCamera = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), []);
  const offscreenScene = useMemo(() => new THREE.Scene(), []);

  const target = useFBO({
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });

  const atlas = useMemo(() => createCharAtlasTexture(charRamp), [charRamp]);
  const palette = useMemo(() => readMonolithPalette(), []);

  const uniforms = useMemo(
    () => ({
      uScene: { value: target.texture },
      uAtlas: { value: atlas.texture },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uCellSize: { value: cellSize },
      uCharCount: { value: atlas.charCount },
      uBgColor: { value: palette.background },
      uShadowColor: { value: palette.shadow },
      uMidColor: { value: palette.mid },
      uHighlightColor: { value: palette.highlight },
      uPeakColor: { value: palette.peak },
      uContrast: { value: contrast },
      uReveal: { value: reducedMotion ? 1 : 0 },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [atlas.charCount, atlas.texture, palette, target.texture]
  );

  const asciiMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: asciiVertexShader,
        fragmentShader: asciiFragmentShader,
        uniforms,
        depthWrite: false,
        depthTest: false,
      }),
    [uniforms]
  );

  const quadScene = useMemo(() => {
    const scene = new THREE.Scene();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), asciiMaterial);
    scene.add(mesh);
    return scene;
  }, [asciiMaterial]);

  const handleLoaded = useMemo(
    () => () => {
      if (modelReadyRef.current) return;
      modelReadyRef.current = true;
      onModelLoaded();
    },
    [onModelLoaded]
  );

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    asciiMaterial.uniforms.uResolution.value.set(size.width * dpr, size.height * dpr);
    asciiMaterial.uniforms.uCellSize.value = cellSize * dpr;
    asciiMaterial.uniforms.uContrast.value = contrast;
  }, [asciiMaterial, cellSize, contrast, gl, size.height, size.width]);

  useEffect(() => {
    if (reducedMotion) {
      asciiMaterial.uniforms.uReveal.value = 1;
    }
  }, [asciiMaterial, reducedMotion]);

  useEffect(() => {
    return () => {
      atlas.texture.dispose();
      asciiMaterial.dispose();
      quadScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    };
  }, [asciiMaterial, atlas.texture, quadScene]);

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();
    asciiMaterial.uniforms.uTime.value = elapsed;

    if (modelReadyRef.current && !reducedMotion) {
      if (revealStartRef.current === null) {
        revealStartRef.current = elapsed;
      }
      const progress = THREE.MathUtils.clamp((elapsed - revealStartRef.current) / 1.9, 0, 1);
      // Cubic ease-out so particles lock cleanly at the top.
      asciiMaterial.uniforms.uReveal.value = 1 - Math.pow(1 - progress, 3);
    }

    gl.setRenderTarget(target);
    gl.clear();
    gl.render(offscreenScene, camera);
    gl.setRenderTarget(null);
    gl.render(quadScene, quadCamera);
  }, 1);

  return (
    <>
      {createPortal(
        <>
          <color attach="background" args={[palette.background]} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[4, 6, 5]} intensity={2.2} color={palette.peak} />
          <directionalLight position={[-5, 2, -4]} intensity={1.1} color={palette.highlight} />
          <pointLight position={[0, -3, 3]} intensity={0.9} color={palette.mid} />
          <Suspense fallback={null}>
            <MegastructureModel
              modelUrl={modelUrl}
              dracoPath={dracoPath}
              cameraMode={cameraMode}
              reducedMotion={reducedMotion}
              groupRef={groupRef}
              onLoaded={handleLoaded}
            />
          </Suspense>
        </>,
        offscreenScene
      )}
    </>
  );
}

function StaticFallback({ message, posterSrc }: { message: string; posterSrc?: string }) {
  return (
    <div className={styles.status} role="status">
      <div className={styles.fallbackGrid} aria-hidden="true" />
      {posterSrc ? <img src={posterSrc} alt="" className={styles.poster} /> : null}
      <span className={styles.statusText}>{message}</span>
    </div>
  );
}

export function AsciiScene({
  modelUrl = '/models/desktop/megastructure.glb',
  dracoPath = '/draco/',
  charRamp = DEFAULT_CHAR_RAMP,
  cellSize,
  contrast = 1.25,
  cameraMode = 'fixed-cinematic',
  posterSrc,
  loadingLabel = 'Loading megastructure…',
  fallbackLabel = 'ASCII scene unavailable — static preview active',
  className = '',
  ariaLabel = 'Interactive ASCII 3D megastructure',
  onReady,
}: AsciiSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 767px)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setIsMobile(mobileQuery.matches);
      setReducedMotion(motionQuery.matches);
    };
    sync();

    mobileQuery.addEventListener('change', sync);
    motionQuery.addEventListener('change', sync);
    return () => {
      mobileQuery.removeEventListener('change', sync);
      motionQuery.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleModelLoaded = useMemo(
    () => () => {
      onReady?.();
    },
    [onReady]
  );

  const effectiveCellSize = cellSize ?? (isMobile ? 10 : 8);
  const effectiveCameraMode = isMobile ? 'fixed' : cameraMode;
  const fallback = <StaticFallback message={fallbackLabel} posterSrc={posterSrc} />;

  return (
    <div
      ref={containerRef}
      className={`${styles.container} ${className}`.trim()}
      role="img"
      aria-label={ariaLabel}
    >
      {contextLost ? (
        fallback
      ) : (
        <SceneErrorBoundary fallback={fallback}>
          <Suspense fallback={<StaticFallback message={loadingLabel} posterSrc={posterSrc} />}>
            <Canvas
              className={styles.canvas}
              dpr={[1, isMobile ? 1.25 : 1.5]}
              camera={{ position: [0, 0.35, 5.1], fov: 42, near: 0.1, far: 100 }}
              frameloop={isVisible ? 'always' : 'demand'}
              gl={{
                antialias: false,
                alpha: false,
                powerPreference: 'high-performance',
                preserveDrawingBuffer: false,
              }}
              onCreated={({ gl }) => {
                const canvas = gl.domElement;
                const handleLost = (event: Event) => {
                  event.preventDefault();
                  setContextLost(true);
                };
                canvas.addEventListener('webglcontextlost', handleLost, { once: true });
                gl.debug.onShaderError = (webgl, program, glVertexShader, glFragmentShader) => {
                  const programLog = webgl.getProgramInfoLog(program) || '';
                  const vsLog = webgl.getShaderInfoLog(glVertexShader) || '';
                  const fsLog = webgl.getShaderInfoLog(glFragmentShader) || '';
                  console.warn('[AsciiScene] Shader compile/link failed:', { programLog, vsLog, fsLog });
                  setContextLost(true);
                };
              }}
            >
              <AsciiPipeline
                modelUrl={modelUrl}
                dracoPath={dracoPath}
                charRamp={charRamp}
                cellSize={effectiveCellSize}
                contrast={contrast}
                cameraMode={effectiveCameraMode}
                reducedMotion={reducedMotion}
                onModelLoaded={handleModelLoaded}
              />
            </Canvas>
          </Suspense>
        </SceneErrorBoundary>
      )}
    </div>
  );
}

export default AsciiScene;
