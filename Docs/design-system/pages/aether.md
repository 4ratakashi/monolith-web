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
6. Do not add a new gradient token simply to support the ASCII Hero. Compose the gradient from existing approved tokens.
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

**Current state:** `Packages/ui/src/Navbar/Navbar.tsx` exists with pill navigation, dropdown menus, language switcher, social links, theme toggle, and mobile menu. It has scroll detection (`isScrolled`) but no hide-on-scroll behavior documented as implemented. The moving pill and glass capsule are target behavior, not confirmed implementation.

**Target behavior:**

- Compact capsule navigation rather than a full-width glass bar.
- Existing navigation items and destinations remain authoritative; do not invent routes.
- Moving active/hover indicator may use Framer Motion `layoutId="nav-pill"`.
- Hide on scroll down after a threshold and reveal on scroll up.
- Glass effect is limited to the capsule container.
- Existing language, social, and theme controls remain available.
- Mobile keeps the existing `NavbarMobile` pattern unless repository inspection identifies a better established implementation.
- Respect reduced-motion preferences and keyboard navigation.

**Files previously identified:** `Packages/ui/src/Navbar/Navbar.tsx` and `Navbar.module.css`. Verify current paths before editing.

### 3.2 Global interaction layer

The following are intended global features, subject to implementation and accessibility testing:

- Custom cursor on pointer-capable devices.
- Scroll progress/section indicator.
- Consistent hover/focus feedback.
- Motion that respects `prefers-reduced-motion`.
- Native cursor and standard controls on touch devices.
- No custom cursor behavior may hide the actual interactive target or reduce accessibility.

### 3.3 Motion principles

- Motion should explain hierarchy, state, depth, or continuity.
- Avoid continuous decorative animation that competes with content.
- Use transform and opacity for common transitions where possible.
- Avoid animating layout-heavy properties unnecessarily.
- Provide reduced-motion alternatives.
- Interactions must have keyboard and touch equivalents where applicable.

---

# 4. HOME — primary experience

## 4.1 Home page goals

The Home page is the primary introduction to Aether. It should quickly establish the creative identity, show representative work, communicate the four disciplines, connect the portfolio to Oracle, and provide a clear contact path.

The page should feel like a curated digital exhibition rather than a conventional résumé landing page.

### 4.2 Final section order

```text
01. Hero — ASCII Megastructure
02. Introduction — Short Positioning Statement
03. Selected Work — Four Featured Projects
04. Disciplines — Four Equal Creative Fields
05. Oracle Preview — Three Latest Articles
06. Contact CTA
07. Footer
```

The order is intentional: identity → context → proof of work → breadth → written knowledge → contact.

---

## 5. Home / Section 01 — Hero: ASCII Megastructure

**Status:** `[NOT YET IMPLEMENTED — DESIGN DIRECTION CONFIRMED]`

### 5.1 Concept

The Hero uses the user's own Blender megastructure as its visual centerpiece. Rather than presenting the model as a conventional 3D render, the scene is reconstructed as **Full ASCII** with a **Dynamic Gradient**.

Creative direction:

> An architectural world, reconstructed through digital characters and light.

The ASCII representation should feel like an atmospheric architectural environment, not a terminal screenshot or a static text texture.

### 5.2 Composition

Use an asymmetric, editorial split:

- One side: monumental headline, concise supporting statement, and primary CTA.
- Other side / dominant visual area: interactive ASCII megastructure.
- Small metadata: location/context, scene state, discipline label, or scroll cue.
- Maintain sufficient room for the 3D scene; it should occupy approximately 55–65% of the desktop Hero's visual emphasis when the composition allows.
- On mobile, stack headline, supporting copy, ASCII scene, and CTA in a readable order.

The exact side placement may be tuned to the existing page grid. Do not treat the percentage as a rigid breakpoint-independent rule.

### 5.3 Hero copy direction

Use a creative slogan rather than a rigid job-title headline. The headline should be distinctive, concise, and visually strong. The supporting copy should explain the intersection of technology, design, and visual expression in a general voice rather than an extended first-person biography.

Working copy direction (not final locked copy):

- Headline: **“Where Ideas Take Form.”**
- Supporting statement: “Exploring the intersection of technology, design, and visual expression.”
- Primary CTA: **Explore Work**
- Secondary/utility cue: **Scroll to Explore**

Copy must be localized through the existing `en.json` and `id.json` message files.

