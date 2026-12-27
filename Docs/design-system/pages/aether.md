# Aether — Product, Design & Implementation Specification

> **Project:** Aether — Public Portfolio  
> **Positioning:** Creative Developer / Digital Designer / Visual Storyteller  
> **Visual identity:** Cosmic Editorial × Swiss Modern  
> **Status:** Design specification — implementation status is stated per area  
> **Primary scope:** Home page, followed by About, Work, and Contact  
>
> This document defines the intended experience and implementation direction for Aether. It is a planning and handoff document, not proof that every described feature is already implemented. Existing routes and files are recorded separately from proposed work.

---

## 1. Project overview

Aether is the public-facing portfolio and creative space within the monorepo. It presents selected work across development, 3D, illustration, and graphic design through an editorial, atmospheric, and highly interactive experience.

Aether should communicate capability through the work itself rather than relying on a long personal biography. The interface may be experimental, but navigation, hierarchy, and readability must remain controlled.

### 1.1 Product principles

- **Work-led storytelling:** projects and visual outcomes take priority over lengthy self-description.
- **Cross-disciplinary identity:** Development, 3D, Illustration, and Graphic Design receive equal visual importance.
- **Experimental, not chaotic:** interactions may be expressive, but should never obstruct reading or navigation.
- **Performance-aware visuals:** complex visual effects must have adaptive quality and graceful fallbacks.
- **Shared design language:** Aether uses the existing monorepo design tokens and global visual foundations.
- **Clear separation of responsibilities:** Aether presents work; Oracle publishes technical articles, problem-solving notes, and written knowledge.

### 1.2 Scope and route structure

Verified route structure:

```text
Aether/app/(main)/
├── page.tsx
├── about/
│   └── page.tsx
├── contact/
│   └── page.tsx
└── projects/
    ├── page.tsx
    ├── development/
    │   └── page.tsx
    ├── design/
    │   └── page.tsx
    └── [slug]/
        └── page.tsx
```

The exact route tree must be checked against the repository before implementation. The structure above records the currently documented routes, not a mandate to rename or reorganize files.

Internationalization:

```text
Aether/messages/
├── en.json
└── id.json
```

Aether uses `next-intl`. Oracle remains single-language unless its own specification changes.

---

## 2. Global visual direction

### 2.1 Art direction

**Cosmic Editorial × Swiss Modern**

The visual language combines a restrained editorial layout with atmospheric digital environments and technical interface details.

- Deep, dark visual foundation with controlled atmospheric lighting.
- Exposed hairline grid and precise alignment.
- Monumental display typography balanced with readable editorial text.
- Asymmetric compositions and deliberate negative space.
- Modular layouts with shared borders and minimal unnecessary gaps.
- Atmospheric aurora treatment used selectively rather than as constant decoration.
- Liquid-glass treatment reserved for selected controls where it improves hierarchy.
- Sharp, technical framing where appropriate; do not force the exposed-grid treatment onto every page.

### 2.2 Existing color-token policy — mandatory

**Do not create, rename, replace, extend, or locally redefine color tokens for Aether.**

The existing global token system is the sole source of truth for colors. Before styling any component:

1. Read the current token definitions in `foundations/tokens.md` and the relevant theme/style files.
2. Reuse the existing semantic and primitive tokens as intended.
3. Use existing token aliases for backgrounds, surfaces, borders, text, accents, gradients, and states.
4. If a visual reference contains a color that is not represented in the token system, adapt the treatment using existing tokens instead of introducing a new color.
5. Do not hardcode hex, RGB, HSL, or arbitrary Tailwind color values in Aether components when an existing token is available.
6. Do not add a new gradient token simply to support the Hero visual. Compose the gradient from existing approved tokens.
7. If a genuinely missing semantic role is discovered, document the gap and request a design-system decision. Do not silently add a token.

This policy applies to CSS, Tailwind classes, GLSL uniforms, canvas rendering, WebGL materials, loading states, and fallback visuals. Shader colors must be supplied from the existing token/theme values or their approved runtime equivalents.

### 2.3 Typography

Existing font direction:

- **ZZZ:** identity/display headlines.
- **Instrument Serif:** editorial narrative and selected expressive statements.
- **Metropolis Bold:** strong supporting headings and emphasis.
- **Montserrat:** supporting/body font where already configured.

Do not introduce another font family without a separate design decision. Maintain a clear hierarchy between monumental display type, editorial copy, labels, and utility metadata.

### 2.4 Grid and layout

- Use the existing exposed hairline grid language where it supports the content.
- Borders should use existing border tokens.
- Avoid arbitrary corner-radius changes; follow the established Aether/global component rules.
- Use asymmetry intentionally, not at the cost of scanning order.
- Use fluid typography and spacing with `clamp()` where appropriate.
- Desktop layouts may use a 12-column grid; collapse into a readable single-column flow on small screens.
- Keep section labels, indices, captions, and technical metadata visually subordinate to primary content.

---

## 3. Shared application shell

### 3.1 Navbar

**Current state (2026-12-26):** Aether memakai navbar lokal khusus Aether (`AetherNavbarClient`) dengan kerangka mega menu bersama `MegaMenuPanel` dari `@kairoshi/ui` (`Packages/ui/src/Navbar/**`, kembali *locked* pasca task).

- Sticky `60px` full-width (`width: 100%`), tanpa garis grid vertikal internal (hanya hairline bawah `var(--color-border)`).
- Komposisi awal (desktop): logo kiri, menu tengah (`HOME`, mega menu `PROJECTS`, `LABS`, `PROFILE`, `GET IN TOUCH`) memakai animasi hover `RollingText` (di-import langsung dari `Aether/components/typography/rolling-text/RollingText.tsx`), tombol translate (`EN`/`ID`) dan ikon GitHub di kanan.
- **Mega Menu `Projects`:** memakai `MegaMenuPanel` selebar `max-width: 1440px`, 3 kolom dipisah hairline `1px solid var(--color-border)`, sudut tajam, warna dari token. Slide atas→bawah memakai `transform` + `clip-path` (tanpa `height`), latar halaman diredupkan, `prefers-reduced-motion: reduce` langsung tampil statis. Buka saat hover (`150ms`) atau keyboard tanpa celah hover; tutup dengan `Escape` (fokus balik ke trigger), klik luar, fokus keluar, `scroll`, atau saat navbar menciut ke hamburger.
  - Kolom 1: Card **Development** (project terbaru dari `getLatestProjects(2)` via `server-api.ts`, tautan ke `/projects/development`).
  - Kolom 2: Card **Creativity** (project ke-2 bila tersedia atau tampilan cadangan sampai API `/projects` memiliki field `category`, tautan ke `/projects/design`).
  - Kolom 3: tautan `View Archive` (`/projects`) dan daftar disiplin `Developer`, `3D`, `Illustration`, `Graphic Design` (teks biasa).
  - Props `MegaMenuPanel`: `{ id, isOpen, onClose, columns, ariaLabel, topOffset, onMouseEnter, onMouseLeave }`.
- **Scroll → Hamburger (desktop & mobile):** saat `scrollY > 80px` (atau layar `< 1024px`), menu teks melipat keluar, mega menu tertutup otomatis, dan tombol hamburger tampil.
- **Staggered Menu drawer:** 3 blok container berlapis (`--color-bg-deep`, `--color-accent`, `--color-bg-surface`) meluncur bergiliran (`cubic-bezier(0.76, 0, 0.24, 1)`) dari kanan dan menumpuk dengan offset kedalaman; `Projects` tampil sebagai **accordion ringkas** berisi tautan `Development`, `Design`, `View Archive`, dan teks disiplin.
- Aksesibilitas & fallback: `Escape` menutup dan mengembalikan fokus ke tombol hamburger/trigger, klik backdrop menutup, `inert` saat tertutup, `prefers-reduced-motion: reduce` langsung tampil statis.

**Files:** `Aether/components/layout/navbar/{Navbar.tsx,NavbarClient.tsx,Navbar.module.css}`, `Aether/lib/server-api.ts`.

### 3.2 Global interaction layer

The following are intended global features, subject to implementation and accessibility testing:

