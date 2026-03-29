'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Search, Sun, Moon, BookOpen, ArrowUp, SortAsc, X, Library } from 'lucide-react';
import { BookGrid } from '@/components/BookGrid';
import {
  useInfiniteBooks, useAllBooks, useTotalCount, useLoadedCount,
} from '@/hooks/useInfiniteBooks';
import { useDebounce } from '@/hooks/useDebounce';
import type { Book } from '@/lib/openLibrary';

const DEFAULT_QUERY = 'science';
const QUICK_FILTERS = ['science', 'mathematics', 'history', 'biology', 'astronomy'] as const;
const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance'    },
  { value: 'year_desc', label: 'Year ↓ Newest' },
  { value: 'year_asc',  label: 'Year ↑ Oldest' },
] as const;
type SortValue = typeof SORT_OPTIONS[number]['value'];

function sortBooks(books: Book[], sort: SortValue): Book[] {
  if (sort === 'relevance') return books;
  return [...books].sort((a, b) => {
    const aY = a.first_publish_year ?? 0;
    const bY = b.first_publish_year ?? 0;
    return sort === 'year_desc' ? bY - aY : aY - bY;
  });
}

function LibraryInner() {
  const router        = useRouter();
  const searchParams  = useSearchParams();
  const { theme, setTheme } = useTheme();

  const [inputValue,   setInputValue]   = useState(searchParams.get('q') ?? DEFAULT_QUERY);
  const [sort,         setSort]         = useState<SortValue>('relevance');
  const [showBackTop,  setShowBackTop]  = useState(false);
  const [mounted,      setMounted]      = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const debouncedQuery = useDebounce(inputValue, 400);

  // Sync query to URL
  useEffect(() => {
    if (!debouncedQuery.trim()) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('q', debouncedQuery);
    router.replace(`/library?${params.toString()}`, { scroll: false });
  }, [debouncedQuery, router, searchParams]);

  // Back-to-top visibility
  useEffect(() => {
    const handler = () => setShowBackTop(window.scrollY > 500);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const scrollToTop = useCallback(() => window.scrollTo({ top: 0, behavior: 'smooth' }), []);

  // TanStack Query
  const {
    data, fetchNextPage, hasNextPage, isFetchingNextPage,
    isLoading, isError, error,
  } = useInfiniteBooks(debouncedQuery || DEFAULT_QUERY);

  const allBooks   = useAllBooks(data);
  const totalCount = useTotalCount(data);
  const loaded     = useLoadedCount(data);
  const sorted     = sortBooks(allBooks, sort);

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)' }}>

      {/* ── HEADER ── */}
      <header className="app-header">
        <div style={{ maxWidth:1440, margin:'0 auto', padding:'14px 20px' }}>

          {/* Top row */}
          <div style={{ display:'flex', alignItems:'center', gap:14, flexWrap:'wrap' }}>

            {/* Logo */}
            <div style={{ display:'flex', alignItems:'center', gap:9, flexShrink:0 }}>
              <div style={{
                width:34, height:34, borderRadius:8,
                background:'var(--accent)', display:'flex',
                alignItems:'center', justifyContent:'center',
              }}>
                <Library style={{ width:18, height:18, color:'#0a0a0f' }} />
              </div>
              <span style={{
                fontFamily:'var(--font-cormorant,Georgia,serif)',
                fontSize:'1.35rem', fontWeight:600, color:'var(--text)',
                letterSpacing:'-0.02em', whiteSpace:'nowrap',
              }}>
                Bibliotheca
              </span>
            </div>

            {/* Search */}
            <div style={{ position:'relative', flex:'1 1 280px', minWidth:200 }}>
              <Search style={{
                position:'absolute', left:13, top:'50%', transform:'translateY(-50%)',
                width:15, height:15, color:'var(--text-muted)', pointerEvents:'none',
              }} />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Search books, authors, topics…"
                className="search-input"
                aria-label="Search books"
              />
              {inputValue && (
                <button
                  onClick={() => setInputValue('')}
                  style={{
                    position:'absolute', right:11, top:'50%', transform:'translateY(-50%)',
                    background:'none', border:'none', cursor:'pointer',
                    color:'var(--text-muted)', display:'flex', alignItems:'center', padding:2,
                  }}
                  aria-label="Clear"
                >
                  <X style={{ width:14, height:14 }} />
                </button>
              )}
            </div>

            {/* Sort */}
            <div style={{ display:'flex', alignItems:'center', gap:7 }}>
              <SortAsc style={{ width:15, height:15, color:'var(--text-muted)', flexShrink:0 }} />
              <select
                className="sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortValue)}
                aria-label="Sort"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {/* Theme toggle */}
            {mounted && (
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label="Toggle theme"
                style={{
                  background:'var(--surface)', border:'1px solid var(--border)',
                  borderRadius:8, padding:'8px 10px', cursor:'pointer',
                  color:'var(--text-muted)', display:'flex', alignItems:'center',
                  transition:'all 0.2s', flexShrink:0,
                }}
              >
                {theme === 'dark'
                  ? <Sun  style={{ width:17, height:17 }} />
                  : <Moon style={{ width:17, height:17 }} />
                }
              </button>
            )}
          </div>

          {/* Quick filter chips */}
          <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:12, flexWrap:'wrap' }}>
            <span style={{
              fontSize:'0.7rem', color:'var(--text-muted)',
              letterSpacing:'0.06em', textTransform:'uppercase',
              fontWeight:500, whiteSpace:'nowrap', fontFamily:'sans-serif',
            }}>
              Quick&nbsp;filters
            </span>
            {QUICK_FILTERS.map((f) => (
              <button
                key={f}
                className={`chip${debouncedQuery === f ? ' active' : ''}`}
                onClick={() => setInputValue(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ── Meta row ── */}
      {!isLoading && allBooks.length > 0 && (
        <div style={{
          maxWidth:1440, margin:'0 auto', padding:'16px 20px 0',
          display:'flex', alignItems:'center', gap:7, fontFamily:'sans-serif',
        }}>
          <BookOpen style={{ width:14, height:14, color:'var(--accent)' }} />
          <p style={{ fontSize:'0.8125rem', color:'var(--text-muted)' }}>
            Showing{' '}
            <span style={{ color:'var(--accent)', fontWeight:600 }}>
              {loaded.toLocaleString()}
            </span>
            {' '}of{' '}
            <span style={{ fontWeight:500, color:'var(--text)' }}>
              {totalCount.toLocaleString()}
            </span>
            {' '}for{' '}
            <span style={{
              fontFamily:'var(--font-cormorant,Georgia,serif)',
              fontStyle:'italic', color:'var(--text)', fontWeight:500,
            }}>
              &ldquo;{debouncedQuery}&rdquo;
            </span>
          </p>
        </div>
      )}

      {/* ── Main grid ── */}
      <main style={{ maxWidth:1440, margin:'0 auto', padding:'22px 20px 80px' }}>
        <BookGrid
          books={sorted}
          isLoading={isLoading}
          isError={isError}
          error={error as Error | null}
          fetchNextPage={fetchNextPage}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
        />
      </main>

      {/* ── Back to top ── */}
      <button
        onClick={scrollToTop}
        aria-label="Back to top"
        style={{
          position:'fixed', bottom:28, right:28,
          width:46, height:46, borderRadius:'50%',
          background:'var(--accent)', border:'none', cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center',
          boxShadow:'0 4px 20px var(--accent-glow)',
          transition:'all 0.3s cubic-bezier(0.34,1.56,0.64,1)',
          opacity: showBackTop ? 1 : 0,
          transform: showBackTop ? 'scale(1)' : 'scale(0.7)',
          pointerEvents: showBackTop ? 'auto' : 'none',
          zIndex:200,
        }}
      >
        <ArrowUp style={{ width:20, height:20, color:'#0a0a0f' }} />
      </button>
    </div>
  );
}

export default function LibraryPage() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight:'100vh', display:'flex', alignItems:'center',
        justifyContent:'center', background:'var(--bg)',
      }}>
        <BookOpen style={{
          width:36, height:36, color:'var(--accent)',
          animation:'spin 1s linear infinite',
        }} />
      </div>
    }>
      <LibraryInner />
    </Suspense>
  );
}
