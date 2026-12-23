# Motion Spec

> Sumber kebenaran: `Aether/components/motion/fade/FadeUp.tsx`,
> `Aether/components/motion/reveal/Reveal.tsx`, dan `AGENTS.md`.
>
> **Update 2026-12-11** — Keyframes CRT dihapus. Nilai durasi/easing
> diverifikasi dari file komponen nyata.

## Token motion (nilai terverifikasi)

| Komponen / Interaksi | Durasi | Easing | Sumber |
|---|---|---|---|
| `FadeUp` entrance | `200ms` (0.2s) | `[0.16, 1, 0.3, 1]` Ease Out Quart | `FadeUp.tsx` |
| `Reveal` clip-path sweep | `600ms` (0.6s) | `[0.77, 0, 0.18, 1]` custom | `Reveal.tsx` |
| `TextReveal` per karakter | `200ms` per char, stagger `0.03s` | `[0.16, 1, 0.3, 1]` | `Reveal.tsx` (TextReveal) |
| Stagger delay antar child | `80ms` (0.08s) default | — | `FadeUp.tsx` (Stagger) + `lib/motion.ts` |
| Stagger delay awal | `100ms` (0.1s) default | — | `FadeUp.tsx` (Stagger) + `lib/motion.ts` |
| Micro hover / fokus | `150ms` (0.15s) | `[0.25, 1, 0.5, 1]` | `Aether/lib/motion.ts` (`microHover`) |
| Boot reveal / intro besar | `400ms` (0.4s) | `[0.76, 0, 0.24, 1]` (`bootReveal`) | `Aether/lib/motion.ts` |
| Hover delay dropdown close | `~150ms` | — | Konvensi AGENTS.md |
| Exit / slide-out panel | `180ms` (0.18s) | `[0.4, 0, 1, 1]` Ease In | `Aether/lib/motion.ts` (`exit`) |
| Custom cursor state change | `120ms` (`--motion-fast`) | CSS `ease-out` | `CustomCursor.module.css` |

> Drift dicatat: `Reveal.tsx` meng-hardcode ease `[0.77, 0, 0.18, 1]`, sedangkan
> token `bootReveal` di `Aether/lib/motion.ts` adalah `[0.76, 0, 0.24, 1]`
> (dipakai `revealLeftVariants`). Selaraskan saat menyentuh file itu; jangan
> menambah varian easing ketiga.


## Komponen motion yang tersedia

Lokasi: `Aether/components/motion/` (dicek ulang 2026-12-20).

Diekspor via `Aether/components/motion/index.ts`:

| Export | File | Fungsi |
|---|---|---|
| `FadeUp` | `fade/FadeUp.tsx` | Wrapper entrance fade + translateY ke atas |
| `Stagger` | `fade/FadeUp.tsx` | Container stagger untuk animasi berurutan |
| `FadeUpItem` | `fade/FadeUp.tsx` | Child dari `Stagger` |
| `StaggerList` | `fade/FadeUp.tsx` | Shorthand list dengan stagger |
| `Reveal` | `reveal/Reveal.tsx` | Clip-path sweep (left/right/up/down) |
| `TextReveal` | `reveal/Reveal.tsx` | Karakter per karakter reveal |

Komponen lain di folder yang sama (tidak lewat `index.ts`, import langsung per path):

| Komponen | File | Fungsi |
|---|---|---|
| `CustomCursor` | `cursor/CustomCursor.tsx` | Kursor custom (transisi state `--motion-fast` 120ms) |
| `ScrollProgress` | `scroll-progress/ScrollProgress.tsx` | Indikator progres scroll |
| `BgTopography` | `background-topography/BgTopography.tsx` | Background WebGL topografi (loop, lihat aturan pause offscreen) |

Semua komponen reveal memakai `whileInView` + `viewport={{ once: true, margin: "-50px" }}` —
animasi hanya berjalan sekali saat elemen masuk viewport.

> Subfolder `magnetic/` dan `transition/` masih kosong (tidak ada file komponen).
> `Aether/lib/motion.ts` memuat token ease/duration/variants kanonik
> (`bootReveal`, `snappyEntrance`, `microHover`, `exit`) — gunakan token ini,
> jangan menulis angka easing baru di komponen.

## Library mapping