- Custom cursor on pointer-capable devices.
- Scroll progress/section indicator.
- Consistent hover/focus feedback.
- Motion that respects `prefers-reduced-motion`.
- Native cursor and standard controls on touch devices.
- No custom cursor behavior may hide the actual interactive target or reduce accessibility.

### 3.3 Motion principles

- **Supported Primary motion signature — Block Swap:** Blok solid `--color-accent` meluncur menutup area target, konten/state berganti di balik blok saat penutupan penuh, lalu blok lanjut keluar. Dipakai sebagai pendukung bahasa gerak untuk:
  - **Munculnya teks (font/tipografi):** reveal judul, label, dan baris konten penting.
  - **Perpindahan halaman (page transitions):** transisi masuk/keluar rute Aether.
  - **Transisi antar section:** handoff visual yang konsisten sepanjang scroll Home & halaman lain.
  - **Interaksi komponen & baris:** contoh rujukan aktif ada di Section 04 Disciplines (§9).
  - Arah gerak dapat bergantian (kiri→kanan / kanan→kiri) dan dibalik saat keluar; gunakan properti GPU-composited (`transform`, `opacity`, `clip-path`).
- Motion should explain hierarchy, state, depth, or continuity.
- Avoid continuous decorative animation that competes with content.
- Angka pasti (durasi, easing, stagger, trigger viewport, budget library): lihat §3.4
  dan `Docs/design-system/motion/motion.md` — sumber kebenaran angka motion Aether.
- Use transform and opacity for common transitions where possible.
- Avoid animating layout-heavy properties unnecessarily.
- Provide reduced-motion alternatives (ganti konten/state langsung tanpa blok).
- Interactions must have keyboard and touch equivalents where applicable.

### 3.4 Motion numeric spec (canonical)

Semua angka di bawah diverifikasi dari `Aether/components/motion/` dan
`Aether/lib/motion.ts`. Drift kode vs spec dicatat di `Docs/agents/state/CURRENT.md`.

| Interaksi | Durasi | Easing | Trigger / viewport |
|---|---|---|---|
| **Block swap (motion utama: teks, halaman, section, baris)** | masuk `0.6s`, keluar `0.42s` | masuk `bootReveal` `cubic-bezier(0.76, 0, 0.24, 1)`, keluar `exit` `cubic-bezier(0.4, 0, 1, 1)` | hover/focus/tap, reveal, navigasi, transisi section |
| Entrance konten (`FadeUp`) | 0.2s | `cubic-bezier(0.16, 1, 0.3, 1)` | `whileInView` + `viewport={{ once: true, margin: "-50px" }}` |
| Clip-path sweep besar (`Reveal`) | 0.6s | token `bootReveal` `cubic-bezier(0.76, 0, 0.24, 1)` | sama |
| Text reveal per karakter (`TextReveal`) | 0.2s per karakter, stagger 0.03s antar karakter | `cubic-bezier(0.16, 1, 0.3, 1)` | `once: true` |
| Stagger list/grid (`Stagger`) | stagger child 0.08s, delay awal 0.1s | — | `once: true`, margin `-50px` |
| Micro hover/fokus | 0.15s | `cubic-bezier(0.25, 1, 0.5, 1)` atau CSS `150ms ease-out` | hover / focus |
| Exit panel / list | 0.18s | `cubic-bezier(0.4, 0, 1, 1)` | `AnimatePresence` exit |
| Ambient loop (aurora, glow) | ≥20s, linear | — | — |
| Custom cursor state change | `var(--motion-fast)` 120ms | CSS `ease-out` | hover / state |

Library budget (terkunci — jangan tambah library animasi lain):

- `framer-motion` ^12: seluruh animasi berbasis state React (entrance, exit, hover,
  popover, komponen `motion/`).
- `gsap` ^3.15 + `@gsap/react`: hanya timeline / animasi scroll-linked kompleks
  (hero intro, parallax scroll). `lenis` untuk smooth scroll.
- CSS transition: micro-interaction ringan dengan token
  `--motion-fast` 120ms / `--motion-base` 200ms / `--motion-slow` 400ms.
- Properti yang boleh dianimasikan: `transform`, `opacity`, `clip-path`.
  Dilarang menganimasikan `width`/`height`/`top`/`left`/`filter: blur()` secara
  berkelanjutan (layout/paint berat).
- `prefers-reduced-motion: reduce` → render statis: tanpa parallax, tanpa aurora
  bergerak, tanpa reveal berbasis transform.
- Loop render (canvas/particles) wajib berhenti saat elemen offscreen
  (`IntersectionObserver`) atau tab tersembunyi; DPR di-cap maksimum 2.


---

# 4. HOME — primary experience

## 4.1 Home page goals

The Home page is the primary introduction to Aether. It should quickly establish the creative identity, show representative work, communicate the four disciplines, connect the portfolio to Oracle, and provide a clear contact path.

The page should feel like a curated digital exhibition rather than a conventional résumé landing page.

### 4.2 Final section order

```text
01. Hero — Topography Icon Scene (two-panel layout)
02. Introduction — Short Positioning Statement
03. Selected Work — Four Featured Projects
04. Disciplines — Four Equal Creative Fields
05. Oracle Preview — Three Latest Articles
06. Contact CTA
07. Footer
```

The order is intentional: identity → context → proof of work → breadth → written knowledge → contact.

---

## 5. Home / Section 01 — Hero: Hairline Grid & Line Animation

**Status:** `[HAIRLINE GRID IMPLEMENTED 2026-12-26 — browser visual verification pending]`

Hero memakai grid hairline 12 kolom × 3 baris satu layar (`height: calc(100dvh - 60px)`), sudut tajam (`border-radius: 0`), sel berbagi garis `1px` (`var(--color-border)`), dengan background topografi redup di belakang:

- **Baris 1 (tipis, desktop `>= 1024px`):** `"01 — AETHER"` (kolom 1–4, `data-hero-exit="meta"`) | tombol `"Customize"` + overlay `HeroEditorSlot` (kolom 5–12, rata kanan, `data-hero-exit="card"`).
- **Baris 2 (terbesar):** daftar disiplin `Developer`, `3D`, `Illustration`, `Graphic Design` sebagai teks biasa `<ul>/<li>` bukan link dari label i18n `home.disciplines.items.*.title` (kolom 1–4, rata bawah) | `HeroParticleIcon` (kolom 5–12, state tetap via `ParticleConfigProvider`).
- **Baris 3:** judul `"Beyond the / Ordinary"` dua baris `TechText` (kolom 1–8, `data-hero-exit="title"`, `h1` sr-only tetap `"Beyond the Ordinary"`, `.titleViewport` memakai `overflow: visible` agar tepi kiri efek tidak terpotong, ukuran dihitung dari lebar kolom 1–8 & tinggi viewport agar tidak meluap di `1024px`/`360px`) | kolom 9–12 dibagi dua sub-baris dengan 1 garis horizontal: tagline `SplitText` + teks pendukung `home.hero.supporting_copy` (placeholder Lorem Ipsum menunggu data nyata) di atas (`data-hero-exit="secondary"`) dan penunjuk non-interaktif `"Scroll"` / `"Gulir"` di bawah.
- **Animasi garis sekali jalan (`~1.2s`, `cubic-bezier(0.76, 0, 0.24, 1)`):** elemen `<span aria-hidden>` `1px` di batas sel (horizontal `scaleX` kiri→kanan `0–0.45s`, vertikal `scaleY` atas→bawah `0.35–0.78s`), isi sel muncul sesudahnya (`0.76–1.20s`). Disinkronkan ke `useIntroReveal()` dengan `useRef` guard agar tidak berjalan di balik loader dan tidak berulang. Isi terlihat secara default; state tersembunyi (`data-grid-anim`) dipasang oleh JS saja dan dilepas ke `done` setelah `1240ms` agar tidak bentrok dengan GSAP `HeroIntroBridge`.
- **Padding & perataan:** `--hero-pad` seragam di semua sel sehingga seluruh teks rata kiri pada garis vertikal yang sama (kecuali tombol `Customize` rata kanan).
- **Mobile (`< 1024px`) & reduced-motion:** mobile menumpuk satu kolom dengan garis horizontal saja (`eyebrow → ikon → judul → tagline → disiplin`), tanpa `Customize`, panel editor, atau `Scroll`. `prefers-reduced-motion: reduce` langsung statis tanpa animasi garis maupun hidden state.
- **Dipertahankan:** `BgTopography` redup (`opacity: 0.65`, `glow: 0.42`, `brightness: 0.78`), `.heroBottomFade`, `HERO_SHAPE_STRENGTH = 0`, `HeroParticleIcon`, efek `TechText`, panel `HeroEditorSlot`, dan hook `data-hero-exit` untuk `HeroIntroBridge.tsx`.

