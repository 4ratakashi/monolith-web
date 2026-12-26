export type WireframeShapeKind =
  | 'cube'
  | 'octahedron'
  | 'dodecahedron'
  | 'icosahedron';

export interface WireframeShapeProps {
  shape: WireframeShapeKind;
  rotationX?: number;
  rotationY?: number;
  rotationZ?: number;
  drawProgress?: number;
  className?: string;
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

const DEFAULT_ANGLES: Record<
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

export function WireframeShape({
  shape,
  rotationX,
  rotationY,
  rotationZ,
  drawProgress = 1,
  className,
}: WireframeShapeProps) {
  const geometry = GEOMETRIES[shape];
  const fallbackAngles = DEFAULT_ANGLES[shape];
  const rx = rotationX ?? fallbackAngles.x;
  const ry = rotationY ?? fallbackAngles.y;
  const rz = rotationZ ?? fallbackAngles.z;
  const clampedDraw = Math.min(1, Math.max(0, drawProgress));

  const projected = geometry.vertices.map((v) =>
    rotateAndProject(v, rx, ry, rz),
  );

  const edgeSegments = geometry.edges
    .map(([fromIdx, toIdx]) => {
      const a = projected[fromIdx];
      const b = projected[toIdx];
      const avgZ = (a.z + b.z) / 2;
      return {
        key: `${fromIdx}-${toIdx}`,
        x1: round(a.x),
        y1: round(a.y),
        x2: round(b.x),
        y2: round(b.y),
        avgZ,
      };
    })
    .sort((a, b) => b.avgZ - a.avgZ);

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      fill="none"
      aria-hidden="true"
      className={className}
      data-wireframe-shape={shape}
    >
      {edgeSegments.map((edge) => {
        // Map depth z in [-1, 1] (back to front) to subtle opacity hierarchy.
        const depthRatio = Math.min(1, Math.max(0, (1 - edge.avgZ) / 2));
        const strokeOpacity = round(0.28 + depthRatio * 0.68);
        const strokeWidth = round(0.9 + depthRatio * 0.5);

        return (
          <line
            key={edge.key}
            x1={edge.x1}
            y1={edge.y1}
            x2={edge.x2}
            y2={edge.y2}
            stroke="currentColor"
            strokeOpacity={strokeOpacity}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={round(1 - clampedDraw)}
          />
        );
      })}
      {projected.map((pt, idx) => {
        const depthRatio = Math.min(1, Math.max(0, (1 - pt.z) / 2));
        return (
          <circle
            key={idx}
            cx={round(pt.x)}
            cy={round(pt.y)}
            r={round(1.25 + depthRatio * 1.1)}
            fill="currentColor"
            fillOpacity={round((0.3 + depthRatio * 0.65) * clampedDraw)}
          />
        );
      })}
    </svg>
  );
}
