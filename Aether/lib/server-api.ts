// Server-side API helpers for Aether Home (never connects directly to DB).

export interface ServerProject {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnail: string | null;
  images: string[];
  techStack: string[];
  featured: boolean;
  order: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  publishedAt: string | null;
  createdAt: string;
}

export interface OraclePostPreview {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category?: 'DEVELOPMENT' | 'CREATIVITY' | null;
  publishedAt: string | null;
  createdAt: string;
}

export type FetchResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'error' };

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1').replace(/\/$/, '');

async function fetchJson<T>(path: string, tag: string): Promise<FetchResult<T>> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 300, tags: [tag] },
    });

    if (!res.ok) {
      console.warn(`[server-api] ${res.status} ${res.statusText} for ${path}`);
      return { status: 'error' };
    }

    const payload = await res.json();
    const list = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.data?.data)
        ? payload.data.data
        : null;

    if (!list) {
      return { status: 'error' };
    }

    return { status: 'ok', data: list as T };
  } catch {
    return { status: 'error' };
  }
}

export function getFeaturedProjects(limit = 4): Promise<FetchResult<ServerProject[]>> {
  return fetchJson<ServerProject[]>(
    `/projects?featured=true&limit=${limit}&sortBy=order&sortOrder=asc`,
    'projects'
  );
}

export function getLatestProjects(limit = 2): Promise<FetchResult<ServerProject[]>> {
  return fetchJson<ServerProject[]>(
    `/projects?page=1&limit=${limit}&sortBy=publishedAt&sortOrder=desc`,
    'projects'
  );
}

export function getLatestOraclePosts(limit = 3): Promise<FetchResult<OraclePostPreview[]>> {
  return fetchJson<OraclePostPreview[]>(
    `/posts?page=1&limit=${limit}&sortBy=publishedAt&sortOrder=desc`,
    'posts'
  );
}