- **Framer Motion** — animasi berbasis state React (entrance/exit, panel open/close, hover micro-interaction, popover, semua komponen `motion/`).
- **GSAP + ScrollTrigger** — `HeroIntroBridge` tetap terpisah (`pin: true`, `refreshPriority: 1`, `end: '+=270%'` desktop / `+=180%` mobile). Section 02 Introduction **tidak di-pin**: tiap elemen memakai `ScrollTrigger` scrub sendiri dalam alur dokumen normal (`overflow-x: clip`), dengan kolom kanan `position: sticky; top: 96px` selama section berlangsung.
- **Lenis** — smooth scroll yang disinkronkan langsung ke `gsap.ticker` (`lenis.raf(time * 1000)`, `lagSmoothing(0)`, `lenis.on('scroll', ScrollTrigger.update)`) sehingga hanya berjalan satu RAF loop; `ScrollTrigger.refresh()` dipanggil setelah `document.fonts.ready`.
- **CSS native transition** — micro-interaction ringan (border hover, underline, `transition: all 150ms ease-out`).

### Intro Pixel Portrait (`IntroPixelPortrait`)

- Canvas 2D offscreen-cached yang merender efek pixel pecah → menyatu pada rentang `45–80%` timeline intro.
- Tidak memakai RAF loop kontinu: frame hanya digambar ulang saat progres scroll berubah, resize, atau load gambar, serta berhenti saat offscreen (`IntersectionObserver`) atau tab tersembunyi (`visibilitychange`).
- DPR di-cap maksimum 2; mobile (`< 1024px`) dan `prefers-reduced-motion` memakai foto statis tanpa canvas.

## Budget library & properti animasi (terkunci)

- Library animasi hanya: `framer-motion` ^12, `gsap` ^3.15 (+ `@gsap/react`), `lenis`
  (smooth scroll), CSS transition/transform. Jangan menambah library animasi lain.
- Properti yang boleh dianimasikan: `transform`, `opacity`, `clip-path`.
- Dilarang menganimasikan `width`, `height`, `top`, `left`, atau `filter: blur()`
  secara berkelanjutan (layout/paint berat).
- Loop render (canvas/WebGL seperti `BgTopography`) wajib pause saat offscreen
  (`IntersectionObserver`) atau tab tersembunyi; DPR di-cap maksimum 2.
- `prefers-reduced-motion: reduce` mematikan parallax, aurora bergerak, dan reveal
  berbasis transform.

## Dropdown/popover — konvensi resmi

`AnimatePresence` + hover delay (`setTimeout` ±150ms sebelum close) +
`padding-top` sebagai jembatan hover (bukan `margin-top`).

## State machine komponen

```
IDLE ──(hover/fokus)──> FOCUSED
  │
  (submit / open panel)
  ▼
PROCESSING (skeleton / loading singkat)
  │
  (sukses)
  ▼
RESOLVED (konfirmasi visual + micro-feedback)
```

Dipakai di: Interactive Contact Form, Detail Panel. Transisi antar card dalam
panel: Exit 180ms → Snappy Entrance 200ms berurutan, bukan cross-fade.

## Keyframes di globals.css (Aether)

| Keyframe | Durasi | Status |
|---|---|---|
| `glow-pulse` | 2s | Aktif — glow pulse (warna mengikuti token `accent`) |
| `fade-up` | 0.5s | Aktif — CSS fallback untuk FadeUp |
| `reveal-left` | 0.6s `cubic-bezier(0.77,0,0.18,1)` | Aktif — CSS fallback untuk Reveal |
| `shimmer` | — | Aktif — skeleton loading |
| ~~`crt-on`~~ | — | **Dihapus** 2026-12-11 |
| ~~`scan-line`~~ | — | **Dihapus** 2026-12-11 |
| ~~`glitch`~~ | — | **Dihapus** 2026-12-11 |

## Token target (MONOLITH)

| Token | Nilai |
|---|---|
| `--motion-fast` | 120ms |
| `--motion-base` | 200ms |
| `--motion-slow` | 400ms |
| `--motion-ambient` | 20s atau lebih |

| App | Karakter |
|---|---|
| ATLAS | Minimal: hover dan transisi state |
| ORACLE | Tenang: tanpa animasi di belakang teks artikel |
| AETHER | Sinematik: scroll reveal, parallax halus, aurora lambat |

`prefers-reduced-motion: reduce` mematikan parallax, aurora bergerak, dan reveal berbasis transform.
