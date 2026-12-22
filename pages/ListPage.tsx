import React from 'react';
import { GuideEntry } from '../types';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  NavigateIcon,
  SortIcon,
} from '../components/Icons';
import PlaceCard from '../components/PlaceCard';

interface SlideItem {
  image: string;
  entryId: number;
  subtitle: string;
  title: string;
}

interface ListPageProps {
  activeTab: 'dining' | 'travel' | 'story';
  currentSlides: SlideItem[];
  carouselIndex: number;
  handleTouchStart: (e: React.TouchEvent) => void;
  handleTouchMove: (e: React.TouchEvent) => void;
  handleTouchEnd: () => void;
  handleCarouselClick: () => void;
  getSlideImage: (slide: SlideItem) => string;
  getAssetUrl: (url?: string) => string;
  prevSlide: (e: React.MouseEvent) => void;
  nextSlide: (e: React.MouseEvent) => void;
  goToSlide: (e: React.MouseEvent, idx: number) => void;
  filterCountry: string;
  setFilterCountry: (v: string) => void;
  uniqueCountries: string[];
  filterCity: string;
  setFilterCity: (v: string) => void;
  uniqueCities: string[];
  filterCuisine: string;
  setFilterCuisine: (v: string) => void;
  uniqueCuisines: string[];
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  handleSortByDistance: () => void;
  isLocating: boolean;
  sortByDistance: boolean;
  setSortByDistance: (v: boolean) => void;
  toggleSort: () => void;
  sortOrder: 'desc' | 'asc';
  userCoords: { lat: number; lng: number } | null;
  processedEntries: GuideEntry[];
  entryDistances: Record<number, number>;
  openEntry: (entry: GuideEntry) => void;
  footer: React.ReactNode;
}

