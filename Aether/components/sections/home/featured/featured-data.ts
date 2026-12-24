import creativityPlaceholder from '../../../../../Packages/assets/placeholder/creativity.png';
import developmentPlaceholder from '../../../../../Packages/assets/placeholder/development.png';

export type ProjectChapter = 'development' | 'creative';

export interface FeaturedProjectItem {
  /** PLACEHOLDER: ganti dengan data API/CMS saat integrasi backend tersedia. */
  id: string;
  slug: string;
  chapter: ProjectChapter;
  chapterCode: 'DEV' | 'CRE';
  index: string;
  category: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  year: string;
}

export interface FeaturedProjectCopy {
  category: string;
  title: string;
  description: string;
  imageAlt: string;
}

export const CHAPTER_BACKGROUNDS: Record<ProjectChapter, string> = {
  development: developmentPlaceholder.src,
  creative: creativityPlaceholder.src,
};

const PLACEHOLDER_META: Array<{
  id: string;
  slug: string;
  chapter: ProjectChapter;
  chapterCode: 'DEV' | 'CRE';
  index: string;
  year: string;
  image: string;
}> = [
  {
    id: 'placeholder-dev-01',
    slug: 'orbital-telemetry-console',
    chapter: 'development',
    chapterCode: 'DEV',
    index: '01',
    year: '2026',
    image: developmentPlaceholder.src,
  },
  {
    id: 'placeholder-dev-02',
    slug: 'monolith-design-system',
    chapter: 'development',
    chapterCode: 'DEV',
    index: '02',
    year: '2026',
    image: developmentPlaceholder.src,
  },
  {
    id: 'placeholder-cre-03',
    slug: 'spectral-type-poster-series',
    chapter: 'creative',
    chapterCode: 'CRE',
    index: '03',
    year: '2026',
    image: creativityPlaceholder.src,
  },
  {
    id: 'placeholder-cre-04',
    slug: 'nocturne-spatial-study',
    chapter: 'creative',
    chapterCode: 'CRE',
    index: '04',
    year: '2026',
    image: creativityPlaceholder.src,
  },
];

/**
 * PLACEHOLDER: merakit 4 proyek unggulan statis dari teks lokal (en/id).
 * Tidak terhubung ke API atau database.
 */
export function buildPlaceholderProjects(copyItems: FeaturedProjectCopy[]): FeaturedProjectItem[] {
  return PLACEHOLDER_META.map((meta, idx) => {
    const copy = copyItems[idx] ?? {
      category: meta.chapter === 'development' ? 'Development' : 'Creative',
      title: `Project ${meta.index}`,
      description: 'Placeholder project description.',
      imageAlt: `Placeholder visual for project ${meta.index}`,
    };

    return {
      ...meta,
      category: copy.category,
      title: copy.title,
      description: copy.description,
      imageAlt: copy.imageAlt,
    };
  });
}