### 5.4 ASCII rendering behavior

The chosen mode is **Full ASCII**:

- The visible 3D object is represented throughout by ASCII characters.
- Do not place a conventional shaded 3D render as the dominant visible layer once the ASCII experience is active.
- A non-ASCII poster or low-cost preview may be used only as a loading/fallback state.
- Character distribution should preserve the megastructure's silhouette, volume, and important structural features.
- Character density should be adjustable according to screen size and performance.
- Avoid excessive flicker, random character noise, or glitch effects that make the structure unreadable.

The character ramp is an implementation parameter, not a design token. Start with a restrained ramp such as:

```text
 .,:;+=*#%@
```

The final ramp, ordering, and mapping must be tested against the actual model and shader output.

### 5.5 Dynamic Gradient behavior

The gradient is derived from the rendered scene and its lighting, not from an unrelated animated CSS overlay.

- Use the existing Aether/global color tokens as the only color source.
- Map scene luminance and lighting information to the approved existing color range.
- Preserve readable contrast between darker and brighter character regions.
- Allow lighting and camera changes to influence the visual distribution.
- Any spectral variation must be composed only from already-approved tokens.
- Do not add a new cyan, violet, blue, or other color token specifically for this effect.

Suggested visual mapping is based on the existing token roles (shadow/background → subdued surface values → existing accent/highlight values). The actual token names and values must be read from the repository; do not infer or invent them here.

### 5.6 Camera and interaction

The final camera mode remains a configuration decision. Candidate behaviors:

- **Cinematic perspective:** authored camera motion with depth and controlled parallax.
- **Controlled orbit:** bounded pointer-driven camera exploration.
- **Fixed cinematic view:** a composed camera with motion driven primarily by scroll and authored animation.

Interactions under consideration:

- Slow idle movement.
- Cursor parallax on pointer devices.
- Subtle camera movement tied to scroll.
- Dynamic lighting response.
- Adjustable ASCII density.
- Rare, restrained character distortion as an optional effect.

Do not enable every interaction by default. Select a coherent set after testing readability and performance. Camera movement must be bounded so the structure does not leave the intended composition.

### 5.7 Technical architecture

Use the following direction:

- React Three Fiber for the React scene lifecycle.
- Three.js for the rendering foundation.
- Custom GLSL shader(s) for GPU-based ASCII conversion and dynamic color.
- `@react-three/drei` helpers where they simplify loading and scene management.
- GLTF/GLB as the web delivery format.
- Draco decoding only for assets that use `KHR_draco_mesh_compression`.
- KTX2/Basis Universal only where texture conversion is appropriate and tested.

Conceptual pipeline:

```text
Blender master scene
        ↓
Scene audit and selective optimization
        ↓
Desktop / mobile GLB exports
        ↓
React Three Fiber scene
        ↓
Scene render / render target
        ↓
GPU ASCII shader
  - luminance sampling
  - character-cell mapping
  - dynamic token-driven color
        ↓
Full ASCII Hero output
```

The ASCII renderer should be implemented as a reusable component (working name: `AsciiScene`) rather than hardcoded into the Home Hero. It should accept explicit configuration for model source, character density/ramp, color inputs, camera behavior, and quality settings. Keep the public component API aligned with the actual implementation; this document does not prescribe unverified prop names.

### 5.8 React Bits usage

React Bits is a source of selected reusable interaction/component ideas, not the primary animation system and not a replacement for the 3D rendering pipeline.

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

The Hero must not block the entire page while WebGL or the model is loading.

Progressive experience:

1. Render the page shell, headline, copy, and CTA immediately.
2. Display a static preview/poster or restrained placeholder in the scene area.
3. Initialize WebGL and the shader.
4. Load the appropriate GLB asynchronously.
5. Transition from preview to the live ASCII scene when ready.
6. If WebGL, shader compilation, or asset loading fails, retain a meaningful static fallback and all page content.

A loading indicator must reflect real loading state where a percentage is shown. Do not display fabricated progress percentages.

Fallbacks must use existing design tokens and remain visually integrated with the Hero.

### 5.10 Performance and responsive quality

The scene must use adaptive quality rather than assuming every device can sustain the desktop experience.

Possible controls:

