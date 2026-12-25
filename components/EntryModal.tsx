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
  const carouselRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxVisible, setLightboxVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);

  const pointerStartX = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const lightboxTouchStartX = useRef<number | null>(null);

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

    pushIfValid(
      viewingEntry.coverImage ||
        viewingEntry.photoUrl ||
        viewingEntry.cover ||
        viewingEntry.image
    );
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

  const hasMultiple = gallery.length > 1;

  useEffect(() => {
    if (!viewingEntry) {
      setVisible(false);
      return;
    }
    setActiveIndex(0);
    setDragOffset(0);
    setIsDragging(false);
    setLightboxOpen(false);
    setLightboxVisible(false);
    setCopied(false);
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
      } else if (hasMultiple && e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
      } else if (hasMultiple && e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % gallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewingEntry, lightboxOpen, hasMultiple, gallery.length]);

  if (!viewingEntry) return null;

  const openLightbox = () => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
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
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
    }
  };

  const currentImage = gallery[activeIndex] || gallery[0] || '';

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % gallery.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    pointerStartX.current = e.clientX;
    pointerIdRef.current = e.pointerId;
    didDragRef.current = false;
    setIsDragging(true);
    setDragOffset(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerStartX.current === null || e.pointerId !== pointerIdRef.current) {
      return;
    }
    const delta = e.clientX - pointerStartX.current;
    if (Math.abs(delta) > 6) {
      didDragRef.current = true;
    }

    let adjusted = delta;
    if ((activeIndex === 0 && delta > 0) || (activeIndex === gallery.length - 1 && delta < 0)) {
      adjusted = delta * 0.3;
    }
    setDragOffset(adjusted);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || e.pointerId !== pointerIdRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const width = carouselRef.current?.clientWidth || 300;
    const threshold = Math.min(80, width * 0.18);

    if (dragOffset < -threshold && activeIndex < gallery.length - 1) {
      setActiveIndex((prev) => prev + 1);
    } else if (dragOffset > threshold && activeIndex > 0) {
      setActiveIndex((prev) => prev - 1);
    }

    setIsDragging(false);
    setDragOffset(0);
    pointerStartX.current = null;
    pointerIdRef.current = null;
  };

  const handleLightboxTouchStart = (e: React.TouchEvent) => {
    lightboxTouchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleLightboxTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || lightboxTouchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? lightboxTouchStartX.current;
    const delta = endX - lightboxTouchStartX.current;
    if (delta > 48) goPrev();
    if (delta < -48) goNext();
    lightboxTouchStartX.current = null;
  };

  const title = viewingEntry.name || viewingEntry.title || '';
  const rating = Number(viewingEntry.guideRating || viewingEntry.rating || 0);
  const country = viewingEntry.country || '';
  const city = viewingEntry.city || '';
  const category = viewingEntry.category || viewingEntry.type || '';
  const address = viewingEntry.address || '';
  const mapUrl =
    viewingEntry.mapUrl ||
    viewingEntry.mapLink ||
    viewingEntry.googleMapsUrl ||
    viewingEntry.mapsUrl ||
    '';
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
              aria-label="Share"
              className="p-1.5 -mr-1.5 hover:opacity-65 transition-opacity focus:outline-none flex items-center justify-center"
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
                ref={carouselRef}
                className={`relative w-full aspect-[4/3] overflow-hidden select-none touch-pan-y ${
                  hasMultiple
                    ? isDragging
                      ? 'cursor-grabbing'
                      : 'cursor-grab'
                    : 'cursor-zoom-in'
                }`}
                style={{ backgroundColor: 'var(--wf-surface)' }}
                onClick={openLightbox}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
              >
                <div
                  className={`flex h-full ${
                    isDragging ? '' : 'transition-transform duration-300 ease-out'
                  }`}
                  style={{
                    transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffset}px), 0, 0)`,
                  }}
                >
                  {gallery.map((imgSrc, idx) => (
                    <img
                      key={`${imgSrc}-${idx}`}
                      src={imgSrc}
                      alt={`${title} ${idx + 1}`}
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      onDragStart={(e) => e.preventDefault()}
                      className="w-full h-full object-cover shrink-0 select-none pointer-events-none"
                    />
                  ))}
                </div>

                {hasMultiple && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        goPrev();
                      }}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 p-0 m-0 border-0 rounded-full bg-black/45 backdrop-blur-sm text-white hover:bg-black/65 transition-colors focus:outline-none"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="absolute inset-0 m-auto w-4 h-4 block pointer-events-none"
                      >
                        <path d="M14.5 18L8.5 12L14.5 6" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        goNext();
                      }}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 p-0 m-0 border-0 rounded-full bg-black/45 backdrop-blur-sm text-white hover:bg-black/65 transition-colors focus:outline-none"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="absolute inset-0 m-auto w-4 h-4 block pointer-events-none"
                      >
                        <path d="M9.5 18L15.5 12L9.5 6" />
                      </svg>
                    </button>
                  </>
                )}
              </div>

              {hasMultiple && (
                <div
                  className="mt-3 flex items-center justify-center gap-1.5"
                  role="tablist"
                  aria-label="Photo slides"
                >
                  {gallery.map((_, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Photo ${idx + 1} of ${gallery.length}`}
                        onClick={() => setActiveIndex(idx)}
                        className="h-1.5 p-0 m-0 border-0 rounded-full transition-all duration-300 focus:outline-none"
                        style={{
                          width: isActive ? '16px' : '6px',
                          backgroundColor: isActive
                            ? 'var(--wf-text)'
                            : 'var(--wf-text-subtle)',
                          opacity: isActive ? 0.9 : 0.35,
                        }}
                      />
                    );
                  })}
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
          onTouchStart={handleLightboxTouchStart}
          onTouchEnd={handleLightboxTouchEnd}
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
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-[112] w-10 h-10 p-0 m-0 border-0 rounded-full text-white/85 hover:text-white"
                aria-label="Previous image"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="absolute inset-0 m-auto w-6 h-6 block pointer-events-none"
                >
                  <path d="M14.5 18L8.5 12L14.5 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-[112] w-10 h-10 p-0 m-0 border-0 rounded-full text-white/85 hover:text-white"
                aria-label="Next image"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="absolute inset-0 m-auto w-6 h-6 block pointer-events-none"
                >
                  <path d="M9.5 18L15.5 12L9.5 6" />
                </svg>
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
