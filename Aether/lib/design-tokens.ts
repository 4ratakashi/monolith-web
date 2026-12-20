// Resolves design-token references (var(), color-mix()) into concrete color
// and font-family strings for imperative paths — Framer Motion tweens, canvas,
// WebGL uniforms — which cannot interpolate CSS custom properties directly.

let probe: HTMLDivElement | null = null
const colorCache = new Map<string, string>()
const fontCache = new Map<string, string>()

function getProbe(): HTMLDivElement | null {
    if (typeof document === "undefined") return null
    if (!probe) {
        probe = document.createElement("div")
        probe.setAttribute("aria-hidden", "true")
        probe.style.display = "none"
        document.body.appendChild(probe)
    }
    return probe
}

const DIRECT_COLOR = /^(#[0-9a-f]|rgba?\(|hsla?\(|color\(|transparent|currentcolor)/i

export function resolveColor(value: string): string {
    if (!value) return value
    if (DIRECT_COLOR.test(value.trim())) return value
    if (typeof window === "undefined") return value
    const cached = colorCache.get(value)
    if (cached) return cached
    const el = getProbe()
    if (!el) return value
    el.style.color = ""
    el.style.color = value
    const resolved = getComputedStyle(el).color
    const out = resolved && resolved !== "rgba(0, 0, 0, 0)" ? resolved : value
    colorCache.set(value, out)
    return out
}

export function resolveFontFamily(value: string): string {
    if (!value || typeof window === "undefined") return value
    const cached = fontCache.get(value)
    if (cached) return cached
    const el = getProbe()
    if (!el) return value
    el.style.fontFamily = ""
    el.style.fontFamily = value
    const resolved = getComputedStyle(el).fontFamily
    const out = resolved || value
    fontCache.set(value, out)
    return out
}