- Device pixel ratio cap.
- Render-target resolution.
- ASCII cell density.
- Frame-rate/update throttling where appropriate.
- Reduced lighting and post-processing on lower-power devices.
- Simplified mobile asset or scene.
- Pause or reduce rendering when the scene is not visible.
- Respect reduced-motion preferences and data-conscious loading where practical.

Initial asset-size targets are provisional, not acceptance guarantees:

| Asset | Initial target |
|---|---:|
| Desktop GLB | 5–15 MB |
| Mobile GLB | 1–5 MB |
| Preview image | Optimized for prompt display |

Actual acceptance should be based on transfer size, decode time, memory use, draw calls, FPS, and visual fidelity on representative devices. A small compressed file is not automatically a performant scene.

---

## 6. Megastructure asset audit and optimization plan

**Status:** `[AUDIT PARTIALLY STARTED — OPTIMIZATION NOT YET COMPLETED]`

### 6.1 Current source asset

The original megastructure is a Blender project of approximately 200 MB. The original `.blend` is the master asset and must remain untouched during web optimization.

A Blender viewport screenshot provided during planning showed the following scene statistics:

| Metric | Observed value |
|---|---:|
| Objects | 5,960 |
| Vertices | 304,082 |
| Edges | 502,310 |
| Faces | 214,076 |
| Triangles | 438,477 |

These are observed viewport values from the supplied screenshot. They are preliminary and must be revalidated using a scene-wide audit/export evaluation before production decisions.

### 6.2 Interpretation

The displayed triangle count is not, by itself, a reason to aggressively decimate the model. The object count (5,960) deserves investigation because many separate objects can increase scene-graph and draw-call overhead.

The `.blend` file size may also include packed images, textures, unused datablocks, and other project data. Do not assume geometry is the main cause of the 200 MB size.

### 6.3 Required audit

Before changing the source:

- Create a separate backup of the original `.blend`.
- Record scene-wide mesh, vertex, face, and triangle counts.
- Audit object types and per-object triangle counts.
- Inspect collections and object naming.
- Inspect materials and image textures, including resolution and packed status.
- Identify repeated geometry and repeated materials.
- Identify hidden, unused, or non-exportable scene content.
- Check modifiers and evaluated geometry.
- Confirm which objects contribute to the intended camera composition.

### 6.4 Optimization strategy

Optimize selectively:

- **Main architecture:** preserve silhouette, volume, and recognizable structural features.
- **Repeated structural details:** evaluate instancing for repeated components such as pipes, rails, and modular elements.
- **Static neighboring meshes:** merge selectively when material and spatial behavior make it beneficial.
- **Vegetation:** preserve the intended organic contrast, but evaluate simpler geometry, texture-based representation, or LOD.
- **Small decorative details:** reduce or omit only when they do not materially affect the ASCII output.
- **Materials/textures:** remove unused data, avoid duplicated images, resize only where appropriate, and use suitable compressed texture formats.
- **Scene organization:** keep logical groups separate so that visibility, LOD, culling, and future revisions remain manageable.

Do not merge the entire scene into one mesh. Retain useful scene partitions and material boundaries.

### 6.5 Export variants

The proposed delivery structure is:

```text
public/
└── models/
    └── megastructure/
        ├── desktop/
        │   └── structure.glb
        ├── mobile/
        │   └── structure.glb
        ├── preview/
        │   └── structure-poster.webp
        └── manifest.json
```

Keep Blender source files and intermediate exports outside the public production directory. Do not commit large master files to the application repository unless the repository's asset policy explicitly requires it.

### 6.6 Compressed sample GLB

A separate compressed GLB sample was supplied for testing. It is not the final megastructure asset and should not be mistaken for the original model.

The sample was inspected as a valid GLB and showed Draco compression, multiple meshes/nodes/materials/textures, and a file size of approximately 8.9 MB. It can serve as a proof-of-concept input for validating the loader and ASCII rendering pipeline.

Important compatibility requirement: if a GLB uses `KHR_draco_mesh_compression`, configure the corresponding decoder. Validate all texture and extension dependencies before treating the file as a production asset.

### 6.7 Asset acceptance criteria

An optimized asset is acceptable only when:

- The main composition and silhouette remain recognizable.
- Important architectural structures survive the conversion.
- The ASCII output remains visually legible at desktop and mobile densities.
- GLB loads successfully in the intended browser/runtime.
- Required compression decoders and texture loaders are configured.
- Draw calls, memory, loading time, and frame rate are measured.
- No destructive changes are made to the master `.blend`.

