import type { Ref } from 'react';

export type WireframeShapeKind =
  | 'cube'
  | 'octahedron'
  | 'dodecahedron'
  | 'icosahedron';

export type HighlightThird = 0 | 1 | 2 | null;

export interface WireframeShapeProps {
  shape: WireframeShapeKind;
  rotationX?: number;
  rotationY?: number;
  rotationZ?: number;
  drawProgress?: number;
  highlightThird?: HighlightThird;
  className?: string;
  svgRef?: Ref<SVGSVGElement>;
}

export interface WireframeFrameState {
  shape: WireframeShapeKind;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  drawProgress: number;
  opacity?: number;
  highlightThird?: HighlightThird;
  highlightWeights?: readonly [number, number, number];
}

type Vec3 = readonly [number, number, number];
type Edge = readonly [number, number];

interface PolyhedronGeometry {
  vertices: readonly Vec3[];
  edges: readonly Edge[];
}

const PHI = (1 + Math.sqrt(5)) / 2;
const INV_PHI = 1 / PHI;

const VIEWBOX_SIZE = 240;
const CENTER = VIEWBOX_SIZE / 2;
const SCALE = 84;
const CAMERA_FOV = 4.2;
const SVG_NS = 'http://www.w3.org/2000/svg';

export const DEFAULT_WIREFRAME_ANGLES: Record<
  WireframeShapeKind,
  { x: number; y: number; z: number }
> = {
  cube: { x: 0.48, y: -0.64, z: 0 },
  octahedron: { x: 0.34, y: 0.56, z: 0.14 },
  dodecahedron: { x: 0.42, y: -0.52, z: 0.08 },
  icosahedron: { x: 0.36, y: 0.46, z: -0.1 },
};

function normalize(vertices: Vec3[]): Vec3[] {
  return vertices.map(([x, y, z]) => {
    const len = Math.hypot(x, y, z) || 1;
    return [x / len, y / len, z / len];
  });
}

function buildEdgesByMinDistance(vertices: readonly Vec3[]): Edge[] {
  let minDist = Infinity;

  for (let i = 0; i < vertices.length; i += 1) {
    for (let j = i + 1; j < vertices.length; j += 1) {
      const a = vertices[i];
      const b = vertices[j];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (d > 1e-4 && d < minDist) {
        minDist = d;
      }
    }
  }

  const threshold = minDist * 1.04;
  const edges: Edge[] = [];

  for (let i = 0; i < vertices.length; i += 1) {
    for (let j = i + 1; j < vertices.length; j += 1) {
      const a = vertices[i];
      const b = vertices[j];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (d <= threshold) {
        edges.push([i, j]);
      }
    }
  }

  return edges;
}

function createGeometry(rawVertices: Vec3[]): PolyhedronGeometry {
  const vertices = normalize(rawVertices);
  const edges = buildEdgesByMinDistance(vertices);
  return { vertices, edges };
}

function cubeVertices(): Vec3[] {
  const result: Vec3[] = [];
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        result.push([x, y, z]);
      }
    }
  }
  return result;
}

function octahedronVertices(): Vec3[] {
  return [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
}

function dodecahedronVertices(): Vec3[] {
  const result: Vec3[] = cubeVertices();
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      result.push([0, a * INV_PHI, b * PHI]);
      result.push([a * INV_PHI, b * PHI, 0]);
      result.push([a * PHI, 0, b * INV_PHI]);
    }
  }
  return result;
}

function icosahedronVertices(): Vec3[] {
  const result: Vec3[] = [];
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      result.push([0, a, b * PHI]);
      result.push([a, b * PHI, 0]);
      result.push([a * PHI, 0, b]);
    }
  }
  return result;
}

const GEOMETRIES: Record<WireframeShapeKind, PolyhedronGeometry> = {
  cube: createGeometry(cubeVertices()),
  octahedron: createGeometry(octahedronVertices()),
  dodecahedron: createGeometry(dodecahedronVertices()),
  icosahedron: createGeometry(icosahedronVertices()),
};