Catatan sebelumnya (2026-12-20, dua-panel + emboss topografi) digantikan oleh tata letak poster
di atas. Detail particle editor tetap berlaku:
- **Particle Editor Panel (`HeroEditorSlot.tsx`, update 2026-12-21):** menggantikan placeholder
  di kanan bawah panel kanan. Tetap memakai renderer **Three.js** (`HeroParticleIcon.tsx`) dengan
  single-pass `ShaderMaterial` bergaya **constellation / rasi bintang** (3.766 titik maks:
  1.105 tepi/sudut + 2.661 interior). Gaya panel: grid hairline tipis, label monospace kecil,
  sudut tegas (`border-radius: 0`), dan warna murni dari token runtime:
  - Prioritas sampling sekali saat load: **sudut → tepi → interior** (diacak per kelompok) agar
    siluet ikon tetap tajam walau renggang.
  - Variasi ukuran: ~72% kecil, ~23% sedang, ~5% bintang terang lebih besar dengan glow lebih kuat.
  - Twinkle halus per partikel (siklus 1.5–5s, opacity min ≥0.35, fase & kecepatan di-seed sekali
    tanpa `Math.random` tiap frame), idle drift sangat kecil, tanpa garis antar titik.
  - Baris atas: `COLOR` (3 swatch token: `--color-text-primary`, `--color-accent-text`,
    `--color-atmosphere` + tombol `+` custom Hex & Gradasi akurat dengan mode `Solid | Gradient`,
    2 stop hex + native picker + sudut `0°–360°`, diinterpolasi dalam ruang sRGB di shader) |
    tombol `Reset` (kembali halus ke default).
  - Klik pada area partikel memicu burst radial (melesat menjauh & memudar ~0.48s) lalu kembali
    membentuk siluet secara lambat (~2.6s ease-out).
  - Intro assembly diperpanjang (2.8s) dengan sebaran awal jauh lebih luas & renggang
    (radius 2.4–9.2 unit, z scatter lebih dalam) dan fade-in halus.
  - Baris bawah panel: `Copy Code` (menyalin preset React + Three.js ke clipboard) dan
    `Download ZIP` (unduh `aether-particles.zip` lewat PKZIP writer internal tanpa dependency baru).
  - Kiri (`PARTICLES`): `Density` (25%–100%, default 55% ≈ 2.071 titik; partikel muncul/hilang
    dengan fade per-titik), `Size` (skala 0.50×–2.00×, default 1.00×; proporsi ukuran terjaga).
  - Kanan (`EFFECTS`): `Repulsion` (0.0–2.5×, default 1.0×; radius & spring/damping tetap),
    `Glow` (0%–100%, default 45%; memakai satu `CanvasTexture` radial-gradient 64×64 yang di-cache
    dalam satu pass shader — tanpa `shadowBlur` per partikel).
  - Perubahan kontrol di-apply langsung lewat `ref` tanpa sampling ulang SVG atau remount canvas.
  - Semua label dilokalisasi via `next-intl` (`home.hero.editor.*` di `en.json`/`id.json`),
    mendukung keyboard (`aria-pressed`, `<label htmlFor>`, `--color-focus-ring`), sentuhan di
    mobile (`touch-action: pan-y`, reset saat `pointerup`/`pointercancel`), pause offscreen/hidden,
    dan `prefers-reduced-motion` (tanpa twinkle/idle/repulsion, tetap merespons perubahan parameter).
- **Tanpa divider:** garis hairline vertikal di batas kolom 5/6 dihapus (keputusan user
  2026-12-20); grid hairline lengkap juga tidak dipasang.
- **Responsif:** < 1024px panel ditumpuk — teks di atas, icon particle + panel editor satu kolom
  di bawah.
- **Navbar shell:** navbar Aether kini sticky (bukan fixed overlay), sehingga hero memakai
  `min-height: calc(100dvh - 60px)` agar tetap satu viewport penuh di bawah rail navbar.
- Label meta `RENDER / PARTICLE` tetap tidak dipakai (tidak akurat setelah particle dihapus);
  koordinat dipertahankan sebagai meta kecil di panel kanan.

Sub-bagian §5.1–§5.10 dan §6 di bawah dipertahankan sebagai referensi historis arah sebelumnya,
bukan mandat implementasi.

### 5.1 Concept

Instead of a 3D ASCII megastructure (removed due to rendering complexity and asset weight), the Hero renders a curated **SVG illustration** that is sampled and processed into an interactive **Particle Cloud**.

Creative direction:

> Form distilled into light and points — an SVG silhouette reimagined as a living particle field.

The particle cloud should feel atmospheric, architectural, and restrained, preserving the recognizable silhouette of the source SVG while staying crisp and lightweight across devices.

### 5.2 Composition

Use an asymmetric, editorial split:

- One side: monumental headline, concise supporting statement, and primary CTA.
- Other side / dominant visual area: interactive SVG particle cloud.
- Small metadata: location/context, scene state, discipline label, or scroll cue.
- Maintain sufficient room for the visual stage; it should occupy approximately 55–65% of the desktop Hero's visual emphasis when the composition allows.
- On mobile, stack headline, supporting copy, particle cloud visual, and CTA in a readable order.

The exact side placement may be tuned to the existing page grid. Do not treat the percentage as a rigid breakpoint-independent rule.

### 5.3 Hero copy direction

Use a creative slogan rather than a rigid job-title headline. The headline should be distinctive, concise, and visually strong. The supporting copy should explain the intersection of technology, design, and visual expression in a general voice rather than an extended first-person biography.

Working copy direction (not final locked copy):

- Headline: **“Where Ideas Take Form.”**
- Supporting statement: “Exploring the intersection of technology, design, and visual expression.”
- Primary CTA: **Explore Work**
- Secondary/utility cue: **Scroll to Explore**

Copy must be localized through the existing `en.json` and `id.json` message files.

### 5.4 Particle cloud rendering behavior

- Sample particle coordinates directly from the source SVG (rasterized offscreen via HTML Canvas 2D or path sampling).
- Preserve the SVG's silhouette, density hierarchy, and focal contours.
- Keep particle count adaptable to viewport size and device capability.
- Avoid excessive flicker, chaotic jitter, or heavy continuous distortion that obscures the form.
- Respect `prefers-reduced-motion` by rendering a static, settled particle field or clean SVG fallback.

### 5.5 Dynamic color behavior

- Use the existing Aether/global MONOLITH color tokens as the sole color source (read at runtime via CSS custom properties).
- Map particle brightness, depth, or density across the approved background → surface → accent → highlight tokens.
- Preserve readable contrast against the dark Hero background.
- Do not add a new cyan, violet, blue, or other color token specifically for this effect.

### 5.6 Interaction

Candidate behaviors (to be tuned once the SVG asset is ready):

- Subtle idle drift/breathing motion.
- Bounded pointer repulsion or parallax on pointer-capable devices.
- Soft entrance assembly animation on load.
- Optional scroll-linked parallax or fade.

Keep interactions restrained so they support hierarchy without competing with typography or navigation.

### 5.7 Technical architecture

Use a lightweight 2D Canvas rendering pipeline (no Three.js / React Three Fiber / WebGL / GLB / Draco dependencies):

```text
Source SVG asset (author-supplied)
        ↓
Offscreen Canvas / path sampling
        ↓
Normalized particle cloud data (position, weight, opacity)
        ↓
Token-driven 2D Canvas particle renderer
        ↓
Hero SVG Particle Cloud output
```

Implement the renderer as a reusable component (e.g. `ParticleCloudScene`) rather than hardcoding it into the Home Hero. Accept explicit configuration for SVG source, particle density/sampling step, particle size, motion sensitivity, and fallback behavior.

### 5.8 React Bits usage

React Bits is a source of selected reusable interaction/component ideas, not the primary animation system.

Potential use cases:

- Text reveal or split-text entrance for the Hero headline.
- Subtle animated text/label treatment.
- Pointer-follow or magnetic CTA behavior, if it remains accessible.
- Small visual transitions between Hero content states.

For each selected React Bits component:

1. Inspect its implementation and dependencies.
2. Reuse only the behavior that fits Aether.
3. Adapt styling to existing tokens.
4. Avoid importing unrelated demo palettes or global styles.
5. Check bundle impact, accessibility, reduced-motion behavior, and mobile behavior.
6. Do not add a component merely because it is visually impressive.

The exact React Bits components are to be selected during implementation after checking the current library/catalog and project compatibility.

### 5.9 Loading, fallback, and failure states

The Hero must not block the entire page while the SVG is being sampled into particles.

Progressive experience:

1. Render the page shell, headline, copy, and CTA immediately.
2. Display a restrained token-based placeholder (or the static SVG once supplied).
3. Sample the SVG into particle cloud data asynchronously.
4. Transition smoothly into the live particle field when ready.
5. If canvas rendering or SVG loading fails, retain a meaningful static fallback and all page content.

Fallbacks must use existing design tokens and remain visually integrated with the Hero.

### 5.10 Performance and responsive quality

- Cap device pixel ratio (DPR) on high-density displays.
- Adjust sampling stride / particle count for desktop, tablet, and mobile.
- Pause animation loop when the Hero is offscreen (`IntersectionObserver`) or the tab is hidden.
- Render a static frame when `prefers-reduced-motion: reduce` is active.
- Keep the source SVG clean and compact (minimal unnecessary filters, embedded bitmaps, or redundant paths).

---

## 6. Hero SVG asset guidelines

**Status:** `[AWAITING SOURCE SVG ASSET]`

The previous Blender megastructure / GLB / Draco 3D pipeline has been **removed** from the codebase (`Aether/components/three/`, `Aether/public/draco/`, `Aether/public/models/`, and Three.js/R3F dependencies).

### 6.1 Expected source asset

- Format: clean vector **SVG** with a clear `viewBox`.
- Composition: strong silhouette and contrast so sampled particle points remain recognizable at desktop and mobile densities.
- Avoid embedded raster images (`<image>`), excessive blur filters, or overly thin hairline strokes that disappear during sampling.
- Suggested delivery path (confirm when asset is added): `Aether/public/assets/hero/` or `Packages/assets/`.

### 6.2 Acceptance criteria

The SVG particle cloud asset is acceptable when:

- The main silhouette remains recognizable as particles at desktop and mobile densities.
- Particle count stays smooth on representative devices (no dropped frames during scroll or pointer interaction).
- Colors derive strictly from existing MONOLITH tokens.
- Reduced-motion and static fallback states render cleanly.

---

## 7. Home / Section 02 — Introduction

**Status:** `[ZIG-ZAG STAGE IMPLEMENTED — 5 normal-flow 80vh blocks, sticky scrubbed 3D wireframe with crossfade, per-block staggered enter/exit, converging CTAs; browser visual verification pending]`

### Concept (Zig-Zag Normal-Flow Layout)

Introduce Aether across an opener block (`00`) and four alternating editorial steps (`01–04`) in normal document flow (`min-height: 80vh`) without photography, center divider lines, or the old 4-dot indicator. Remains separate from `HeroIntroBridge`.

| Block | Step | Text Position | 3D Wireframe (SVG) | Background line pattern |
|---|---|---|---|---|
| 00 | Opener (eyebrow, statement, name, role) | Left (shape right) | Cube | None (empty) |
| 01 | Understand / Pahami | Left (shape right) | Cube (stays right) | Grid |
| 02 | Structure / Susun | Right (shape left) | Octahedron | Orbit |
| 03 | Shape / Bentuk | Left (shape right) | Dodecahedron | Constellation |
| 04 | Refine / Rapikan | Right (shape left) | Icosahedron | Concentric circles |

- **Mirrored desktop grid (`>= 1024px`):** two equal columns (`repeat(2, minmax(0, 1fr))`). Right-side text (`02`/`04`) is the reference column width (`min(100%, 36ch)`) and padding offset from the center line; left-side text (`00`/`01`/`03`) mirrors that exact box position (`align-items: flex-end` on `.textPanel`, `text-align: left` inside the mirrored column).
- **Sticky backdrop (patterns + 1 wireframe instance):** `.stickyZone` wraps `.stickyBackdrop` (`position: sticky; top: 60px; height: calc(100dvh - 60px); z-index: 0; pointer-events: none`) and `.blocksFlow` (`00` and `01–04` only, `margin-top: calc(-1 * (100dvh - 60px)); z-index: 2`), so the 3D shape never overlays text even while crossing sides. The opener (`00`) sits inside `.openerTrack` (`min-height: calc((100dvh - 60px) + 55vh)`) with `.openerPart` sticky at `top: 60px` so it holds intact while `HeroIntroBridge`'s curtain opens over `55vh`. Block `04` matches frame height (`min-height: calc(100dvh - 60px)`) so text and wireframe align and release together when sticky ends.
- **Scrubbed 3D choreography:** a single `ScrollTrigger` (`id: 'aether-intro-zigzag'`, `scrub: true`, `refreshPriority: -1`) computes progress from actual block centers. `00 ↔ 01` keeps the cube steady on the right. Between opposite sides (`01↔02`, `02↔03`, `03↔04`), the shape follows an eased in-out curve (`cubic-bezier(0.76, 0, 0.24, 1)`) dipping downward as it crosses, while two stacked `<svg>` layers perform an overlapping crossfade around mid-travel. After `04`, position locks (`side = -1`, `y = 0`, spin stops advancing). Idle spin and pointer tilt run without React re-renders and pause offscreen or when the tab is hidden.
- **Text animations (uniform across all blocks):** applies to eyebrow, watermark, title, description, hairline, each task item, output row, author name, and role. Content is visible by default; JS applies `data-reveal="out"` when a block is near leaving the viewport (`bottom <= 14%` or `top >= 86%`) and `data-reveal="in"` in the middle zone (`top <= 78%` and `bottom >= 22%`), repeatable forward and backward. Enter: `opacity 0→1` + `translateX ±32px` from the block's side, `600ms cubic-bezier(0.76, 0, 0.24, 1)`, stagger `80ms`. Exit: reverse toward the same side, `420ms cubic-bezier(0.4, 0, 1, 1)`.
- **Step structure (`01–04`):** watermark number, title, description, hairline, static `"What I do"` / `"Yang dilakukan"` list (plain text items with no hover/focus/tap shape highlight), single-line `"Output"` / `"Hasilnya"`.
- **Atmosphere & CTAs:** code-generated SVG patterns (`IntroPatterns.tsx`, `aria-hidden`, `pointer-events: none`) crossfade inside the sticky backdrop following the active block. After `.stickyZone`, two CTAs (`View Projects` `/projects`, `Read Oracle` `#oracle-preview`) sit centered in a separate short row (`min-height: 30vh`) and converge from left and right (`±44vw`, reversible) while remaining keyboard focusable.
- **Content & rules:** no photo, no center vertical divider, no 4-dot indicator, no Three.js, colors strictly from design tokens, `transform` and `opacity` only, all copy in `Aether/messages/{en,id}.json`.
- **Mobile & reduced-motion:** `< 1024px` or `prefers-reduced-motion: reduce` disables sticky backdrop, scrub, hidden states, and transitions; renders a static single-column stack with patterns and shapes inline.

---

## 8. Home / Section 03 — Selected Work

**Status:** `[IMPLEMENTED — Sticky Stage + ScrollExpand + Two-Chapter Horizontal Gallery 2026-12-23]`

### Purpose

Present four featured placeholder projects as a curated, scroll-driven exhibition split into two chapters (**Development** and **Creative**) with a final `View all projects` card linking to `/projects`.

### Content & Data

- Static typed placeholder data in `Aether/components/sections/home/featured/featured-data.ts` (clearly marked `PLACEHOLDER`; zero API/DB calls).
- Localized copy in `Aether/messages/{en,id}.json` under `home.selected_work` (including `items[0..3]`, chapter labels, progress label, and `view_all` copy).
- Placeholder visuals imported statically from `Packages/assets/placeholder/{development,creativity}.png`.

### Layout & Visuals