const ListPage: React.FC<ListPageProps> = ({
  activeTab,
  currentSlides,
  carouselIndex,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  handleCarouselClick,
  getSlideImage,
  getAssetUrl,
  prevSlide,
  nextSlide,
  goToSlide,
  filterCountry,
  setFilterCountry,
  uniqueCountries,
  filterCity,
  setFilterCity,
  uniqueCities,
  filterCuisine,
  setFilterCuisine,
  uniqueCuisines,
  searchQuery,
  setSearchQuery,
  handleSortByDistance,
  isLocating,
  sortByDistance,
  setSortByDistance,
  toggleSort,
  sortOrder,
  userCoords,
  processedEntries,
  entryDistances,
  openEntry,
  footer,
}) => {
  const placeholderText =
    activeTab === 'dining' ? 'guide...' : activeTab === 'travel' ? 'places...' : 'journal...';

  return (
    <div key={activeTab} className="animate-fade-in-up flex flex-col min-h-full">
      <div
        className="relative w-full h-[50vh] bg-black group overflow-hidden touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {currentSlides.map((slide, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out cursor-pointer overflow-hidden ${
              index === carouselIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
            onClick={handleCarouselClick}
          >
            <img
              src={getSlideImage(slide)}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
              }}
              alt={slide.title || 'Banner'}
              className={`w-full h-full object-cover opacity-80 ${
                index === carouselIndex ? 'animate-ken-burns' : ''
              }`}
            />
            {slide.title && slide.title.trim() !== '' && (
              <div className="absolute bottom-0 left-0 w-full p-8 bg-gradient-to-t from-black/80 to-transparent text-white">
                {slide.subtitle && (
                  <p className="text-sm md:text-base uppercase tracking-[0.3em] font-medium text-white/90 mb-1">
                    {slide.subtitle}
                  </p>
                )}
                <h2 className="text-3xl md:text-4xl font-bold font-serif mb-2 tracking-wide text-shadow">
                  {slide.title}
                </h2>
                <p className="text-[10px] uppercase tracking-[0.2em] opacity-60 mt-4 text-[#C5A059]">
                  more...
                </p>
              </div>
            )}
          </div>
        ))}

        {currentSlides.length > 1 && (
          <>
            <button
              onClick={prevSlide}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2 bg-black/30 hover:bg-black/60 rounded-full text-white backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 hover:scale-110 active:scale-90"
            >
              <ChevronLeftIcon className="w-8 h-8" />
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2 bg-black/30 hover:bg-black/60 rounded-full text-white backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 hover:scale-110 active:scale-90"
            >
              <ChevronRightIcon className="w-8 h-8" />
            </button>

            <div className="absolute bottom-4 right-4 z-20 flex gap-2">
              {currentSlides.map((_, idx) => (
                <div
                  key={idx}
                  onClick={(e) => goToSlide(e, idx)}
                  className={`w-2 h-2 rounded-full transition-all cursor-pointer hover:scale-125 ${
                    idx === carouselIndex ? 'bg-[#C5A059] w-6' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="bg-white border-b border-stone-200 sticky top-0 z-20 shadow-sm py-3 px-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-1 md:flex-none">
            <select
              value={filterCountry}
              onChange={(e) => setFilterCountry(e.target.value)}
              className="bg-stone-100 text-stone-700 text-sm border border-stone-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#000053] hover:bg-stone-200 cursor-pointer transition-colors font-sans"
            >
              <option value="all">所有國家</option>
              {uniqueCountries.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
              className="bg-stone-100 text-stone-700 text-sm border border-stone-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#000053] hover:bg-stone-200 cursor-pointer transition-colors font-sans"
            >
              <option value="all">所有縣市</option>
              {uniqueCities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {activeTab === 'dining' && (
              <select
                value={filterCuisine}
                onChange={(e) => setFilterCuisine(e.target.value)}
                className="bg-stone-100 text-stone-700 text-sm border border-stone-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#000053] hover:bg-stone-200 cursor-pointer transition-colors font-sans"
              >
                <option value="all">所有料理</option>
                {uniqueCuisines.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto mt-2 md:mt-0">
            <div className="relative flex-1 md:flex-none">
              <input
                type="text"
                placeholder={placeholderText}
                className="pl-4 pr-10 py-1.5 rounded-lg border border-stone-200 text-sm w-full md:w-64 focus:border-[#000053] outline-none bg-stone-50 font-sans"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute right-2 top-1/2 -translate-y-1/2" />
            </div>

            <button
              onClick={handleSortByDistance}
              disabled={isLocating}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all border shrink-0 active:scale-95 cursor-pointer text-xs font-medium font-sans ${
                sortByDistance
                  ? 'bg-[#000053] text-white border-[#000053] shadow-xs font-bold'
                  : 'text-[#000053] bg-stone-50 hover:bg-stone-100 border-stone-200'
              }`}
              title={sortByDistance ? '已開啟距離排序，點擊切換回預設時間排序' : '定位我的位置並依距離由近到遠排序'}
            >
              <NavigateIcon
                className={`w-3.5 h-3.5 ${sortByDistance ? 'text-[#C5A059]' : 'text-[#000053]'} ${
                  isLocating ? 'animate-spin' : ''
                }`}
              />
              <span>{isLocating ? '定位中...' : sortByDistance ? '距離近→遠' : '距離排序'}</span>
            </button>

            <button
              onClick={() => {
                if (sortByDistance) setSortByDistance(false);
                toggleSort();
              }}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors border shrink-0 active:scale-95 text-xs font-sans ${
                !sortByDistance
                  ? 'text-[#000053] hover:bg-[#000053] hover:text-white border-[#000053]/20'
                  : 'text-stone-400 border-stone-200 hover:text-[#000053]'
              }`}
              title={`時間排序：${sortOrder === 'desc' ? '最新' : '最舊'}`}
            >
              <SortIcon className={`w-3.5 h-3.5 transition-transform ${sortOrder === 'asc' ? 'rotate-180' : ''}`} />
              <span className="hidden sm:inline">{sortOrder === 'desc' ? '最新' : '最舊'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full pb-12 min-h-[50vh]">
        {sortByDistance && userCoords && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-[#000053]/5 border border-[#000053]/15 rounded-xl px-4 py-3 text-sm text-[#000053]">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#C5A059] animate-pulse shrink-0" />
              <span className="font-medium font-sans">
                已定位目前位置，依<strong>距離由近到遠</strong>排序
              </span>
            </div>
            <button
              onClick={() => setSortByDistance(false)}
              className="text-xs text-[#000053]/80 hover:text-[#000053] font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
            >
              恢復時間排序
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {processedEntries.map((entry, idx) => (
            <PlaceCard
              key={entry.id}
              entry={entry}
              index={idx}
              onClick={openEntry}
              distanceKm={entryDistances[entry.id]}
            />
          ))}
        </div>
        {processedEntries.length === 0 && (
          <div className="text-center py-20 text-stone-500 col-span-full">沒有符合條件的項目</div>
        )}
      </div>
      {footer}
    </div>
  );
};

export default ListPage;