function rotateAndProject(
  [x, y, z]: Vec3,
  rx: number,
  ry: number,
  rz: number,
) {
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = y * cosX - z * sinX;
  const z1 = y * sinX + z * cosX;

  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = x * cosY + z1 * sinY;
  const z2 = -x * sinY + z1 * cosY;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  const x3 = x2 * cosZ - y1 * sinZ;
  const y3 = x2 * sinZ + y1 * cosZ;

  const perspective = CAMERA_FOV / (CAMERA_FOV + z2);

  return {
    x: CENTER + x3 * SCALE * perspective,
    y: CENTER + y3 * SCALE * perspective,
    z: z2,
  };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeFrame(state: WireframeFrameState) {
  const geometry = GEOMETRIES[state.shape];
  const clampedDraw = Math.min(1, Math.max(0, state.drawProgress));
  const clampedOpacity = Math.min(1, Math.max(0, state.opacity ?? 1));
  const activeThird = state.highlightThird ?? null;
  const weights: readonly [number, number, number] = state.highlightWeights ?? [
    activeThird === 0 ? 1 : 0,
    activeThird === 1 ? 1 : 0,
    activeThird === 2 ? 1 : 0,
  ];
  const maxHighlight = Math.max(weights[0], weights[1], weights[2]);
  const edgeCount = geometry.edges.length;

  const projected = geometry.vertices.map((v) =>
    rotateAndProject(v, state.rotationX, state.rotationY, state.rotationZ),
  );

  const edgeSegments = geometry.edges
    .map(([fromIdx, toIdx], edgeIdx) => {
      const a = projected[fromIdx];
      const b = projected[toIdx];
      const avgZ = (a.z + b.z) / 2;
      const depthRatio = Math.min(1, Math.max(0, (1 - avgZ) / 2));
      const group = Math.min(2, Math.floor((edgeIdx * 3) / edgeCount));
      const groupWeight = Math.min(1, Math.max(0, weights[group]));
      const dimFactor = 1 - maxHighlight * 0.78;
      const baseOpacity = 0.28 + depthRatio * 0.68;
      const targetOpacity =
        baseOpacity * dimFactor + (Math.max(0.92, baseOpacity) - baseOpacity * dimFactor) * groupWeight;
      const mixPercent = Math.round(groupWeight * 100);

      return {
        key: `${fromIdx}-${toIdx}`,
        x1: round(a.x),
        y1: round(a.y),
        x2: round(b.x),
        y2: round(b.y),
        avgZ,
        stroke:
          mixPercent <= 0
            ? 'currentColor'
            : mixPercent >= 100
              ? 'var(--color-atmosphere)'
              : `color-mix(in srgb, var(--color-atmosphere) ${mixPercent}%, currentColor)`,
        strokeOpacity: round(targetOpacity * clampedOpacity),
        strokeWidth: round(0.9 + depthRatio * 0.5 + groupWeight * 0.85),
        dashOffset: round(1 - clampedDraw),
      };
    })
    .sort((a, b) => b.avgZ - a.avgZ);

  const dots = projected.map((pt, idx) => {
    const depthRatio = Math.min(1, Math.max(0, (1 - pt.z) / 2));
    const dotDim = 1 - maxHighlight * 0.68;
    return {
      key: idx,
      cx: round(pt.x),
      cy: round(pt.y),
      r: round(1.25 + depthRatio * 1.1),
      fillOpacity: round(
        (0.3 + depthRatio * 0.65) * clampedDraw * clampedOpacity * dotDim,
      ),
    };
  });

  return { edgeSegments, dots };
}

/**
 * Updates an existing WireframeShape <svg> element in place so 60fps rotation
 * and line-draw transitions do not trigger React re-renders.
 */
export function syncWireframeSvg(
  svg: SVGSVGElement,
  state: WireframeFrameState,
): void {
  const { edgeSegments, dots } = computeFrame(state);

  if (svg.dataset.wireframeShape !== state.shape) {
    svg.dataset.wireframeShape = state.shape;
    svg.replaceChildren();

    for (let i = 0; i < edgeSegments.length; i += 1) {
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('stroke', 'currentColor');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('pathLength', '1');
      line.setAttribute('stroke-dasharray', '1');
      svg.appendChild(line);
    }

    for (let i = 0; i < dots.length; i += 1) {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('fill', 'currentColor');
      svg.appendChild(circle);
    }
  }

  const lines = svg.querySelectorAll('line');
  for (let i = 0; i < edgeSegments.length; i += 1) {
    const line = lines[i];
    const edge = edgeSegments[i];
    if (!line) break;
    line.setAttribute('x1', String(edge.x1));
    line.setAttribute('y1', String(edge.y1));
    line.setAttribute('x2', String(edge.x2));
    line.setAttribute('y2', String(edge.y2));
    line.setAttribute('stroke', edge.stroke);
    line.setAttribute('stroke-opacity', String(edge.strokeOpacity));
    line.setAttribute('stroke-width', String(edge.strokeWidth));
    line.setAttribute('stroke-dashoffset', String(edge.dashOffset));
  }

  const circles = svg.querySelectorAll('circle');
  for (let i = 0; i < dots.length; i += 1) {
    const circle = circles[i];
    const dot = dots[i];
    if (!circle) break;
    circle.setAttribute('cx', String(dot.cx));
    circle.setAttribute('cy', String(dot.cy));
    circle.setAttribute('r', String(dot.r));
    circle.setAttribute('fill-opacity', String(dot.fillOpacity));
  }
}

export function WireframeShape({
  shape,
  rotationX,
  rotationY,
  rotationZ,
  drawProgress = 1,
  highlightThird = null,
  className,
  svgRef,
}: WireframeShapeProps) {
  const fallbackAngles = DEFAULT_WIREFRAME_ANGLES[shape];
  const { edgeSegments, dots } = computeFrame({
    shape,
    rotationX: rotationX ?? fallbackAngles.x,
    rotationY: rotationY ?? fallbackAngles.y,
    rotationZ: rotationZ ?? fallbackAngles.z,
    drawProgress,
    opacity: 1,
    highlightThird,
  });

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      fill="none"
      aria-hidden="true"
      className={className}
      data-wireframe-shape={shape}
    >
      {edgeSegments.map((edge) => (
        <line
          key={edge.key}
          x1={edge.x1}
          y1={edge.y1}
          x2={edge.x2}
          y2={edge.y2}
          stroke={edge.stroke}
          strokeOpacity={edge.strokeOpacity}
          strokeWidth={edge.strokeWidth}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={edge.dashOffset}
        />
      ))}
      {dots.map((dot) => (
        <circle
          key={dot.key}
          cx={dot.cx}
          cy={dot.cy}
          r={dot.r}
          fill="currentColor"
          fillOpacity={dot.fillOpacity}
        />
      ))}
    </svg>
  );
}
