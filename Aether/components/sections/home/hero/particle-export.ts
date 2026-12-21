import type { ParticleConfig } from './HeroParticleIcon';

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const buffer = new ArrayBuffer(total);
  const output = new Uint8Array(buffer);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

export function buildMinimalZip(files: Array<{ name: string; content: string }>): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = encoder.encode(file.content);
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, 0, true);
    localView.setUint16(12, 0, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, dataBytes.length, true);
    localView.setUint32(22, dataBytes.length, true);
    localView.setUint16(26, nameBytes.length, true);
    localView.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, dataBytes.length, true);
    centralView.setUint32(24, dataBytes.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, localOffset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    localOffset += localHeader.length + dataBytes.length;
  }

  const centralDirectory = concatBytes(centralParts);
  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralDirectory.length, true);
  endView.setUint32(16, localOffset, true);
  endView.setUint16(20, 0, true);

  return new Blob([concatBytes([...localParts, centralDirectory, endRecord])], {
    type: 'application/zip',
  });
}

export function generateParticleSnippet(config: ParticleConfig): string {
  return `import { HeroParticleIcon, type ParticleConfig } from './HeroParticleIcon';

export const particleConfig: ParticleConfig = {
  density: ${config.density},
  size: ${Number(config.size.toFixed(2))},
  repulsion: ${Number(config.repulsion.toFixed(1))},
  glow: ${Number(config.glow.toFixed(2))},
  colorMode: '${config.colorMode}',
  customColor: '${config.customColor}',
  gradientEnd: '${config.gradientEnd}',
  gradientAngle: ${config.gradientAngle},
};

export function ParticlePreview() {
  return <HeroParticleIcon active config={particleConfig} />;
}
`;
}

function generateReadme(config: ParticleConfig): string {
  const colorSummary =
    config.colorMode === 'gradient'
      ? `Gradient (${config.customColor} -> ${config.gradientEnd}, ${config.gradientAngle}deg)`
      : `Solid (${config.customColor})`;

  return `# AETHER Constellation Particles

Exported particle preset from the AETHER Hero editor.

## Configuration
- Density: ${config.density}%
- Size scale: ${config.size.toFixed(2)}x
- Repulsion: ${config.repulsion.toFixed(1)}
- Glow: ${Math.round(config.glow * 100)}%
- Color: ${colorSummary}
- Twinkle & burst: enabled by default in \`HeroParticleIcon.tsx\`

## Usage
1. Install \`three\` (and \`@types/three\` if using TypeScript).
2. Copy \`HeroParticleIcon.tsx\`, \`HeroParticleIcon.module.css\`, and \`particle-preset.tsx\` into your project.
3. Supply your SVG asset path at \`/assets/images/hero/aether-icon.svg\` (or update \`HERO_SVG_SRC\`).
`;
}

export function downloadParticleZip(config: ParticleConfig): void {
  const zipBlob = buildMinimalZip([
    {
      name: 'particle-preset.tsx',
      content: generateParticleSnippet(config),
    },
    {
      name: 'config.json',
      content: `${JSON.stringify(config, null, 2)}\n`,
    },
    {
      name: 'README.md',
      content: generateReadme(config),
    },
  ]);

  const url = URL.createObjectURL(zipBlob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'aether-particles.zip';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
