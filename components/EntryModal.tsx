import React, { useEffect, useState } from 'react';
import { GuideEntry, ContentBlock } from '../types';
import {
  BegoniaIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
} from './Icons';

interface EntryModalProps {
  viewingEntry: GuideEntry | null;
  isClosingEntry: boolean;
  closeEntry: () => void;
  handleShareEntry: (entry: GuideEntry) => void;
  entryPhotos: string[];
  activePhotoIndex: number;
  setActivePhotoIndex: React.Dispatch<React.SetStateAction<number>>;
  handlePrevPhoto: (e: React.MouseEvent) => void;
  handleNextPhoto: (e: React.MouseEvent) => void;
  lightboxOpen: boolean;
  setLightboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  lightboxPhotoIndex: number;
  setLightboxPhotoIndex: React.Dispatch<React.SetStateAction<number>>;
  handlePrevLightboxPhoto: (e: React.MouseEvent) => void;
  handleNextLightboxPhoto: (e: React.MouseEvent) => void;
  getAssetUrl: (url: string | undefined) => string;
  renderContentBlocks: (review: string | ContentBlock[]) => React.ReactNode;
}

const EntryModal: React.FC<EntryModalProps> = ({
  viewingEntry,
  isClosingEntry,
  closeEntry,
  handleShareEntry,
  entryPhotos,
  activePhotoIndex,
  setActivePhotoIndex,
  handlePrevPhoto,
  handleNextPhoto,
  lightboxOpen,
  setLightboxOpen,
  lightboxPhotoIndex,
  setLightboxPhotoIndex,
  handlePrevLightboxPhoto,
  handleNextLightboxPhoto,
  getAssetUrl,
  renderContentBlocks,
}) => {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!viewingEntry) return;
    setEntered(false);
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [viewingEntry]);

  if (!viewingEntry) return null;

  const isVisible = entered && !isClosingEntry;
  const metaParts = [
    viewingEntry.category === 'dining'
      ? 'food'
      : viewingEntry.category === 'travel'
      ? 'places'
      : 'journal',
    viewingEntry.country,
    viewingEntry.city,
  ].filter(Boolean);

  const locationText =
    viewingEntry.address ||
    [viewingEntry.city, viewingEntry.country].filter(Boolean).join(' ');

  return (
    <>
      <div
        className={`fixed inset-0 z-[90] bg-[#f8f8f6] overflow-y-auto transition-opacity duration-300 ease-out ${
          isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 bg-[#f8f8f6]/92 backdrop-blur-md border-b border-stone-200 px-6 md:px-10 py-4 flex items-center justify-between">
          <button
            type="button"
            onClick={closeEntry}
            className="font-sans text-xs uppercase tracking-[0.18em] text-stone-600 hover:text-[#000053] cursor-pointer transition-colors focus:outline-none"
          >
            ← back
          </button>
          <button
            type="button"
            onClick={() => handleShareEntry(viewingEntry)}
            className="font-sans text-xs uppercase tracking-[0.18em] text-stone-600 hover:text-[#000053] cursor-pointer transition-colors focus:outline-none"
          >
            share
          </button>
        </div>

        <article
          className={`max-w-3xl mx-auto px-6 md:px-10 pt-10 md:pt-14 pb-16 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isVisible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
          }`}
        >
          <header className="mb-8">
            <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-stone-400 mb-3">
              {metaParts.join(' · ')}
            </p>
            <h1 className="font-serif text-3xl md:text-5xl font-bold text-[#000053] leading-tight">
              {viewingEntry.name}
            </h1>
            {viewingEntry.guideRating > 0 && (
              <div className="flex items-center gap-1.5 text-[#000053] mt-4">
                {Array.from({ length: viewingEntry.guideRating }).map((_, i) => (
                  <BegoniaIcon key={i} className="w-4 h-4 md:w-5 md:h-5" />
                ))}
              </div>
            )}
          </header>

          <div className="relative w-full mb-8 bg-stone-100 border border-stone-200/70 overflow-hidden group/modalcover select-none">
            <button
              type="button"
              onClick={() => {
                setLightboxPhotoIndex(activePhotoIndex);
                setLightboxOpen(true);
              }}
              aria-label="Open full image"
              className="block w-full cursor-zoom-in focus:outline-none"
            >
              <img
                src={getAssetUrl(entryPhotos[activePhotoIndex] || '/images/lg/coming_soon.png')}
                referrerPolicy="no-referrer"
                onError={e => {
                  (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
                }}
                alt={`${viewingEntry.name} - ${activePhotoIndex + 1}`}
                className="w-full h-auto max-h-[68vh] object-contain mx-auto transition-transform duration-300"
              />
            </button>

            {entryPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevPhoto}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-[#f8f8f6]/85 hover:bg-[#f8f8f6] text-[#000053] p-2 border border-stone-200/80 transition-opacity duration-200 cursor-pointer"
                >
                  <ChevronLeftIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextPhoto}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-[#f8f8f6]/85 hover:bg-[#f8f8f6] text-[#000053] p-2 border border-stone-200/80 transition-opacity duration-200 cursor-pointer"
                >
                  <ChevronRightIcon className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-between px-3 py-2 border-t border-stone-200/70 bg-[#f8f8f6]/90">
                  <div className="flex gap-1.5">
                    {entryPhotos.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setActivePhotoIndex(idx);
                        }}
                        aria-label={`Photo ${idx + 1}`}
                        className={`h-1.5 transition-all duration-200 cursor-pointer ${
                          idx === activePhotoIndex
                            ? 'w-5 bg-[#000053]'
                            : 'w-1.5 bg-stone-300 hover:bg-stone-500'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-sans text-[10px] tracking-[0.16em] text-stone-400">
                    {activePhotoIndex + 1} / {entryPhotos.length}
                  </span>
                </div>
              </>
            )}
          </div>

          {(locationText || viewingEntry.mapLink || viewingEntry.cuisine) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-y border-stone-200 py-5 mb-10 font-sans text-xs">
              <div className="space-y-1 min-w-0">
                <p className="uppercase tracking-[0.18em] text-stone-400">
                  {viewingEntry.category === 'dining' ? 'location' : 'info'}
                </p>
                {viewingEntry.cuisine && (
                  <p className="text-[#000053] font-medium">{viewingEntry.cuisine}</p>
                )}
                {locationText && (
                  <p className="text-stone-600 leading-relaxed break-words">{locationText}</p>
                )}
              </div>

              {viewingEntry.mapLink && (
                <a
                  href={viewingEntry.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center shrink-0 px-4 py-2 border border-[#000053] text-[#000053] hover:bg-[#000053] hover:text-white uppercase tracking-[0.16em] transition-colors"
                >
                  maps ↗
                </a>
              )}
            </div>
          )}

          <div className="blog-content text-stone-700 leading-relaxed">
            {renderContentBlocks(viewingEntry.guideReview)}
          </div>

          <div className="pt-14 pb-[calc(1rem+env(safe-area-inset-bottom))] text-center">
            <p className="text-[11px] text-stone-400 font-sans tracking-wide">
              © 2026 w. folio. All Rights Reserved.
            </p>
          </div>
        </article>
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/92 backdrop-blur-sm flex flex-col justify-between items-center select-none"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="w-full p-5 flex justify-between items-center text-white/90">
            <div className="font-sans text-xs tracking-wide truncate pr-4">
              {viewingEntry.name}
              {entryPhotos.length > 1 && (
                <span className="ml-2 text-white/50">
                  {lightboxPhotoIndex + 1} / {entryPhotos.length}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setLightboxOpen(false);
              }}
              aria-label="Close lightbox"
              className="p-2 text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 w-full flex items-center justify-center relative px-4 md:px-14 pb-8">
            {entryPhotos.length > 1 && (
              <button
                type="button"
                onClick={handlePrevLightboxPhoto}
                aria-label="Previous photo"
                className="absolute left-3 md:left-6 z-10 p-2.5 bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <ChevronLeftIcon className="w-5 h-5" />
              </button>
            )}

            <img
              src={getAssetUrl(entryPhotos[lightboxPhotoIndex] || '/images/lg/coming_soon.png')}
              referrerPolicy="no-referrer"
              onError={e => {
                (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
              }}
              onClick={e => e.stopPropagation()}
              alt={`${viewingEntry.name} - ${lightboxPhotoIndex + 1}`}
              className="max-w-full max-h-[78vh] object-contain"
            />

            {entryPhotos.length > 1 && (
              <button
                type="button"
                onClick={handleNextLightboxPhoto}
                aria-label="Next photo"
                className="absolute right-3 md:right-6 z-10 p-2.5 bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <ChevronRightIcon className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default EntryModal;
