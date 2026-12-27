# Pages — Oracle (Web Artikel Mandiri)

> Struktur route terverifikasi: `Oracle/app/` — articles, articles/[slug],
> series, series/[slug], about, config, loading, not-found, api/revalidate.
> Komponen: `components/{about,article,home,layout,providers,series}`.

Oracle adalah aplikasi Next.js mandiri, single-language (tanpa next-intl),
dengan ISR + on-demand revalidation (`revalidateTag('posts'|'post:slug'|'tags')`
dipicu webhook dari Server saat Atlas mengubah artikel).

## Arah visual — The Source of Knowledge (target)

- Editorial, bukan grid teknis. Whitespace lapang, border secukupnya.
- Beranda: header → featured story → artikel terbaru → pilihan editorial → topik → koleksi → footer.
- Judul menggunakan kombinasi ZZZ font dan instrumentalserif, isi Metropolis-bold atau monsterrat, metadata IBM Plex Mono.
- Aurora hanya di hero dan artikel unggulan.

## Halaman baca

Kolom tengah maksimal `70ch`, latar solid, tanpa animasi atau glass. Daftar isi, progres baca, dan artikel terkait bersifat opsional.

## Struktur halaman artikel (spec, minus komentar)

```
Breadcrumb (Series / [Judul])
Metadata Bar (tanggal, tag topik, status: RESOLVED/ONGOING)
Judul (Cormorant Garamond)
Body (Markdown)
├── H2/H3
├── Paragraf (text-primary, line-height 1.75)
├── Blockquote (border kiri aksen)
└── Code block (monospace, syntax highlight, bg lebih gelap, overflow-x-auto di <pre>)
Tag Footer (pills, sama styling Tag Pills Aether)
```

> ⚠️ Bab 6 dokumen lama masih memuat **Comment/Thread Section** — sistem
> komentar sudah **dihapus total** dari Oracle. Bagian itu
> tidak berlaku; rail & panel komentar sudah dihapus dari kode.

## Mobile

Artikel sudah halaman penuh — cukup kompresi bento untuk metadata bar; code
block horizontal-scroll terkontrol di dalam `<pre>`.

## Navbar & Mega Menu

Oracle tetap memakai `Navbar` dari `@kairoshi/ui` (`Packages/ui/src/Navbar/**`, kembali *locked* pasca task) **tanpa** animasi hover `RollingText` dan **tanpa** penciutan hamburger saat scroll.

- Item `Articles` memakai `NavMegaMenuItemData` (`type: "mega"`) yang merender `MegaMenuPanel` selebar `max-width: 1440px`, 3 kolom dipisah hairline `1px solid var(--color-border)`, sudut tajam, warna dari token.
  - Kolom 1: card artikel terbaru (`getPosts({ limit: 1, sortBy: 'publishedAt', sortOrder: 'desc' })` → `/articles/[slug]`).
  - Kolom 2: card series terbaru (`getSeries({ limit: 1, sortBy: 'createdAt', sortOrder: 'desc' })` → `/series/[slug]`).
  - Kolom 3: tautan `View All Articles` (`/articles`) dan indeks topik dari `getTags()` (`/articles?tags=[slug]`).
- Perilaku: slide atas→bawah memakai `transform` + `clip-path` (bukan `height`), latar diredupkan, buka saat hover (`150ms`) atau keyboard tanpa celah hover; tutup dengan `Escape`, klik luar, fokus keluar, atau `scroll`. `prefers-reduced-motion: reduce` langsung tampil statis.
- Di drawer mobile (`< 960px`), item `Articles` menjadi accordion ringkas dari `mobileContent`.
- Data dikirim dari Server Component `Oracle/app/layout.tsx` melalui prop `megaMenuData?: OracleMegaMenuData` pada `BlogNavbar` (menggunakan `Promise.allSettled` sehingga kegagalan API menampilkan fallback aman).
- Item `Home`, dropdown `Series`, `About`, pemilih bahasa, sosial, logo, dan `GridLine` bawah tidak berubah.

## Bahasa

Single-language. Field `language` per artikel akan ditambahkan (TODO #8).
