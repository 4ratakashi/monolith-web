export const asciiVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const asciiFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uScene;
  uniform sampler2D uAtlas;
  uniform vec2 uResolution;
  uniform float uCellSize;
  uniform float uCharCount;
  uniform vec3 uBgColor;
  uniform vec3 uShadowColor;
  uniform vec3 uMidColor;
  uniform vec3 uHighlightColor;
  uniform vec3 uPeakColor;
  uniform float uContrast;
  uniform float uReveal;
  uniform float uTime;

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float luminance(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  vec3 dynamicGradient(float t, vec2 cellUv) {
    float wave = clamp(t * 0.85 + cellUv.y * 0.15, 0.0, 1.0);
    vec3 c1 = mix(uShadowColor, uMidColor, smoothstep(0.0, 0.42, wave));
    vec3 c2 = mix(c1, uHighlightColor, smoothstep(0.35, 0.72, wave));
    return mix(c2, uPeakColor, smoothstep(0.68, 1.0, wave));
  }

  void main() {
    vec2 cellPx = vec2(uCellSize, uCellSize * 1.35);
    vec2 grid = max(uResolution / cellPx, vec2(1.0));
    vec2 cellIndex = floor(vUv * grid);
    vec2 cellUv = (cellIndex + 0.5) / grid;
    vec2 localUv = fract(vUv * grid);

    // Bottom-to-top particle assembly reveal driven by uReveal (0 -> 1).
    float cellNoise = hash21(cellIndex);
    float band = 0.22;
    float revealThreshold = cellUv.y + (cellNoise - 0.5) * 0.14;
    float revealFront = uReveal * (1.0 + band * 1.4) - band * 0.2;
    float assemble = smoothstep(revealFront, revealFront - band, revealThreshold);
    float edgeSpark = smoothstep(0.0, 0.18, assemble) * (1.0 - smoothstep(0.35, 0.95, assemble));

    if (assemble <= 0.001) {
      gl_FragColor = vec4(uBgColor, 1.0);
      return;
    }

    // Average a small cross-kernel inside the cell to preserve architectural silhouette.
    vec2 stepUv = 0.25 / grid;
    vec3 s0 = texture2D(uScene, cellUv).rgb;
    vec3 s1 = texture2D(uScene, cellUv + vec2(stepUv.x, 0.0)).rgb;
    vec3 s2 = texture2D(uScene, cellUv - vec2(stepUv.x, 0.0)).rgb;
    vec3 s3 = texture2D(uScene, cellUv + vec2(0.0, stepUv.y)).rgb;
    vec3 s4 = texture2D(uScene, cellUv - vec2(0.0, stepUv.y)).rgb;
    vec3 sceneColor = (s0 * 2.0 + s1 + s2 + s3 + s4) / 6.0;

    float lum = luminance(sceneColor);
    float shaped = clamp(pow(max(lum, 0.0), 0.92) * uContrast, 0.0, 1.0);

    // Slight particle drift/flicker only along the leading assembly edge while entering.
    if (edgeSpark > 0.01 && shaped > 0.025) {
      float pulse = 0.65 + 0.35 * sin(uTime * 16.0 + cellNoise * 24.0);
      shaped = clamp(mix(shaped, max(shaped, pulse * 0.85), edgeSpark * 0.65), 0.0, 1.0);
    }

    if (shaped < 0.03) {
      gl_FragColor = vec4(uBgColor, 1.0);
      return;
    }

    float maxIndex = max(uCharCount - 1.0, 1.0);
    float jitter = (cellNoise - 0.5) * edgeSpark * 3.0;
    float charIdx = clamp(floor(shaped * maxIndex + 0.5 + jitter), 0.0, maxIndex);
    float atlasU = (charIdx + localUv.x) / max(uCharCount, 1.0);
    float glyphAlpha = texture2D(uAtlas, vec2(atlasU, localUv.y)).a;

    vec3 ink = dynamicGradient(shaped, cellUv);
    ink = mix(ink, uPeakColor, edgeSpark * 0.55);

    float visibility = glyphAlpha * smoothstep(0.03, 0.12, shaped) * assemble;
    vec3 finalColor = mix(uBgColor, ink, visibility);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;