- Desktop (`>= 1024px`, `prefers-reduced-motion: no-preference`): `400vh` wrapper with `position: sticky; top: 60px; height: calc(100dvh - 60px); overflow: hidden` (no GSAP pin).
- Two-chapter single horizontal track: `DEVELOPMENT` (2 cards) | vertical hairline divider (`var(--color-border)`) | `CREATIVE` (2 cards) | `View all projects` card.
- Reuses `@kairoshi/ui` `Card` (`intent="development" | "design"`) without modifying `Packages/ui`.
- Chapter indicators (`Development | Creative`) stay visible in the sticky header and scroll to each chapter when clicked; progress counter displays `01/04`–`04/04` with a masked vertical slide and hairline fill bar.
- Background crossfades via `opacity` only:
  - Development: `development.png` low opacity + hairline grid tinted with `--color-accent-text`.
  - Creative: `creativity.png` low opacity + soft radial aurora tinted with `--color-atmosphere`.
- Mobile (`< 1024px`) and `prefers-reduced-motion`: vertical stacked layout (Development → divider → Creative → View all), without scroll expand or horizontal scrolling.

### Scroll Timeline (Single Master ScrollTrigger, `refreshPriority: -2`)

- Uses existing Lenis + `gsap.ticker` (no new RAF loop). `ScrollExpand` (`Aether/components/motion/scroll-expand/ScrollExpand.tsx`) is controlled imperatively via `applyProgress`.
- `0–10%`: compact centered frame (first project image) and centered title.
- `10–30%`: `clip-path` + `transform` expand to full viewport; title stretches subtly via `transform`.
- `30–40%`: intro frame fades/lifts out while sticky header and horizontal gallery enter.
- `40–90%`: horizontal track translation (`translate3d`), staggered card reveals, active chapter switch, and progress updates (`01/04`–`04/04`).
- `90–100%`: `View all projects` settles, then stage slightly scales down and dims to hand off to Section 04.
- Animates only `transform`, `opacity`, and `clip-path`; calls `ScrollTrigger.refresh()` after `document.fonts.ready` and image load/error.

### Interaction & Accessibility

- Focusing any card or `View all` scrolls the page via Lenis/window to keep the focused item visible inside the sticky stage.
- All controls use `--color-focus-ring` for `:focus-visible`.

---

## 9. Home / Section 04 — Disciplines

**Status:** `[PHASE 1 & 2 IMPLEMENTED — Typography Rows + StackCover Transitions + Per-Row Hover Effects 2026-12-24]`

### Purpose

Show the four creative disciplines with equal visual importance using restrained monumental typography instead of cards or representative imagery.

### Disciplines

1. Developer
2. 3D
3. Illustration
4. Graphic Design

Use consistent row height, typographic weight, and copy depth for all four disciplines. Do not imply a hierarchy by giving one discipline a larger row unless this is explicitly revisited as a design decision.

### Layout

- Desktop (`>= 1024px`, `prefers-reduced-motion: no-preference`): single solid token frame (`--color-bg-canvas`) sized `calc(100dvh - 60px)` inside a `260vh` sticky wrapper, sharp corners (`border-radius: 0`), top hairline edge (`--color-border-strong`).
- Four equal-height full-width rows separated by hairlines (`grid-template-rows: repeat(4, minmax(0, 1fr))`), without cards, images, or icons.
- Each row places a monumental discipline name (`--font-display`) on the left and a single always-visible sentence (`--font-body`) on the right as separate elements.
- Each row exposes `data-discipline` (`developer`, `three_d`, `illustration`, `graphic_design`) as the stable hook for Phase 2 hover effects.
- Mobile (`< 1024px`) and `prefers-reduced-motion: reduce`: normal document flow with height following content, name stacked above description, without sticky stacking, dim/scale transitions, or parallax.
- Localized copy lives in `Aether/messages/{en,id}.json` under `home.disciplines`.

### Scroll Transitions

- Uses a reusable `StackCover` component (`Aether/components/motion/stack-cover/StackCover.tsx`) driven by existing Lenis + GSAP `ScrollTrigger` (no new RAF loop; animates `transform` and `opacity` only).
- **Entry (`refreshPriority: -3`):** Section 04 rises from the bottom over Section 03 (`start: 'top bottom'`, `end: 'top 60px'`). Simultaneously, Section 03 (`[data-stack-target="selected-work"]`) stays pinned while scaling `1 → 0.94` and dimming `1 → 0.4`. The four rows settle with light top-to-bottom staggered vertical parallax (`y`).
- **Hold:** Brief reading pause (~`60vh`) once docked at `top: 60px` so all four rows stay legible.
- **Exit (`refreshPriority: -4`):** Section 05 placeholder (`OraclePreviewPlaceholder`) rises over Section 04 using the same `StackCover`, simultaneously scaling and dimming Section 04 (`[data-stack-target="disciplines"]`).

### Interaction

- **Phase 2 (implemented — hover gambar + block swap):** Satu baris aktif via `data-active="true"`, `data-dir="rtl" | "ltr"`, dan `data-phase="idle" | "enter" | "exit"` di `DisciplinesStage.tsx` (`DisciplineTitle.tsx` dihapus):
  - Hover, keyboard `:focus-visible` (`tabIndex={0}`, bukan link, `Escape` tutup), dan tap sentuh (toggle / pindah baris) menampilkan gambar penuh (`object-fit: cover`) di balik *scrim* `60%` `--color-text-primary` (kontras ≥ `6.1:1` terhadap `--color-bg-canvas`).
  - *Block swap* `--color-accent` (`transform: translate3d` + `opacity` media): `developer`/`illustration` masuk kanan→kiri, `three_d`/`graphic_design` kiri→kanan; keluar berlawanan arah. Durasi masuk `0.6s` (`ease.bootReveal`), keluar `0.42s` (`ease.exit`) dari `Aether/lib/motion.ts`.
  - Teks `h3.name` & `p.description` berubah halus ke `--color-bg-canvas` sinkron saat blok melewati baris.
  - Aset saat ini `PLACEHOLDER` bergantian dari `Packages/assets/placeholder/{development,creativity}.png` (hanya tersedia 2 gambar).
  - `prefers-reduced-motion: reduce`: gambar dan warna teks langsung berganti tanpa blok maupun transisi.

---

## 10. Home / Section 05 — Oracle Preview

**Status:** `[PHASE 1, 2 & 3 IMPLEMENTED — Foundation, Title FLIP, Scroll Description, LaserFlow & Live Article Previews 2026-12-24]`

### Purpose

Show that Aether is connected to the wider creative/technical ecosystem while preserving Oracle's role as the dedicated publication.

Oracle is the place for technical articles, problem-solving write-ups, and documented learning. Note: `/labs` tetap ada di navbar sebagai placeholder untuk halaman Labs yang akan dibangun nanti.

### Phase 1 — Foundation & Title (Implemented)

- Replaces `OraclePreviewPlaceholder` with `OraclePreviewIntro` (`Aether/components/sections/home/oracle-preview/{OraclePreviewIntro.tsx,OraclePreviewStage.tsx,OraclePreviewStage.module.css}`).
- Uses `StackCover` (`targetSelector='[data-stack-target="disciplines"]'`, `refreshPriority: -4`, `zIndex: 3`) with a solid `--color-bg-subtle` frame sized `calc(100dvh - 60px)` and top hairline `--color-border-strong`.
- Oracle icon copied from `Oracle/public/assets/logo/Oracle - Icon - Light.svg` to `Aether/public/assets/images/oracle/oracle-icon-light.svg` (`Packages/**` untouched).
- Title `"Discover Oracle"` (sebelumnya dicatat `"Introducing Oracle"`) localized identically in `en` and `id` via `home.oracle_preview.intro_word_1` and `intro_word_2`.
- **Desktop (`>= 1024px`, `prefers-reduced-motion: no-preference`):** two-column grid (`220vh` sticky track, `ScrollTrigger` `id: 'aether-oracle-preview-stage'`, `refreshPriority: -5`); right column reserved empty for Phase 2 laser and Phase 3 cards.
  - Entry reveal: centered icon fades/lifts in, followed by per-word bottom-to-top reveal (`clip-path` + `translate3d`).
  - After a brief scroll pause (`progress >= 0.22`), a non-scrub CSS FLIP transition (`600ms cubic-bezier(0.76, 0, 0.24, 1)`) moves both words and the icon simultaneously to the final left-column stack (`"Introducing"` top row, `"Oracle"` + icon bottom row) without fading out/in. Scrolling up reverses smoothly; `ResizeObserver` and font-ready recompute offsets.
