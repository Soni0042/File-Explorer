'use client';

import { useState, memo } from 'react';
import { BookOpen } from 'lucide-react';
import type { Book } from '@/lib/openLibrary';
import { getCoverUrl, getCoverFallback, formatAuthors } from '@/lib/openLibrary';

interface BookCardProps {
  book: Book;
  delay?: number;
}

const BookCard = memo(function BookCard({ book, delay = 0 }: BookCardProps) {
  const [imgSrc, setImgSrc] = useState<string>(getCoverUrl(book.cover_i, 'L'));
  const [imgError, setImgError] = useState(false);

  const handleImgError = () => {
    if (imgSrc.endsWith('-L.jpg') && book.cover_i) {
      setImgSrc(getCoverFallback(book.cover_i));
    } else {
      setImgError(true);
    }
  };

  const hasCover  = !!book.cover_i && !imgError;
  const subjects  = (book.subject ?? []).slice(0, 3);
  const authors   = formatAuthors(book.author_name);

  return (
    <article
      className="glass animate-fade-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      {/* Cover */}
      <div className="cover-container">
        {hasCover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgSrc}
            alt={`Cover of ${book.title}`}
            onError={handleImgError}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <PlaceholderCover title={book.title} />
        )}

        {/* Year badge */}
        {book.first_publish_year && (
          <div style={{
            position:'absolute', top:10, right:10, zIndex:2,
            background:'rgba(0,0,0,0.65)', backdropFilter:'blur(8px)',
            border:'1px solid rgba(255,255,255,0.12)', color:'#fff',
            fontSize:'0.7rem', fontWeight:600, padding:'3px 8px',
            borderRadius:999, letterSpacing:'0.04em',
          }}>
            {book.first_publish_year}
          </div>
        )}

        {/* Bottom gradient */}
        <div style={{
          position:'absolute', inset:0, zIndex:1,
          background:'linear-gradient(to top, rgba(0,0,0,0.55) 0%, transparent 50%)',
        }} />
      </div>

      {/* Body */}
      <div style={{ padding:'14px 16px 16px', display:'flex', flexDirection:'column', gap:8 }}>
        <h3
          className="line-clamp-2"
          style={{
            fontFamily:'var(--font-cormorant,Georgia,serif)',
            fontSize:'1.0625rem', fontWeight:600,
            lineHeight:1.3, color:'var(--text)', letterSpacing:'-0.01em',
          }}
        >
          {book.title}
        </h3>

        <p
          className="line-clamp-1"
          style={{ fontSize:'0.8125rem', color:'var(--text-muted)', fontWeight:400 }}
        >
          {authors}
        </p>

        {subjects.length > 0 && (
          <div style={{ display:'flex', flexWrap:'wrap', gap:4, marginTop:2 }}>
            {subjects.map((s) => (
              <span key={s} className="badge">
                {s.length > 22 ? s.slice(0, 22) + '…' : s}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
});

export default BookCard;

// ── Placeholder ──────────────────────────────────

function PlaceholderCover({ title }: { title: string }) {
  const hue = [...title].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return (
    <div
      style={{
        width:'100%', height:'100%',
        display:'flex', alignItems:'center', justifyContent:'center',
        background:`linear-gradient(135deg,
          hsl(${hue},40%,12%) 0%,
          hsl(${(hue+30)%360},50%,18%) 50%,
          hsl(${(hue+60)%360},35%,14%) 100%)`,
      }}
    >
      <div style={{
        display:'flex', flexDirection:'column', alignItems:'center',
        gap:12, padding:24, textAlign:'center',
      }}>
        <BookOpen style={{ width:38, height:38, color:`hsl(${hue},60%,65%)`, opacity:0.7 }} />
        <p
          className="line-clamp-2"
          style={{
            color:`hsl(${hue},50%,75%)`, fontSize:'0.7rem',
            fontWeight:500, lineHeight:1.4, opacity:0.8, maxWidth:110,
          }}
        >
          {title}
        </p>
      </div>
    </div>
  );
}

// ── Skeleton ─────────────────────────────────────

export function BookCardSkeleton() {
  return (
    <div style={{
      background:'var(--surface)', border:'1px solid var(--border)',
      borderRadius:'var(--radius)', overflow:'hidden',
    }}>
      <div className="skeleton" style={{ width:'100%', aspectRatio:'2/3', borderRadius:'10px 10px 0 0' }} />
      <div style={{ padding:'14px 16px 16px', display:'flex', flexDirection:'column', gap:8 }}>
        <div className="skeleton" style={{ height:17, width:'80%' }} />
        <div className="skeleton" style={{ height:17, width:'55%' }} />
        <div className="skeleton" style={{ height:13, width:'65%', marginTop:2 }} />
        <div style={{ display:'flex', gap:4, marginTop:4 }}>
          <div className="skeleton" style={{ height:18, width:52, borderRadius:999 }} />
          <div className="skeleton" style={{ height:18, width:44, borderRadius:999 }} />
          <div className="skeleton" style={{ height:18, width:60, borderRadius:999 }} />
        </div>
      </div>
    </div>
  );
}
