import React from 'react';
import { GuideEntry } from '../types';
import {
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GlobeIcon,
  BegoniaIcon,
} from '../components/Icons';
import PlaceCard from '../components/PlaceCard';
import { TabKey } from '../components/SidebarMenu';

interface SearchSuggestion {
  entry: GuideEntry;
  matchField: string;
  matchLabel: string;
  matchValue: string;
}

interface HomePageProps {
  heroBackgroundStyle: React.CSSProperties;
  searchContainerRef: React.RefObject<HTMLDivElement | null>;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  showSuggestions: boolean;
  setShowSuggestions: (value: boolean) => void;
  isSearchFocused: boolean;
  setIsSearchFocused: (value: boolean) => void;
  searchPlaceholderWord: string;
  fadeClass: string;
  searchSuggestions: SearchSuggestion[];
  handleSelectSuggestion: (entry: GuideEntry) => void;
  highlightText: (text: string, query: string) => React.ReactNode;
  homeSearchResults: GuideEntry[];
  entryDistances: Record<number, number>;
  openEntry: (entry: GuideEntry) => void;
  diningEntries: GuideEntry[];
  travelEntries: GuideEntry[];
  storyEntries: GuideEntry[];
  diningScrollRef: React.RefObject<HTMLDivElement | null>;
  travelScrollRef: React.RefObject<HTMLDivElement | null>;
  storyScrollRef: React.RefObject<HTMLDivElement | null>;
  scrollContainer: (ref: React.RefObject<HTMLDivElement | null>, dir: 'left' | 'right') => void;
  onNavigate: (tab: TabKey) => void;
  footer: React.ReactNode;
}

