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
  const [copied, setCopied] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!viewingEntry) {
      setVisible(false);
      return;
    }
    setActiveIndex(0);
    setLightboxOpen(false);
    setCopied(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => {
      setVisible(true);
      scrollRef.current?.scrollTo({ top: 0 });
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          handleClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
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

    pushIfValid(viewingEntry.coverImage || viewingEntry.cover || viewingEntry.image);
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
  const mapUrl = viewingEntry.mapUrl || viewingEntry.googleMapsUrl || viewingEntry.mapsUrl || '';
  const date = viewingEntry.date || viewingEntry.visitedDate || '';
  const review = viewingEntry.review || viewingEntry.description || viewingEntry.summary || '';
  const blocks = viewingEntry.contentBlocks || viewingEntry.content;

  const metaParts = [category, country, city, date].filter(Boolean);

  const modalNode = (
    <div
      className={`fixed inset-0 z-[90] flex flex-col bg-[#f8f8f6] transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="sticky top-0 z-20 bg-[#f8f8f6]/95 backdrop-blur-md border-b border-stone-200/70">
          <div className="max-w-3xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
            <button
              type="button"
              onClick={handleClose}
              className="text-xs tracking-[0.14em] uppercase text-[#000053] hover:opacity-65 transition-opacity focus:outline-none"
            >
              ← back
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="text-xs tracking-[0.14em] uppercase text-[#000053] hover:opacity-65 transition-opacity focus:outline-none"
            >
              {copied ? 'copied' : 'share'}
            </button>
          </div>
        </div>

        <article
          className={`max-w-3xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-16 transition-transform duration-300 ${
            visible ? 'translate-y-0' : 'translate-y-3'
          }`}
        >
          {metaParts.length > 0 && (
            <p className="text-[11px] tracking-[0.16em] uppercase text-stone-400 mb-3">
              {metaParts.join(' · ')}
            </p>
          )}

          <h2 className="font-serif text-3xl sm:text-4xl leading-tight text-[#000053] mb-3 break-words">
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
                className="relative w-full aspect-[4/3] bg-stone-200/60 overflow-hidden cursor-zoom-in select-none"
                onClick={() => setLightboxOpen(true)}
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
                    className="text-xs tracking-[0.14em] uppercase text-[#000053] hover:opacity-65 transition-opacity px-1 py-1"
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
                        className={`w-10 h-8 overflow-hidden shrink-0 border transition-all ${
                          idx === activeIndex
                            ? 'border-[#000053] opacity-100'
                            : 'border-transparent opacity-45 hover:opacity-80'
                        }`}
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
                    className="text-xs tracking-[0.14em] uppercase text-[#000053] hover:opacity-65 transition-opacity px-1 py-1"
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
            <div className="border-y border-stone-200 py-4 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {address && (
                <p className="text-sm text-stone-600 leading-relaxed break-words">
                  {address}
                </p>
              )}
              {mapUrl && (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs tracking-[0.14em] uppercase text-[#000053] border-b border-[#000053]/40 hover:border-[#000053] pb-0.5 self-start sm:self-center shrink-0 transition-colors"
                >
                  maps ↗
                </a>
              )}
            </div>
          )}

          {Array.isArray(blocks) && blocks.length > 0 && renderContentBlocks ? (
            <div className="space-y-4 text-[15px] leading-[1.9] text-stone-700 font-serif">
              {renderContentBlocks(blocks)}
            </div>
          ) : review ? (
            <p className="text-[15px] leading-[1.9] text-stone-700 font-serif whitespace-pre-line">
              {review}
            </p>
          ) : (
            <p className="text-sm text-stone-400 tracking-[0.06em]">
              暫無文字紀錄
            </p>
          )}

          <footer className="mt-16 pt-6 border-t border-stone-200/70 text-center">
            <p className="text-[11px] tracking-[0.08em] text-stone-400">
              © 2026 w. folio. All Rights Reserved.
            </p>
          </footer>
        </article>
      </div>

      {lightboxOpen && currentImage && (
        <div
          className="fixed inset-0 z-[110] bg-black/92 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxOpen(false);
            }}
            className="fixed top-5 right-5 z-[112] text-xs tracking-[0.16em] uppercase text-white/85 hover:text-white px-3 py-2"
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
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-[112] text-white/80 hover:text-white text-2xl px-3 py-4"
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
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-[112] text-white/80 hover:text-white text-2xl px-3 py-4"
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
            className="max-w-full max-h-[88dvh] object-contain select-none"
          />

          {hasMultiple && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 text-[11px] tracking-[0.18em] text-white/75">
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
