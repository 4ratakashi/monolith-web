import * as THREE from 'three';

export const DEFAULT_CHAR_RAMP = ' .,:;+=*#%@';

export interface MonolithShaderPalette {
  background: THREE.Color;
  shadow: THREE.Color;
  mid: THREE.Color;
  highlight: THREE.Color;
  peak: THREE.Color;
}

function readCssToken(name: string, fallbackVar?: string): string {
  if (typeof window === 'undefined') return '';
  const styles = getComputedStyle(document.documentElement);
  const direct = styles.getPropertyValue(name).trim();
  if (direct) return direct;
  if (fallbackVar) return styles.getPropertyValue(fallbackVar).trim();
  return '';
}

function toColor(value: string): THREE.Color {
  const color = new THREE.Color();
  if (value) {
    color.set(value);
  }
  return color;
}

export function readMonolithPalette(): MonolithShaderPalette {
  return {
    background: toColor(readCssToken('--color-bg-deep', '--color-bg-canvas')),
    shadow: toColor(readCssToken('--color-bg-elevated', '--color-border-strong')),
    mid: toColor(readCssToken('--color-accent', '--color-accent-hover')),
    highlight: toColor(readCssToken('--color-accent-text', '--color-accent-soft')),
    peak: toColor(readCssToken('--color-atmosphere', '--color-text-primary')),
  };
}

function resolveCssVars(raw: string): string {
  return raw.replace(/var\(\s*(--[^,\s)]+)\s*(?:,\s*([^)]+))?\)/g, (_, name: string, fallback?: string) => {
    const value = readCssToken(name);
    return value || (fallback ? fallback.trim() : '');
  });
}

export function createCharAtlasTexture(ramp: string = DEFAULT_CHAR_RAMP): {
  texture: THREE.CanvasTexture;
  charCount: number;
} {
  const safeRamp = ramp.length > 0 ? ramp : DEFAULT_CHAR_RAMP;
  const charCount = safeRamp.length;
  const glyphWidth = 32;
  const glyphHeight = 48;

  const canvas = document.createElement('canvas');
  canvas.width = charCount * glyphWidth;
  canvas.height = glyphHeight;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const rawMonoFont = readCssToken('--font-mono');
    const resolvedFont = rawMonoFont.includes('var(') ? resolveCssVars(rawMonoFont) : rawMonoFont;
    ctx.font = `600 34px ${resolvedFont || 'monospace'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Glyph alpha is read by the ASCII shader; final colors come from token uniforms.
    ctx.fillStyle = readCssToken('--color-text-inverse', '--color-text-primary');

    for (let i = 0; i < charCount; i++) {
      ctx.fillText(safeRamp[i], i * glyphWidth + glyphWidth / 2, glyphHeight / 2 + 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return { texture, charCount };
}