const HomePage: React.FC<HomePageProps> = ({
  heroBackgroundStyle,
  searchContainerRef,
  searchQuery,
  setSearchQuery,
  showSuggestions,
  setShowSuggestions,
  isSearchFocused,
  setIsSearchFocused,
  searchPlaceholderWord,
  fadeClass,
  searchSuggestions,
  handleSelectSuggestion,
  highlightText,
  homeSearchResults,
  entryDistances,
  openEntry,
  diningEntries,
  travelEntries,
  storyEntries,
  diningScrollRef,
  travelScrollRef,
  storyScrollRef,
  scrollContainer,
  onNavigate,
  footer,
}) => {
  const categoryStyles = {
    dining: 'bg-amber-50 text-amber-700 border-amber-200',
    travel: 'bg-blue-50 text-blue-700 border-blue-200',
    story: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  const categoryLabel = {
    dining: 'guide',
    travel: 'places',
    story: 'journal',
  };

  return (
    <div key="home" className="animate-fade-in-up flex flex-col min-h-full">
      <div
        className="relative w-full h-[85vh] overflow-hidden flex flex-col justify-center"
        style={heroBackgroundStyle}
      >
        <div className="absolute inset-0 bg-[radial-gradient(transparent_0%,rgba(0,0,0,0.4)_100%)] pointer-events-none" />
        <div className="relative z-10 w-full max-w-6xl mx-auto px-6 md:px-12 flex flex-col justify-center items-start">
          <div className="mb-8">
            <h2 className="text-3xl md:text-5xl font-bold text-white font-serif mb-2 tracking-widest animate-title-reveal text-shadow-lg text-left">
              w. folio
            </h2>
          </div>

          <div ref={searchContainerRef} className="w-full max-w-sm animate-subtitle-reveal relative">
            <div className="relative">
              <input
                type="text"
                placeholder=""
                className="w-full pl-12 pr-4 py-3 rounded-full bg-white/10 backdrop-blur-md text-white placeholder-white/50 border border-white/20 focus:outline-none focus:bg-white/20 focus:border-white/40 shadow-xl transition-all font-sans"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => {
                  setIsSearchFocused(true);
                  setShowSuggestions(true);
                }}
                onBlur={() => setIsSearchFocused(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setShowSuggestions(false);
                }}
              />
              <MagnifyingGlassIcon className="w-6 h-6 text-white/70 absolute left-4 top-1/2 -translate-y-1/2" />
              {!searchQuery && !isSearchFocused && (
                <div className="absolute left-12 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none flex items-center font-sans select-none tracking-wide text-sm">
                  <span className={`inline-block transition-all duration-300 transform ${fadeClass} text-[#C5A059] font-medium`}>
                    {searchPlaceholderWord}
                  </span>
                </div>
              )}
            </div>

            {showSuggestions && searchQuery.trim() && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden z-[100] animate-fade-in-up max-h-80 overflow-y-auto">
                {searchSuggestions.length > 0 ? (
                  <div className="py-2 text-[#242424]">
                    <div className="px-4 py-2 text-[10px] text-stone-400 font-sans border-b border-stone-100 bg-stone-50 flex justify-between items-center select-none">
                      <span className="uppercase tracking-wider font-semibold">suggestions</span>
                      <span className="bg-stone-200 text-stone-600 px-1.5 py-0.5 rounded font-bold font-mono">
                        {searchSuggestions.length}
                      </span>
                    </div>
                    {searchSuggestions.map(({ entry, matchField, matchLabel, matchValue }) => (
                      <button
                        key={`${entry.id}-${matchField}`}
                        onClick={() => handleSelectSuggestion(entry)}
                        className="w-full text-left px-4 py-3 hover:bg-stone-50 border-b border-stone-100 last:border-b-0 flex flex-col transition-colors group cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="font-bold text-stone-900 group-hover:text-[#000053] transition-colors leading-snug truncate block flex-1">
                            {highlightText(entry.name, searchQuery)}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border font-sans shrink-0 ${categoryStyles[entry.category]}`}>
                            {categoryLabel[entry.category]}
                          </span>
                        </div>
                        {matchField !== 'name' && (
                          <div className="text-xs text-stone-500 font-sans mt-1.5 flex items-center gap-1.5 w-full">
                            <span className="bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-sans text-[9px] shrink-0 font-medium">
                              {matchLabel}
                            </span>
                            <span className="truncate block flex-1 text-stone-500">
                              {highlightText(matchValue, searchQuery)}
                            </span>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-stone-400 font-sans">
                    <p className="text-sm font-semibold">未找到與其相符的內容</p>
                    <p className="text-[11px] mt-1 opacity-70">請嘗試更換關鍵字搜尋</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12 space-y-16 w-full">
        {searchQuery.trim() ? (
          <section className="animate-fade-in-up">
            <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-stone-300 pb-4 mb-8 gap-2">
              <h3 className="text-2xl md:text-3xl font-bold text-[#000053] font-serif tracking-wide">
                「{searchQuery}」
              </h3>
              <div className="text-sm text-stone-500 font-sans">
                共找到 <span className="font-bold text-[#C5A059]">{homeSearchResults.length}</span> 筆相關內容
              </div>
            </div>

            {homeSearchResults.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {homeSearchResults.map((entry, idx) => (
                  <PlaceCard
                    key={entry.id}
                    entry={entry}
                    index={idx}
                    onClick={openEntry}
                    distanceKm={entryDistances[entry.id]}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-white rounded-2xl border border-stone-100 shadow-sm">
                <MagnifyingGlassIcon className="w-12 h-12 text-stone-300 mx-auto mb-4" />
                <p className="text-stone-500 font-serif text-lg">沒有與「{searchQuery}」相符的內容</p>
                <p className="text-stone-400 text-sm mt-1 font-sans">試試看其他關鍵字，例如：宜蘭、地瓜、牛排、沙威瑪。</p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="mt-6 bg-[#000053] text-white px-5 py-2.5 rounded-full text-xs font-bold font-sans hover:bg-stone-800 transition-colors active:scale-95 cursor-pointer"
                >
                  清除搜尋
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            <section className="relative group/section">
              <div className="flex items-end justify-between border-b border-stone-300 pb-4 mb-8">
                <h3 className="text-2xl md:text-3xl font-bold text-[#000053] font-serif tracking-wide">guide</h3>
                <button onClick={() => onNavigate('dining')} className="text-sm font-bold text-stone-500 hover:text-[#000053] flex items-center gap-1 transition-transform active:scale-95">
                  more <ChevronRightIcon className="w-4 h-4" />
                </button>
              </div>
              <div className="relative">
                <button onClick={() => scrollContainer(diningScrollRef, 'left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-[#000053] text-white p-2 rounded-full shadow-lg opacity-0 group-hover/section:opacity-100 transition-all hover:scale-110 active:scale-90 -ml-4">
                  <ChevronLeftIcon className="w-6 h-6" />
                </button>
                <div ref={diningScrollRef} className="flex gap-6 overflow-x-auto no-scrollbar pb-8 -mx-6 px-6 snap-x snap-mandatory scroll-smooth">
                  {diningEntries.slice(0, 5).map((entry, idx) => (
                    <div key={entry.id} className="min-w-[85vw] md:min-w-[350px] snap-center">
                      <PlaceCard entry={entry} index={idx} onClick={openEntry} />
                    </div>
                  ))}
                  {diningEntries.length === 0 && <p className="text-stone-400 italic min-w-[300px]">Coming soon.</p>}
                </div>
                <button onClick={() => scrollContainer(diningScrollRef, 'right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-[#000053] text-white p-2 rounded-full shadow-lg opacity-0 group-hover/section:opacity-100 transition-all hover:scale-110 active:scale-90 -mr-4">
                  <ChevronRightIcon className="w-6 h-6" />
                </button>
              </div>
            </section>

            <section className="relative group/section">
              <div className="flex items-end justify-between border-b border-stone-300 pb-4 mb-8">
                <h3 className="text-2xl md:text-3xl font-bold text-[#000053] font-serif tracking-wide">places</h3>
                <button onClick={() => onNavigate('travel')} className="text-sm font-bold text-stone-500 hover:text-[#000053] flex items-center gap-1 transition-transform active:scale-95">
                  more <ChevronRightIcon className="w-4 h-4" />
                </button>
              </div>
              <div className="relative">
                <button onClick={() => scrollContainer(travelScrollRef, 'left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-[#000053] text-white p-2 rounded-full shadow-lg opacity-0 group-hover/section:opacity-100 transition-all hover:scale-110 active:scale-90 -ml-4">
                  <ChevronLeftIcon className="w-6 h-6" />
                </button>
                <div ref={travelScrollRef} className="flex gap-6 overflow-x-auto no-scrollbar pb-8 -mx-6 px-6 snap-x snap-mandatory scroll-smooth">
                  {travelEntries.slice(0, 5).map((entry, idx) => (
                    <div key={entry.id} className="min-w-[85vw] md:min-w-[350px] snap-center">
                      <PlaceCard entry={entry} index={idx} onClick={openEntry} />
                    </div>
                  ))}
                  {travelEntries.length === 0 && (
                    <div className="bg-stone-100 rounded-xl p-12 text-center text-stone-400 italic min-w-full flex flex-col items-center justify-center">
                      <GlobeIcon className="w-12 h-12 mx-auto mb-4 opacity-30" />
                      <p>Places coming soon...</p>
                    </div>
                  )}
                </div>
                <button onClick={() => scrollContainer(travelScrollRef, 'right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-[#000053] text-white p-2 rounded-full shadow-lg opacity-0 group-hover/section:opacity-100 transition-all hover:scale-110 active:scale-90 -mr-4">
                  <ChevronRightIcon className="w-6 h-6" />
                </button>
              </div>
            </section>

            <section className="relative group/section">
              <div className="flex items-end justify-between border-b border-stone-300 pb-4 mb-8">
                <h3 className="text-2xl md:text-3xl font-bold text-[#000053] font-serif tracking-wide">journal</h3>
                <button onClick={() => onNavigate('story')} className="text-sm font-bold text-stone-500 hover:text-[#000053] flex items-center gap-1 transition-transform active:scale-95">
                  more <ChevronRightIcon className="w-4 h-4" />
                </button>
              </div>
              <div className="relative">
                <button onClick={() => scrollContainer(storyScrollRef, 'left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-[#000053] text-white p-2 rounded-full shadow-lg opacity-0 group-hover/section:opacity-100 transition-all hover:scale-110 active:scale-90 -ml-4">
                  <ChevronLeftIcon className="w-6 h-6" />
                </button>
                <div ref={storyScrollRef} className="flex gap-6 overflow-x-auto no-scrollbar pb-8 -mx-6 px-6 snap-x snap-mandatory scroll-smooth">
                  {storyEntries.slice(0, 5).map((entry, idx) => (
                    <div key={entry.id} className="min-w-[85vw] md:min-w-[350px] snap-center">
                      <PlaceCard entry={entry} index={idx} onClick={openEntry} />
                    </div>
                  ))}
                  {storyEntries.length === 0 && (
                    <div className="bg-stone-100 rounded-xl p-12 text-center text-stone-400 italic min-w-full flex flex-col items-center justify-center">
                      <BegoniaIcon className="w-12 h-12 mx-auto mb-4 opacity-30" />
                      <p>Journal coming soon...</p>
                    </div>
                  )}
                </div>
                <button onClick={() => scrollContainer(storyScrollRef, 'right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-[#000053] text-white p-2 rounded-full shadow-lg opacity-0 group-hover/section:opacity-100 transition-all hover:scale-110 active:scale-90 -mr-4">
                  <ChevronRightIcon className="w-6 h-6" />
                </button>
              </div>
            </section>
          </>
        )}
      </div>
      {footer}
    </div>
  );
};

export default HomePage;