- **Mobile (`< 1024px`) & `prefers-reduced-motion: reduce`:** static left-aligned final layout in normal document flow without sticky or transform offsets.

### Phase 2 — Description & Laser (Implemented)

- **Description (`OraclePreviewDescription.tsx`):** localized copy (`home.oracle_preview.intro_description` in EN/ID) placed in `.descriptionSlot` below the docked title. Words wrap with `white-space: nowrap` so they never break mid-word; characters light up strictly via `opacity` (`0.2 → 1`) driven imperatively from scroll progress (`0.30–0.72`). Screen readers read a single intact sentence (`.srOnly` + `aria-hidden` on split spans).
- **Laser (`LaserFlow.tsx` + `OraclePreviewLaser.tsx`):** `LaserFlow,module.css` renamed to `LaserFlow.css` and imported cleanly. Extended `LaserFlow.tsx` with optional imperative `controlRef` (`drop`, `bloom`, `flash`, `beam`) and `onUnavailable` fallback callback. Runtime color is read from `--color-accent-text` (no hardcoded hex in Oracle Preview components); `surfaceRef` tracks the empty right-column card across resize (`ResizeObserver`).
- **Card & scroll timeline (existing `ScrollTrigger` `aether-oracle-preview-stage`, `refreshPriority: -5`, `.stageTrack` `340vh` desktop):**
  - `0.00–0.22`: Phase 1 unchanged (centered reveal → FLIP dock to left column).
  - `0.30–0.72`: Description lights char-by-char in sync with the laser dropping from top edge to the card's top border.
  - `0.72–0.86`: Card top edge glows via token gradient (`--color-accent-text` / `--color-atmosphere`) + laser bloom/flash.
  - `0.86–1.00`: Laser beam dims (`beam → 0.08`) leaving a soft top-edge glow ready for Phase 3 article previews.
- **Fallback & performance:** DPR capped at 2, pauses offscreen/hidden tab, disposes WebGL on unmount. On mobile `< 1024px`, `prefers-reduced-motion: reduce`, or WebGL2 failure, no moving laser mounts, description renders at full opacity, and the sharp-cornered empty card (`--color-bg-surface`, hairline `--color-border-strong`) remains visible.

### Phase 3 — Articles & Finishing (Implemented)

- **Data source:** `OraclePreviewIntro.tsx` (Server Component) fetches `getLatestOraclePosts(3)` from `Aether/lib/server-api.ts` (`GET /posts?page=1&limit=3&sortBy=publishedAt&sortOrder=desc`, `revalidate: 300`, tag `posts`). Backend `postsService.findAllPublic()` filters `PUBLIC_STATUSES` (`ACTIVE`, `ONGOING`, `RESOLVED`).
- **Oracle base URL:** configured via `NEXT_PUBLIC_ORACLE_URL` (template added to `Aether/.env.example`, dev port `3001` matching `docker-compose.yml`). When unset, articles render without links, `"Read all on Oracle"` is omitted, and a warning is logged on the server.
- **UI inside `.oracleCard`:** three hairline-separated vertical rows (optional category + date, title clamped to 2 lines, excerpt clamped to 2 lines) + `"Read all on Oracle"` / `"Baca semua di Oracle"` footer link (`/articles`). Clicking any row navigates to `${NEXT_PUBLIC_ORACLE_URL}/articles/${slug}` in the same tab with clear token hover and `:focus-visible` states.
- **Empty & error states:** concise localized message (`empty_*` / `error_*`) plus link to Oracle when configured.
- **Reveal & keyboard focus:** articles stagger in via CSS (`opacity` + `translate3d`, `90ms` step) after laser impact (`progress >= 0.72`). Hidden content uses `inert` + `visibility: hidden` so it cannot be clicked/focused early; `.oracleCard` temporarily holds `tabIndex={0}` before impact and scrolls to `PHASE2_IMPACT` on focus so keyboard navigation never skips this section.
- **Mobile & reduced motion:** vertical stack, all content visible immediately without laser or scroll-hidden states; colors and typography strictly from tokens, no internal card scroll.

### Outro — Aperture Menutup (Updated 2026-12-25)

- `.stageTrack` diperpanjang menjadi `460vh` (`PHASE2_START: 0.24`, `PHASE2_IMPACT: 0.56`, `PHASE2_GLOW_PEAK: 0.68`, `PHASE2_SETTLE: 0.72`, `OUTRO_START: 0.78`).
- Animasi garis dari tengah card (`.outroLine`) dihapus dan diganti kebalikan `ScrollExpand`:
  1. Setelah jeda baca, `.stageAperture` tertutup bingkai solid `--color-bg-deep` dari tepi ke tengah (`clip-path: inset(...)`) sampai tersisa kotak di tengah.
  2. Isi di dalam kotak meredup (`opacity → 0`), lalu ikon Oracle (`.outroIconWrap`, di luar elemen yang meredup) muncul terang di tengah kotak.
  3. Kotak memipih menjadi satu garis horizontal tipis (`.outroSeam`), lalu section Contact terbuka dari garis tersebut ke atas dan ke bawah.
- Konten yang tertutup diberi `inert` saat `outroRaw >= 0.05`. Reversible penuh saat scroll ke atas; mobile `< 1024px` & `prefers-reduced-motion: reduce` tetap statis tanpa aperture.

### Content

- Display the **three latest Oracle articles**.
- Content is retrieved automatically from Oracle through `Aether/lib/server-api.ts` (`Server` REST API; never direct DB access).
- Show preview information only: title, short excerpt/summary (max 2 lines), date, and optional category if the source provides it.

### Interaction constraint — updated decision (Phase 3)

Each article row is clickable in the same tab to its Oracle article page (`/articles/[slug]`), paired with a `"Read all on Oracle"` link (`/articles`). Deep inline actions inside rows remain excluded.

### Integration requirements

- Inspect the monorepo's existing Oracle data model, API, server functions, or shared package before choosing an integration path.
- Reuse the established source of truth; do not duplicate article records manually.
- Prefer server-side retrieval/caching appropriate to the existing architecture.
- Define a graceful empty/error state if Oracle data is unavailable.
- Do not invent endpoint names, database fields, or package APIs before inspecting the repository.

### Layout

- Compact editorial list or three-column preview arrangement, depending on the existing grid.
- Readability and content hierarchy take priority over elaborate card interactions.
- Keep this section visually distinct from Selected Work while retaining the shared color and typography system.

---

## 11. Home / Section 06 — Contact CTA

**Status:** `[PHASE 1 & 2 IMPLEMENTED — Full-Bleed Layout, Block Swap Entrance, Constellation & Channel Interactions 2026-12-25]`

### Purpose

Provide a clear final invitation to start a conversation or collaboration.

### Layout & Visuals (Phase 1)

- Desktop (`>= 1024px`, `prefers-reduced-motion: no-preference`): full-bleed tanpa kotak melayang, tinggi `calc(100dvh - 60px)`, latar solid `--color-bg-deep` agar footer di belakang tidak pernah tembus.
- Kiri: eyebrow `06 — CONTACT`, headline `Instrument Serif` diperbesar, deskripsi, satu CTA utama `Get in touch` menuju `/contact`, ditambah satu aurora statis berbasis token (`--color-accent` & `--color-atmosphere`) di belakang headline.
- Kanan: dekorasi konstelasi SVG di atas daftar kanal kontak berupa baris hairline di bawah.
- Kanal aktif dari konfigurasi: GitHub (`SITE.socials.github`) dan Oracle (`NEXT_PUBLIC_ORACLE_URL` bila diset). Placeholder siap diisi user: Email, Instagram, dan Behance (`href: null`).

### Scroll & Entrance Animation (Updated 2026-12-25)