---

## 7. Home / Section 02 — Introduction

**Status:** `[NOT YET IMPLEMENTED]`

### Purpose

Explain what Aether represents in one concise statement. Keep the voice general and editorial rather than making the section a long first-person biography.

### Content direction

- A short positioning statement.
- A supporting sentence connecting technology, design, and visual expression.
- A clear CTA leading to the Work page.

### Layout

- Editorial text block with strong typographic hierarchy.
- Optional section index/eyebrow label.
- Controlled whitespace and alignment with the global grid.
- Avoid a second oversized Hero competing with the actual Hero.

### Interaction

- Subtle reveal on entering the viewport.
- CTA hover/focus treatment consistent with shared components.
- No interaction should be required to read the statement.

---

## 8. Home / Section 03 — Selected Work

**Status:** `[NOT YET IMPLEMENTED]`

### Purpose

Present four featured projects as a curated exhibition and provide the strongest evidence of Aether's capabilities.

### Content

- Exactly four featured projects in the initial Home specification.
- Each item should have a title, concise description, discipline/category, relevant image or media, and a destination when a detail page exists.
- Project selection and ordering should be curated, not automatically determined by view count.
- Do not invent project metadata; use actual project content.

### Layout

- Editorial grid or bento arrangement with varied card proportions.
- Shared hairline borders and controlled gaps.
- Strong imagery with concise text.
- Four projects should remain visually balanced rather than allowing one discipline to dominate without a deliberate editorial reason.

### Features

- Hover/focus image treatment.
- Project title and category metadata.
- Optional status metadata only when the status is meaningful and maintained.
- Card links to the appropriate project detail route.
- Avoid adding view-count UI unless reliable analytics data exists and there is a clear product reason.

### Interaction and motion

- Image scale or crop transition kept subtle.
- Text and metadata reveal without delaying access to the project link.
- Keyboard focus state must be visible.
- On touch devices, all relevant information must be visible without hover.

---

## 9. Home / Section 04 — Disciplines

**Status:** `[NOT YET IMPLEMENTED]`

### Purpose

Show the four creative disciplines with equal visual importance.

### Disciplines

1. Developer
2. 3D
3. Illustration
4. Graphic Design

Use consistent content depth and visual weight for all four disciplines. Do not imply a hierarchy by giving one discipline a significantly larger card unless this is explicitly revisited as a design decision.

### Layout

- Four balanced modules/cards or a responsive editorial grid.
- Each module includes a discipline label, concise explanation, and representative visual/detail.
- Reuse existing project imagery or actual work where available.
- Avoid generic stock visuals when original portfolio material exists.

### Interaction

- Controlled hover response (image movement, border emphasis, or text transition).
- Optional pointer parallax only if it remains subtle and does not impair reading.
- On mobile, use tap-safe presentation without hover-dependent content.

---

## 10. Home / Section 05 — Oracle Preview

**Status:** `[NOT YET IMPLEMENTED — DATA INTEGRATION REQUIRED]`

### Purpose

Show that Aether is connected to the wider creative/technical ecosystem while preserving Oracle's role as the dedicated publication.

Oracle is the place for technical articles, problem-solving write-ups, and documented learning. Aether should not duplicate that content with a separate Labs or documentation section.

### Content

- Display the **three latest Oracle articles**.
- Content should be retrieved automatically from Oracle through the monorepo's supported data/API layer.
- Show preview information only: title, short excerpt/summary, date, and optional category if the source provides it.
- The three entries are informational previews only.

### Interaction constraint — explicit decision

The Oracle previews on the Aether Home page must **not be clickable and must not expose interactive article actions**. They are visual/content previews, not navigation cards. Do not add article links, hover affordances implying clickability, or click handlers to these preview items.

If a future decision changes this, update this specification first.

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

**Status:** `[NOT YET IMPLEMENTED]`

### Purpose

Provide a clear final invitation to start a conversation or collaboration.

### Content

- Short, distinctive invitation.
- One primary CTA to the existing Contact route.
- Optional availability or response context only if accurate and maintained.

### Interaction

- Clear hover/focus feedback.
- Restrained entrance animation.
- No artificial urgency or fabricated availability status.

---

## 12. Home / Section 07 — Footer

**Status:** `[NOT YET IMPLEMENTED]`

### Content

