'use client';

import { useRef, useEffect, useMemo, useState, useCallback, memo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { AlertCircle, BookOpen, Loader2, CheckCircle } from 'lucide-react';
import type { Book } from '@/lib/openLibrary';
import BookCard, { BookCardSkeleton } from './BookCard';

const CARD_HEIGHT   = 390;
const ROW_GAP       = 20;
const COL_GAP       = 20;
const OVERSCAN      = 4;
const SKELETON_COUNT = 10;

function getColumns(width: number): number {
  if (width < 480)  return 1;
  if (width < 700)  return 2;
  if (width < 1024) return 3;
  if (width < 1400) return 4;
  return 5;
}

interface BookGridProps {
  books: Book[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  isFetchingNextPage: boolean;
  hasNextPage: boolean | undefined;
  fetchNextPage: () => void;
}

export const BookGrid = memo(function BookGrid({
  books, isLoading, isError, error,
  isFetchingNextPage, hasNextPage, fetchNextPage,
}: BookGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(4);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      setColumns(getColumns(entries[0].contentRect.width));
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const rows = useMemo(() => {
    const result: Book[][] = [];
    for (let i = 0; i < books.length; i += columns) {
      result.push(books.slice(i, i + columns));
    }
    return result;
  }, [books, columns]);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () =>
      typeof window !== 'undefined'
        ? (document.documentElement as unknown as Element)
        : null,
    estimateSize: useCallback(() => CARD_HEIGHT + ROW_GAP, []),
    overscan: OVERSCAN,
    scrollMargin:
      typeof window !== 'undefined'
        ? (containerRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY
        : 0,
  });

  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sentinelRef.current || !hasNextPage || isFetchingNextPage) return;
    const io = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) fetchNextPage(); },
      { rootMargin: '400px' },
    );
    io.observe(sentinelRef.current);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) {
    return (
      <div style={{
        display:'grid',
        gridTemplateColumns:`repeat(${columns}, minmax(0,1fr))`,
        gap: COL_GAP,
      }}>
        {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
          <BookCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        icon={<AlertCircle style={{ width:44, height:44, color:'#e05252' }} />}
        title="Something went wrong"
        subtitle={error?.message ?? 'Failed to load books. Please try again.'}
      />
    );
  }

  if (books.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen style={{ width:44, height:44, color:'var(--accent)' }} />}
        title="No books found"
        subtitle="Try a different search term or pick a quick filter above."
      />
    );
  }

  return (
    <div ref={containerRef}>
      <div style={{ position:'relative', height: rowVirtualizer.getTotalSize() }}>
        {rowVirtualizer.getVirtualItems().map((vRow) => {
          const row = rows[vRow.index];
          return (
            <div
              key={vRow.key}
              data-index={vRow.index}
              ref={rowVirtualizer.measureElement}
              style={{
                position:'absolute', top:0, left:0, right:0,
                transform:`translateY(${vRow.start - rowVirtualizer.options.scrollMargin}px)`,
                display:'grid',
                gridTemplateColumns:`repeat(${columns}, minmax(0,1fr))`,
                gap: COL_GAP,
                paddingBottom: ROW_GAP,
              }}
            >
              {row.map((book, ci) => (
                <div key={book.key} className="animate-fade-up" style={{ animationDelay:`${ci*60}ms` }}>
                  <BookCard book={book} delay={ci * 60} />
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <div ref={sentinelRef} style={{ height:1 }} />

      {isFetchingNextPage && (
        <div style={{ textAlign:'center', padding:'32px 0' }}>
          <Loader2 style={{
            width:28, height:28, color:'var(--accent)',
            animation:'spin 0.9s linear infinite', display:'inline-block',
          }} />
        </div>
      )}

      {!hasNextPage && books.length > 0 && (
        <div style={{
          display:'flex', flexDirection:'column', alignItems:'center',
          gap:10, padding:'48px 24px', textAlign:'center',
        }}>
          <CheckCircle style={{ width:26, height:26, color:'var(--accent)', opacity:0.8 }} />
          <p style={{
            fontSize:'0.8125rem', color:'var(--text-muted)',
            letterSpacing:'0.04em', textTransform:'uppercase', fontFamily:'sans-serif',
          }}>
            All {books.length.toLocaleString()} books loaded
          </p>
        </div>
      )}
    </div>
  );
});

function EmptyState({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div style={{
      display:'flex', flexDirection:'column', alignItems:'center',
      justifyContent:'center', gap:16, padding:'80px 24px', textAlign:'center',
    }}>
      <div style={{
        width:80, height:80, borderRadius:'50%',
        background:'var(--accent-glow)',
        display:'flex', alignItems:'center', justifyContent:'center',
      }}>
        {icon}
      </div>
      <h3 style={{
        fontFamily:'var(--font-cormorant,Georgia,serif)',
        fontSize:'1.4rem', fontWeight:600, color:'var(--text)',
      }}>
        {title}
      </h3>
      <p style={{ fontSize:'0.9rem', color:'var(--text-muted)', maxWidth:360, lineHeight:1.6 }}>
        {subtitle}
      </p>
    </div>
  );
}