- `ContactStage.tsx` memakai dua `ScrollTrigger` (`refreshPriority: -6`, tanpa pin GSAP, tanpa library/RAF loop baru):
  - `aether-contact-stage`: membuka `revealClip` dari garis horizontal tengah ke atas dan ke bawah (`clip-path: inset(half% 0% half% 0%)`), mengikuti scroll dan reversible.
  - `aether-contact-headline`: memutar ulang block swap headline per baris (`--color-accent`, masuk `0.6s` `cubic-bezier(0.76, 0, 0.24, 1)`, keluar `0.42s` `cubic-bezier(0.4, 0, 1, 1)` sesuai §3.4). Reset hanya saat user scroll ke atas hingga section keluar dari bawah viewport (`onLeaveBack`); naik kembali dari footer tidak memicu ulang.
- Mobile `< 1024px` dan `prefers-reduced-motion: reduce` tampil statis tanpa `clip-path` atau block swap.

### Constellation, Shared Particle Config & Channel Hover (Updated 2026-12-25)

- **Konstelasi (`ContactConstellation.tsx`):** diperbesar ±1,5× (`min(28.5rem, 100%, 42dvh)`) dengan padding `.rightCol` dirapatkan agar tidak menabrak daftar kanal di tinggi `700px`. Orbit SVG tetap `pointer-events: none`; bintang ✦ dan garis ke pusat saat hover/fokus kanal dipertahankan.
- **Pusat partikel (`HeroParticleIcon` + `ParticleConfigProvider.tsx`):** ikon pusat diganti renderer `HeroParticleIcon` lengkap dengan animasi assembly. Pengaturan editor hero (warna solid/gradasi, density, size, repulsion, glow) disimpan di satu context bersama (`ParticleConfigProvider` di `Aether/app/(main)/page.tsx`) sehingga tampilan dan `Reset` di Hero langsung berlaku di Contact (tanpa panel editor di Contact).
- **Siklus hidup & pointer:** mount `HeroParticleIcon` hanya saat dekat viewport (`IntersectionObserver`, `rootMargin: 300px 0px`), pause otomatis saat offscreen/tab hidden, dispose saat unmount. Container partikel menerima pointer (`pointer-events: auto`), sedangkan orbit tetap `pointer-events: none`. Disembunyikan di mobile `< 1024px` dan statis pada `prefers-reduced-motion: reduce`.
- **Hover kanal (`ContactStage.tsx`, `ContactCta.module.css`):** block swap `--color-accent` dari kiri ke kanan (masuk `0.6s` `ease.bootReveal`, keluar `0.42s` `ease.exit` dari `Aether/lib/motion.ts`), teks kontras tinggi (`--color-text-primary`), dan panah bergeser `translate3d(3px, -3px, 0)`. Mendukung hover pointer, fokus keyboard `:focus-visible`, dan tap sentuh tanpa menghalangi link terbuka. Pada `prefers-reduced-motion: reduce`, warna langsung berganti tanpa blok maupun transisi.
- **Salin email:** tombol salin terpisah sebagai sibling dari link email (tidak bersarang), punya `aria-label`, menampilkan `"Copied"` / `"Tersalin"` selama 2 detik dengan `aria-live="polite"`, dan membiarkan alamat tetap terlihat/bisa diblok manual bila clipboard gagal. **Status saat ini:** kanal `email`, `instagram`, dan `behance` masih placeholder (`isPlaceholder: true`, `href: null`).

---

## 12. Home / Section 07 — Footer

**Status:** `[IMPLEMENTED — Internal Aether Footer Reveal, Polish & Wordmark Reveal 2026-12-25]`

### Content

- Aether identity/logo + tagline + blok `Supported By` berisi logo full **Atlas** (`AtlasLogoFull`) dan **Oracle** (`oracle-logo-light.svg`).
- Primary navigation (`Home`, `Projects`, `Labs`, `About`, `Contact`) dengan `RollingText` (`Aether/components/typography/rolling-text/RollingText.tsx`). Note: `Labs` (`/labs`) adalah halaman yang akan dibangun nanti.
- Kolom `External` dalam grid 2 kolom: `GitHub` (`4ratakashi` dari `SITE.socials.github`), `Instagram`, `Behance`, `Pinterest` (URL menyusul, placeholder non-link), dan `Oracle` (memakai ikon internal `oracle-icon-light.svg`, aktif bila `NEXT_PUBLIC_ORACLE_URL` diset).
- Wordmark SVG `AETHER` (`FooterWordmark.tsx`) selebar 100% viewport (edge-to-edge, di luar container `max-width: 1440px`), bobot paling tebal (`900`), warna token `--color-text-primary` (`26%`), dengan animasi reveal per huruf dari bawah ke atas sebelum footer tampil penuh.
- Bar copyright berisi 6 ikon stack monokrom (`Next.js`, `TypeScript`, `React`, `GSAP`, `NestJS`, `PostgreSQL`) dan `BackToTopButton` dengan efek hover huruf naik → panah atas masuk dari bawah (`min-width` terkunci).
- Area navigasi & padding dirapatkan supaya tinggi footer muat di `calc(100dvh - 60px)` pada viewport `700px` dan footer reveal tetap aktif.

### Behavior

- `<main>` di `Aether/app/(main)/page.tsx` memakai `relative z-[1]` dengan latar solid; footer internal (`Aether/components/layout/footer/{Footer.tsx,Footer.module.css,FooterReveal.tsx}`) memakai `position: sticky; bottom: 0; z-index: 0` di desktop (`>= 1024px`) saat `prefers-reduced-motion: no-preference`.
- `FooterReveal` otomatis fallback ke alur normal (`position: relative`) melalui `ResizeObserver` bila tinggi footer melebihi `100dvh - 60px`.
- Saat elemen di dalam footer menerima fokus keyboard sementara masih tertutup `<main>`, halaman otomatis digulir sampai elemen terlihat.
- Back-to-top tetap keyboard accessible dan menghormati `prefers-reduced-motion`.

---

# 13. About page — Profile

**Status:** `[NOT YET IMPLEMENTED]`

Target section order:

```text
Introduction
→ Philosophy
→ Mission
→ Workflow (numbered checklist)
→ Skills (grid with skill details)
→ Tools & Stack
→ Experience Timeline
→ Achievements
→ FAQ
→ Contact CTA
```

The About page should provide deeper context than Home without repeating the same content verbatim. Skill detail interactions must support keyboard/touch input and have a mobile tap-to-expand equivalent.

---

# 14. Work / Projects page — Project Archive

**Status:** Routes exist as stubs; archive/detail experiences are not yet confirmed as implemented.**

### 14.1 Archive

Documented routes:

- `/projects`
- `/projects/development`
- `/projects/design`

The existing route structure currently documents Development and Design categories. The Home page has four disciplines; do not assume the archive taxonomy has already been updated to four categories. Inspect current project data and route conventions before changing the archive information architecture.

### 14.2 Target features

- Editorial project grid.
- Filters by supported discipline/category.
- Sorting only when there is a meaningful, reliable sort field.
- Project cards with actual imagery and concise metadata.
- Empty state when a filter has no results.
- Accessible filter controls and URL state where appropriate.

### 14.3 Project detail

Documented route:

```text
/projects/[slug]
```

Use a consistent full-page project detail experience. The previously selected direction drops the split-panel concept and uses a coherent editorial page.

Required content structure:

```text
Context → Role → Process → Outcome
```

Only show fields supported by the actual project. Do not fabricate metrics, collaborators, or results.

### 14.4 Downloadable materials and analytics

The Work experience may provide:

- Download CV.
- Download PDF portfolio.
- Lightweight analytics, only where a reliable data source exists.

Download links must point to actual maintained files. Analytics should not introduce intrusive tracking or expose fabricated view counts.

---

# 15. Contact page — Get in Touch

**Status:** `[NOT YET IMPLEMENTED]`

Target structure:

```text
Introduction
→ Contact Form
   → Quick-select chips
   → Contextual/reply text
   → Name / Email / Message
→ Social Links
→ Availability (only if accurate)
→ FAQ
→ Footer
```

Requirements:

- Clear validation and submission feedback.
- Accessible labels and error messages.
- Server-side validation and spam protection according to the existing application architecture.
- Do not imply a message was sent until the server confirms success.
- Quick-select chips may help users describe the inquiry but must not prevent free-form messages.
- Respect the existing global token and component systems.

---

# 16. React Bits and interaction component policy

React Bits is an optional source of selected components and implementation references.

