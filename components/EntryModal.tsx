import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BegoniaIcon } from './Icons';

interface EntryModalProps {
  viewingEntry: any | null;
  onClose: () => void;
  getAssetUrl: (path: string) => string;
  renderContentBlocks?: (blocks: any[]) => React.ReactNode;
}

const isPlaceholderImage = (src?: string): boolean => {
  if (!src) return true;
  const lower = src.toLowerCase();
  return (
    lower.includes('coming-soon') ||
    lower.includes('coming_soon') ||
    lower.includes('comingsoon') ||
    lower.includes('placeholder')
  );
};

export const EntryModal: React.FC<EntryModalProps> = ({
  viewingEntry,
  onClose,
  getAssetUrl,
  renderContentBlocks,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxVisible, setLightboxVisible] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!viewingEntry) {
      setVisible(false);
      return;
    }
    setActiveIndex(0);
    setLightboxOpen(false);
    setLightboxVisible(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => {
      setVisible(true);
      scrollRef.current?.scrollTo({ top: 0 });
    });

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
    };
  }, [viewingEntry]);

  useEffect(() => {
    if (!viewingEntry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          closeLightbox();
        } else {
          handleClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewingEntry, lightboxOpen]);

  const gallery = useMemo(() => {
    if (!viewingEntry) return [] as string[];
    const candidates: string[] = [];
    const pushIfValid = (val: unknown) => {
      if (typeof val === 'string' && val.trim()) {
        const resolved = getAssetUrl(val.trim());
        if (!candidates.includes(resolved)) {
          candidates.push(resolved);
        }
      } else if (val && typeof val === 'object') {
        const obj = val as Record<string, unknown>;
        const nested = obj.src || obj.url || obj.image;
        if (typeof nested === 'string' && nested.trim()) {
          const resolved = getAssetUrl(nested.trim());
          if (!candidates.includes(resolved)) {
            candidates.push(resolved);
          }
        }
      }
    };

    pushIfValid(viewingEntry.coverImage || viewingEntry.photoUrl || viewingEntry.cover || viewingEntry.image);
    const list =
      viewingEntry.gallery ||
      viewingEntry.images ||
      viewingEntry.additionalImages ||
      viewingEntry.photos;
    if (Array.isArray(list)) {
      list.forEach(pushIfValid);
    }

    return candidates.filter((src) => !isPlaceholderImage(src));
  }, [viewingEntry, getAssetUrl]);

  if (!viewingEntry) return null;

  const openLightbox = () => {
    setLightboxOpen(true);
    requestAnimationFrame(() => setLightboxVisible(true));
  };

  const closeLightbox = () => {
    setLightboxVisible(false);
    setTimeout(() => setLightboxOpen(false), 220);
  };

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => {
      onClose();
    }, 200);
  };

  const handleShare = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'guide');
    if (viewingEntry.id) {
      url.searchParams.set('entry', String(viewingEntry.id));
    }
    const shareUrl = url.toString();

    if (navigator.share) {
      try {
        await navigator.share({
          title: viewingEntry.name || viewingEntry.title || 'w. folio',
          url: shareUrl,
        });
        return;
      } catch {
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
    }
  };

  const currentImage = gallery[activeIndex] || gallery[0] || '';
  const hasMultiple = gallery.length > 1;

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % gallery.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    if (delta > 48) goPrev();
    if (delta < -48) goNext();
    touchStartX.current = null;
  };

  const title = viewingEntry.name || viewingEntry.title || '';
  const rating = Number(viewingEntry.guideRating || viewingEntry.rating || 0);
  const country = viewingEntry.country || '';
  const city = viewingEntry.city || '';
  const category = viewingEntry.category || viewingEntry.type || '';
  const address = viewingEntry.address || '';
  const mapUrl = viewingEntry.mapUrl || viewingEntry.mapLink || viewingEntry.googleMapsUrl || viewingEntry.mapsUrl || '';
  const date = viewingEntry.date || viewingEntry.visitedDate || '';
  const review = viewingEntry.review || viewingEntry.description || viewingEntry.summary || '';
  const blocks = viewingEntry.contentBlocks || viewingEntry.guideReview || viewingEntry.content;

  const metaParts = [category, country, city, date].filter(Boolean);

  const modalNode = (
    <div
      className={`fixed inset-0 z-[90] flex flex-col transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ backgroundColor: 'var(--wf-bg)' }}
      role="dialog"
      aria-modal="true"
    >
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
        <div
          className="sticky top-0 z-20 backdrop-blur-md border-b"
          style={{
            backgroundColor: 'var(--wf-header-bg)',
            borderColor: 'var(--wf-border)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
          }}
        >
          <div className="max-w-3xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
            <button
              type="button"
              onClick={handleClose}
              className="text-xs tracking-[0.14em] uppercase hover:opacity-65 transition-opacity focus:outline-none"
              style={{ color: 'var(--wf-text)' }}
            >
              ← back
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share entry"
              className="inline-flex items-center hover:opacity-65 transition-opacity focus:outline-none"
              style={{ color: 'var(--wf-text)' }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.6}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z"
                />
              </svg>
            </button>
          </div>
        </div>

        <article
          className={`max-w-3xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-16 transition-transform duration-300 ${
            visible ? 'translate-y-0' : 'translate-y-3'
          }`}
        >
          {metaParts.length > 0 && (
            <p
              className="text-[11px] tracking-[0.16em] uppercase mb-3"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
              {metaParts.join(' · ')}
            </p>
          )}

          <h2
            className="font-serif text-3xl sm:text-4xl leading-tight mb-3 break-words"
            style={{ color: 'var(--wf-text)' }}
          >
            {title}
          </h2>

          {rating > 0 && (
            <div className="flex items-center gap-1.5 mb-7" aria-label={`${rating} stars`}>
              {Array.from({ length: rating }).map((_, i) => (
                <BegoniaIcon key={i} className="w-4 h-4 text-[#C5A059]" />
              ))}
            </div>
          )}

          {currentImage ? (
            <div className="mb-8">
              <div
                className="relative w-full aspect-[4/3] overflow-hidden cursor-zoom-in select-none"
                style={{ backgroundColor: 'var(--wf-surface)' }}
                onClick={openLightbox}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <img
                  src={currentImage}
                  alt={title}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.02] select-none"
                />
              </div>

              {hasMultiple && (
                <div className="mt-3 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={goPrev}
                    className="text-xs tracking-[0.14em] uppercase hover:opacity-65 transition-opacity px-1 py-1"
                    style={{ color: 'var(--wf-text)' }}
                  >
                    ← prev
                  </button>
                  <div className="flex items-center gap-2 overflow-x-auto py-1">
                    {gallery.map((imgSrc, idx) => (
                      <button
                        key={imgSrc}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`Photo ${idx + 1}`}
                        className="w-10 h-8 overflow-hidden shrink-0 border transition-all"
                        style={{
                          borderColor: idx === activeIndex ? 'var(--wf-text)' : 'transparent',
                          opacity: idx === activeIndex ? 1 : 0.45,
                        }}
                      >
                        <img
                          src={imgSrc}
                          alt=""
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          onDragStart={(e) => e.preventDefault()}
                          className="w-full h-full object-cover select-none"
                        />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={goNext}
                    className="text-xs tracking-[0.14em] uppercase hover:opacity-65 transition-opacity px-1 py-1"
                    style={{ color: 'var(--wf-text)' }}
                  >
                    next →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full aspect-[4/3] bg-gradient-to-br from-[#000053] to-[#111168] flex items-center justify-center mb-8">
              <span className="text-xs tracking-[0.26em] uppercase text-white/75">
                COMING SOON
              </span>
            </div>
          )}

          {(address || mapUrl) && (
            <div
              className="border-y py-4 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              style={{ borderColor: 'var(--wf-border)' }}
            >
              {address && (
                <p
                  className="text-sm leading-relaxed break-words"
                  style={{ color: 'var(--wf-text-muted)' }}
                >
                  {address}
                </p>
              )}
              {mapUrl && (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs tracking-[0.14em] uppercase border-b pb-0.5 self-start sm:self-center shrink-0 hover:opacity-70 transition-opacity"
                  style={{ color: 'var(--wf-text)', borderColor: 'var(--wf-border-strong)' }}
                >
                  maps ↗
                </a>
              )}
            </div>
          )}

          {Array.isArray(blocks) && blocks.length > 0 && renderContentBlocks ? (
            <div
              className="space-y-4 text-[15px] leading-[1.9] font-serif"
              style={{ color: 'var(--wf-text-body)' }}
            >
              {renderContentBlocks(blocks)}
            </div>
          ) : review ? (
            <p
              className="text-[15px] leading-[1.9] font-serif whitespace-pre-line"
              style={{ color: 'var(--wf-text-body)' }}
            >
              {review}
            </p>
          ) : (
            <p
              className="text-sm tracking-[0.06em]"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
              暫無文字紀錄
            </p>
          )}

          <footer
            className="mt-16 pt-6 border-t text-center"
            style={{ borderColor: 'var(--wf-border)' }}
          >
            <p
              className="text-[11px] tracking-[0.08em]"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
              © 2026 w. folio. All Rights Reserved.
            </p>
          </footer>
        </article>
      </div>

      {lightboxOpen && currentImage && (
        <div
          className={`fixed inset-0 z-[110] backdrop-blur-md flex items-center justify-center p-4 sm:p-8 transition-opacity duration-200 ${
            lightboxVisible ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ backgroundColor: 'rgba(0, 0, 24, 0.72)' }}
          onClick={closeLightbox}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeLightbox();
            }}
            className="fixed top-5 right-5 z-[112] text-xs tracking-[0.16em] uppercase text-white/90 hover:text-white px-3 py-2"
            style={{ top: 'calc(1rem + env(safe-area-inset-top, 0px))' }}
          >
            close ×
          </button>

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-[112] text-white/85 hover:text-white text-2xl px-3 py-4"
                aria-label="Previous image"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-[112] text-white/85 hover:text-white text-2xl px-3 py-4"
                aria-label="Next image"
              >
                ›
              </button>
            </>
          )}

          <img
            src={currentImage}
            alt={title}
            draggable={false}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            className={`max-w-full max-h-[86dvh] object-contain select-none transition-transform duration-300 ease-out ${
              lightboxVisible ? 'scale-100' : 'scale-95'
            }`}
          />

          {hasMultiple && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 text-[11px] tracking-[0.18em] text-white/80">
              {activeIndex + 1} / {gallery.length}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return createPortal(modalNode, document.body);
};

export default EntryModal;
