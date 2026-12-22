import React from 'react';
import { GuideEntry, ContentBlock } from '../types';
import {
  XMarkIcon,
  ShareIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PhotoIcon,
  BegoniaIcon,
  MapPinIcon,
  NavigateIcon,
  UtensilsIcon,
} from './Icons';

interface EntryModalProps {
  viewingEntry: GuideEntry;
  isClosingEntry: boolean;
  closeEntry: () => void;
  handleShareEntry: (entry: GuideEntry) => void;
  entryPhotos: string[];
  activePhotoIndex: number;
  setActivePhotoIndex: (idx: number) => void;
  handlePrevPhoto: (e: React.MouseEvent) => void;
  handleNextPhoto: (e: React.MouseEvent) => void;
  lightboxOpen: boolean;
  setLightboxOpen: (v: boolean) => void;
  lightboxPhotoIndex: number;
  setLightboxPhotoIndex: (idx: number) => void;
  handlePrevLightboxPhoto: (e: React.MouseEvent) => void;
  handleNextLightboxPhoto: (e: React.MouseEvent) => void;
  getAssetUrl: (url?: string) => string;
  renderContentBlocks: (blocks: ContentBlock[]) => React.ReactNode;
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
  return (
    <>
      <div
        className={`fixed inset-0 bg-white z-[80] overflow-y-auto ${
          isClosingEntry ? 'animate-modal-exit pointer-events-none' : 'animate-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-stone-100 p-4 flex justify-between items-center z-40 shadow-sm">
          <div className="flex items-center gap-2">
            <button
              onClick={closeEntry}
              className="flex items-center gap-1.5 px-3 py-1.5 text-stone-600 hover:text-[#000053] hover:bg-stone-100 transition-all active:scale-95 cursor-pointer rounded-full"
              title="關閉"
            >
              <XMarkIcon className="w-5 h-5 transition-transform" />
              <span className="font-bold text-sm">關閉</span>
            </button>
          </div>

          <button
            onClick={() => handleShareEntry(viewingEntry)}
            className="flex items-center gap-1 bg-stone-100 hover:bg-stone-200 px-3.5 py-1.5 rounded-full text-stone-600 font-bold text-sm transition-all active:scale-95"
          >
            <ShareIcon className="w-4 h-4" />
            分享
          </button>
        </div>

        <div className="w-full h-64 md:h-[450px] relative isolate overflow-hidden group/modalcover bg-stone-950 select-none z-0">
          <div className="absolute inset-0 w-full h-full">
            {entryPhotos.map((photo, index) => (
              <div
                key={index}
                className={`absolute inset-0 transition-all duration-700 ease-out transform ${
                  index === activePhotoIndex
                    ? 'opacity-100 scale-100 translate-x-0 cursor-zoom-in'
                    : 'opacity-0 scale-105 pointer-events-none'
                }`}
                onClick={() => {
                  if (index === activePhotoIndex) {
                    setLightboxPhotoIndex(activePhotoIndex);
                    setLightboxOpen(true);
                  }
                }}
              >
                <img
                  src={getAssetUrl(photo || '/images/lg/coming_soon.png')}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
                  }}
                  className="w-full h-full object-cover"
                  alt={`${viewingEntry.name} - ${index + 1}`}
                />
              </div>
            ))}
          </div>

          {entryPhotos.length > 1 && (
            <>
              <button
                onClick={handlePrevPhoto}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-25 bg-black/40 hover:bg-black/60 text-white p-2.5 rounded-full backdrop-blur-md transition-all active:scale-90 opacity-0 group-hover/modalcover:opacity-100 duration-300 shadow-lg cursor-pointer"
              >
                <ChevronLeftIcon className="w-5 h-5" />
              </button>
              <button
                onClick={handleNextPhoto}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-25 bg-black/40 hover:bg-black/60 text-white p-2.5 rounded-full backdrop-blur-md transition-all active:scale-90 opacity-0 group-hover/modalcover:opacity-100 duration-300 shadow-lg cursor-pointer"
              >
                <ChevronRightIcon className="w-5 h-5" />
              </button>

              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-25 flex gap-1.5 bg-black/20 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow-lg">
                {entryPhotos.map((_, index) => (
                  <button
                    key={index}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePhotoIndex(index);
                    }}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      index === activePhotoIndex ? 'w-4 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            </>
          )}

          <div className="absolute top-4 right-4 z-20 bg-black/50 backdrop-blur-md text-white text-[11px] font-sans px-3 py-1.5 rounded-full flex items-center gap-1.5 pointer-events-none opacity-0 group-hover/modalcover:opacity-100 transition-opacity duration-300 shadow-md">
            <PhotoIcon className="w-3.5 h-3.5" />
            <span>點擊看大圖</span>
            {entryPhotos.length > 1 && (
              <span className="opacity-60">
                ({activePhotoIndex + 1}/{entryPhotos.length})
              </span>
            )}
          </div>

          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent pointer-events-none z-10" />
          <div className="absolute bottom-0 left-0 w-full p-6 md:p-10 text-white z-20">
            <div className="max-w-4xl mx-auto">
              <div className="flex flex-wrap gap-3 mb-3">
                {viewingEntry.country && (
                  <span className="bg-[#000053] px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase">
                    {viewingEntry.country}
                  </span>
                )}
                {viewingEntry.city && (
                  <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase">
                    {viewingEntry.city}
                  </span>
                )}
              </div>
              <h1 className="text-4xl md:text-5xl font-bold font-serif mb-4 leading-tight text-shadow">
                {viewingEntry.name}
              </h1>
              <div className="flex items-center gap-4 text-sm md:text-base">
                <div className="flex items-center gap-1 text-white">
                  {Array.from({ length: viewingEntry.guideRating }).map((_, i) => (
                    <BegoniaIcon key={i} className="w-5 h-5" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-6 py-10 md:py-16">
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-6 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <MapPinIcon className="w-6 h-6 text-[#000053] mt-1 shrink-0" />
              <div>
                <h3 className="font-bold text-stone-800 mb-1">
                  {viewingEntry.category === 'dining' ? '餐廳資訊' : '位置資訊'}
                </h3>
                <p className="text-stone-600">
                  {viewingEntry.address || `${viewingEntry.city || ''} ${viewingEntry.country || ''}`}
                </p>
              </div>
            </div>
            <a
              href={viewingEntry.mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#000053] text-white px-5 py-2.5 rounded-full font-bold text-sm hover:bg-[#000053]/80 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <NavigateIcon className="w-4 h-4" />
              導航
            </a>
          </div>

          <div className="blog-content">{renderContentBlocks(viewingEntry.guideReview)}</div>

          <div className="mt-16 pt-10 border-t border-stone-200 text-center">
            <UtensilsIcon className="w-8 h-8 mx-auto text-stone-300 mb-4" />
            <p className="font-serif text-[#000053] font-bold text-lg">w. folio</p>
            <p className="text-xs text-stone-400 uppercase tracking-widest mt-1">EST. 2005</p>
            <p className="text-xs text-stone-400 mt-2 font-sans">© 2026 w. folio. All Rights Reserved.</p>
          </div>
        </div>
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 bg-black/95 backdrop-blur-md z-[100] flex flex-col justify-between items-center select-none animate-lightbox-fade"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="w-full p-4 md:p-6 flex justify-between items-center z-[110] relative text-white/90">
            <div className="font-serif text-sm opacity-75">
              {viewingEntry.name}{' '}
              {entryPhotos.length > 1 && (
                <span className="ml-2 font-sans bg-white/10 px-2.5 py-1 rounded-full text-xs font-semibold">
                  {lightboxPhotoIndex + 1} / {entryPhotos.length}
                </span>
              )}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(false);
              }}
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition-all hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center shadow-md border border-white/10 text-white"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 w-full flex items-center justify-center relative overflow-hidden px-4 md:px-16 py-8">
            {entryPhotos.length > 1 && (
              <button
                onClick={handlePrevLightboxPhoto}
                className="absolute left-4 md:left-8 z-[120] p-3 rounded-full bg-stone-900/60 hover:bg-stone-900/90 text-white border border-white/10 shadow-2xl hover:scale-105 active:scale-90 transition-all cursor-pointer flex items-center justify-center"
              >
                <ChevronLeftIcon className="w-6 h-6" />
              </button>
            )}

            <div
              className="max-w-4xl max-h-[75vh] md:max-h-[80vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={getAssetUrl(entryPhotos[lightboxPhotoIndex] || '/images/lg/coming_soon.png')}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
                }}
                className="max-w-full max-h-[75vh] md:max-h-[80vh] rounded-2xl shadow-2xl object-contain animate-lightbox-zoom"
                alt={`${viewingEntry.name} full view - ${lightboxPhotoIndex + 1}`}
              />
            </div>

            {entryPhotos.length > 1 && (
              <button
                onClick={handleNextLightboxPhoto}
                className="absolute right-4 md:right-8 z-[120] p-3 rounded-full bg-stone-900/60 hover:bg-stone-900/90 text-white border border-white/10 shadow-2xl hover:scale-105 active:scale-90 transition-all cursor-pointer flex items-center justify-center"
              >
                <ChevronRightIcon className="w-6 h-6" />
              </button>
            )}
          </div>

          {entryPhotos.length > 1 && (
            <div className="pb-6 flex gap-2 z-[110]" onClick={(e) => e.stopPropagation()}>
              {entryPhotos.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setLightboxPhotoIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === lightboxPhotoIndex ? 'w-8 bg-white' : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default EntryModal;