Use it selectively for:

- Text animation/reveal.
- Small hover or pointer interactions.
- Magnetic or animated CTA behavior where accessible.
- Decorative transitions that do not compete with content.

Do not use React Bits as:

- A replacement for the existing token system.
- A reason to add new colors or global CSS.
- A replacement for the custom SVG particle cloud renderer.
- A reason to import large dependencies for a minor effect.

For every adopted component, inspect its source, dependencies, license/usage conditions, responsiveness, accessibility, reduced-motion behavior, and bundle impact. Adapt the implementation to Aether rather than copying demo styling unchanged.

---

# 17. Responsive and accessibility requirements

### Responsive behavior

- Fluid typography and spacing using the established responsive system.
- Desktop editorial/bento layouts collapse into a clear single-column sequence on mobile.
- The Hero uses adaptive particle density and DPR capping.
- Mobile must not depend on hover.
- Touch devices may use simplified pointer/motion behavior or a static particle field.
- Keep the core content and CTA available if canvas rendering fails.

### Accessibility

- Semantic heading order.
- Keyboard-operable navigation and controls.
- Visible focus states.
- Appropriate text contrast using existing tokens.
- Meaningful alternative text for informative images.
- Decorative visuals hidden from assistive technology where appropriate.
- Reduced-motion support.
- No essential content communicated only through color, animation, or hover.
- Custom cursor must not replace accessible pointer/focus affordances.

---

# 18. Internationalization

- Supported locales: `en` and `id`.
- Message files: `Aether/messages/en.json` and `Aether/messages/id.json`.
- Use existing `next-intl` conventions.
- Keep all user-facing Home, About, Work, and Contact copy in message files.
- Use locale-aware date formatting with `Intl.DateTimeFormat`.
- Maintain the existing fallback behavior and `hreflang` configuration.
- Aether only; Oracle remains single-language under the current project decision.
- Do not hardcode translated copy directly inside reusable UI components.

---

# 19. Implementation phases and acceptance criteria

The work should proceed in phases. Do not start a later phase by silently assuming unresolved decisions are final.

## Phase 0 — Repository and design-system verification

- Read the Aether app structure and shared packages.
- Read `foundations/tokens.md` and the actual theme/token implementation.
- Inspect existing fonts, layout primitives, Navbar, and animation conventions.
- Inspect Oracle's current article data source and monorepo integration path.
- Confirm existing routes and current implementation status.

**Acceptance:** implementation plan references actual repository paths, APIs, and token names. No new color tokens are introduced.

## Phase 1 — Home page foundation and content layout

- Establish the seven-section Home order.
- Implement responsive layout and section hierarchy.
- Implement copy/content structures and CTA destinations.
- Connect the three Oracle article previews as non-interactive content.
- Use real project data for the four featured projects where available.
- Ensure page remains readable before the particle cloud Hero is integrated.

**Acceptance:** all Home sections render responsively, content hierarchy is clear, Oracle previews are not clickable, and no fabricated content/data is present.

## Phase 2 — Topography icon emboss (selesai 2026-12-20)

- Icon Aether dirasterisasi offscreen menjadi texture bump dan di-emboss ke relief terrain
  `BgTopography` melalui prop `shape` (src, strength, revealSeconds).
- Icon pinned pada area visual kanan hero; pembentukan dianimasikan mengikuti intro rise
  topografi (±2.8s) dan sinkron dengan sweep intro halaman.
- Warna hanya dari token (`--color-accent-text` dikirim runtime ke komponen topografi).

### Phase 2.1 — Hero two-panel layout (selesai 2026-12-20)

- Hero direstrukturisasi menjadi panel kiri (kolom 1–5: meta, judul TechText, serif italic,
  deskripsi, CTA pill) dan panel kanan (kolom 6–12: scene icon + slot editor placeholder
  `HeroEditorSlot`), di atas background topografi full-bleed yang sama.
- Icon dipusatkan pada area scene panel kanan lewat prop `shapeAnchor` `BgTopography`
  (NDC rect panel kanan relatif hero → ray kamera → titik ground), menggantikan pin
  lateral/depth berbasis viewport untuk pemanggil hero.
- Divider hairline vertikal di batas kedua panel (token border-subtle); stack vertikal
  di bawah 1024px. Slot editor hanya struktur — implementasi kontrol editor belum termasuk.

**Acceptance:** silhouette icon terbaca jelas dari garis kontur pada desktop dan mobile;
tidak ada warna di luar token; halaman tetap utuh (headline, copy, CTA) bila WebGL gagal.

## Phase 3 — Particle cloud tuning & interaction polish

- Tune sampling stride, particle size, and density across desktop/tablet/mobile.
- Finalize subtle motion/pointer interaction set.
- Integrate selected React Bits components where useful.
- Tune loading and fallback transitions.

**Acceptance:** the Hero is visually coherent, readable, responsive, and stable on representative devices.

## Phase 4 — Home QA and performance validation

- Test desktop, tablet, and mobile breakpoints.
- Test keyboard and touch interactions.
- Test canvas failure and reduced-motion scenarios.
- Measure load time, memory, and FPS.
- Check i18n and token compliance.
- Check that Oracle previews remain non-interactive.

**Acceptance:** no critical layout/accessibility errors, no unapproved color tokens, no broken content paths, and performance trade-offs are documented.

## Phase 5 — Subsequent pages

After Home is approved, proceed separately:

1. About.
2. Work archive and project detail.
3. Contact.

Do not expand the Home scope into a Labs page. Oracle remains the dedicated publication for technical write-ups and problem-solving documentation.

---

# 20. Agent handoff rules

Any coding agent working on Aether must follow these rules:

1. Read this document and the relevant repository documentation before editing.
2. Inspect the actual codebase recursively enough to understand existing conventions; do not assume paths or APIs from this document are still current.
3. Treat existing design tokens as authoritative. **Never add or redefine colors without an explicit design-system decision.**
4. Preserve existing working behavior unless the requested scope explicitly changes it.
5. Do not invent project content, article data, endpoints, environment variables, route names, or analytics.
6. Reuse existing components and dependencies where appropriate.
7. Keep code structure clear and consistent; avoid excessive comments that merely restate obvious code.
8. Keep components focused and reusable, especially the particle cloud rendering system.
9. Avoid unnecessary abstractions, dependencies, and premature optimization.
10. Respect accessibility, responsive behavior, reduced motion, and graceful fallbacks.
11. Do not claim a feature is complete without testing the actual behavior.
12. Report changed files, implementation decisions, tests performed, known limitations, and any unresolved decisions.

---

# 21. Open decisions

The following items remain open and must be confirmed or tested before being treated as final:

- Final source SVG asset for the Hero particle cloud.
- Final particle sampling density, size, and interaction parameters after testing against the actual SVG.
- Exact React Bits components to adopt after checking compatibility.
- Exact Oracle integration mechanism after inspecting the monorepo's existing data/API layer.
- Final Hero headline and supporting copy.

Until these decisions are resolved, implement only the confirmed direction and keep the relevant behavior configurable.

---

## 22. Current implementation status summary

| Area | Documented status |
|---|---|
| Existing route structure | Verified in previous project notes; re-check repository |
| Navbar base component | Exists; target enhancements remain |
| Home Hero | Two-panel layout: panel kiri (kolom 1–5) meta + TechText + serif italic + deskripsi + CTA; panel kanan (kolom 6–12) scene icon topografi (prop `shape` + `shapeAnchor` `BgTopography`, strength tuning di `HeroView`) + slot editor placeholder `HeroEditorSlot`; background topografi full-bleed |
| Home Introduction | Interactive chat + portrait/audio stubs (assets pending); see §7 |
| Four featured projects | Not yet implemented |
| Four disciplines | Not yet implemented |
| Oracle preview integration | Not yet implemented |
| Contact CTA / Footer on Home | Not yet implemented |
| About | Not yet implemented |
| Work archive | Routes/stubs documented; full experience not implemented |
| Project detail | Route documented; full experience not implemented |
| Contact | Not yet implemented |
| Particle cloud renderer | Removed (2026-12-20) — icon direpresentasikan lewat topography emboss |
| Legacy 3D ASCII pipeline | Removed (`components/three`, `public/draco`, `public/models`, Three.js/R3F deps) |