export interface Book {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  subject?: string[];
  isbn?: string[];
  edition_count?: number;
}

export interface SearchResponse {
  q: string;
  docs: Book[];
  numFound: number;
  start: number;
}

export const ITEMS_PER_PAGE = 20;

const SEARCH_BASE = 'https://openlibrary.org/search.json';
const COVERS_BASE = 'https://covers.openlibrary.org/b/id';
const FIELDS = 'key,title,author_name,first_publish_year,cover_i,subject,edition_count';

export function getCoverUrl(cover_i: number | undefined, size: 'L' | 'M' | 'S' = 'L'): string {
  if (!cover_i) return '';
  return `${COVERS_BASE}/${cover_i}-${size}.jpg`;
}

export function getCoverFallback(cover_i: number | undefined): string {
  return getCoverUrl(cover_i, 'M');
}

export function formatAuthors(authors: string[] | undefined): string {
  if (!authors || authors.length === 0) return 'Unknown Author';
  if (authors.length === 1) return authors[0];
  return authors.slice(0, -1).join(', ') + ' & ' + authors[authors.length - 1];
}

export async function fetchBooks(query: string, page: number): Promise<SearchResponse> {
  if (!query.trim()) throw new Error('Query must not be empty');

  const url = new URL(SEARCH_BASE);
  url.searchParams.set('q', query.trim());
  url.searchParams.set('page', String(page));
  url.searchParams.set('limit', String(ITEMS_PER_PAGE));
  url.searchParams.set('fields', FIELDS);

  const res = await fetch(url.toString(), { next: { revalidate: 300 } });
  if (!res.ok) throw new Error(`Open Library error: ${res.status}`);
  return res.json() as Promise<SearchResponse>;
}