- Aether identity/wordmark.
- Existing primary navigation.
- Relevant social destinations, using verified URLs from project configuration.
- Copyright/year treatment.
- Optional back-to-top control.

### Behavior

- Back-to-top must be keyboard accessible.
- External links should be clearly identified where appropriate.
- Avoid duplicating the entire navbar unnecessarily.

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
- A replacement for the custom R3F/GLSL ASCII pipeline.
- A reason to import large dependencies for a minor effect.

For every adopted component, inspect its source, dependencies, license/usage conditions, responsiveness, accessibility, reduced-motion behavior, and bundle impact. Adapt the implementation to Aether rather than copying demo styling unchanged.

---

# 17. Responsive and accessibility requirements

### Responsive behavior

- Fluid typography and spacing using the established responsive system.
- Desktop editorial/bento layouts collapse into a clear single-column sequence on mobile.
- The Hero uses adaptive scene resolution and character density.
- Mobile must not depend on hover.
- Touch devices may use a simplified camera interaction or a static camera.
- Keep the core content and CTA available if WebGL is unavailable.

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
- Ensure page remains readable before the 3D Hero is integrated.

**Acceptance:** all Home sections render responsively, content hierarchy is clear, Oracle previews are not clickable, and no fabricated content/data is present.

## Phase 2 — ASCII Hero proof of concept

- Load the compressed sample GLB.
- Configure the GLTF loader and required Draco decoder if needed.
- Build a minimal R3F scene.
- Implement the GPU ASCII conversion.
- Apply a dynamic gradient using existing tokens only.
- Test camera and lighting behavior.
- Build a static fallback and progressive loading state.

**Acceptance:** the sample model renders as full ASCII, the gradient responds to scene lighting, fallback works, and the scene can be controlled without blocking page content.

## Phase 3 — Original megastructure optimization

- Audit the original Blender master.
- Confirm scene-wide geometry and object statistics.
- Audit textures, materials, collections, and repeated geometry.
- Optimize selectively and export desktop/mobile variants.
- Compare the optimized output against the original composition.

**Acceptance:** original silhouette and defining structures remain recognizable; asset loads in the browser; no destructive edits to the master file.

## Phase 4 — Hero integration and interaction polish

- Replace sample GLB with the optimized megastructure.
- Tune character density and render resolution.
- Finalize camera mode and interaction set.
- Integrate selected React Bits components where useful.
- Tune loading, fallback, and reduced-motion behavior.

**Acceptance:** the Hero is visually coherent, readable, responsive, and stable on representative devices.

## Phase 5 — Home QA and performance validation

- Test desktop, tablet, and mobile breakpoints.
- Test keyboard and touch interactions.
- Test WebGL failure and reduced-motion scenarios.
- Measure asset transfer, loading, decode, memory, draw calls, and FPS.
- Check i18n and token compliance.
- Check that Oracle previews remain non-interactive.

**Acceptance:** no critical layout/accessibility errors, no unapproved color tokens, no broken content paths, and performance trade-offs are documented.

## Phase 6 — Subsequent pages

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
8. Keep components focused and reusable, especially the ASCII rendering system.
9. Avoid unnecessary abstractions, dependencies, and premature optimization.
10. Respect accessibility, responsive behavior, reduced motion, and graceful fallbacks.
11. Do not claim a feature is complete without testing the actual behavior.
12. Report changed files, implementation decisions, tests performed, known limitations, and any unresolved decisions.

---

# 21. Open decisions

The following items remain open and must be confirmed or tested before being treated as final:

- Final Hero camera mode: cinematic perspective, controlled orbit, or fixed cinematic view.
- Final ASCII character density/ramp after testing against the actual model.
- Whether vegetation remains fully represented, is reduced, or is simplified for the web export.
- Final desktop/mobile GLB size and rendering-quality targets after profiling.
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
| Home Hero | Existing typographic Hero; ASCII Hero is a new target |
| Home Introduction | Not yet implemented |
| Four featured projects | Not yet implemented |
| Four disciplines | Not yet implemented |
| Oracle preview integration | Not yet implemented |
| Contact CTA / Footer on Home | Not yet implemented |
| About | Not yet implemented |
| Work archive | Routes/stubs documented; full experience not implemented |
| Project detail | Route documented; full experience not implemented |
| Contact | Not yet implemented |
| ASCII renderer | Not yet implemented |
| Megastructure web export | Audit/optimization pending |