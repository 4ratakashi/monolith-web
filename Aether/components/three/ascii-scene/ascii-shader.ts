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

  varying vec2 vUv;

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

    if (shaped < 0.03) {
      gl_FragColor = vec4(uBgColor, 1.0);
      return;
    }

    float maxIndex = max(uCharCount - 1.0, 1.0);
    float charIdx = floor(shaped * maxIndex + 0.5);
    float atlasU = (charIdx + localUv.x) / max(uCharCount, 1.0);
    float glyphAlpha = texture2D(uAtlas, vec2(atlasU, localUv.y)).a;

    vec3 ink = dynamicGradient(shaped, cellUv);
    vec3 finalColor = mix(uBgColor, ink, glyphAlpha * smoothstep(0.03, 0.12, shaped));

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;
