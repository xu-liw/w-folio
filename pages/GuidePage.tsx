import React, { useMemo, useState, useEffect } from 'react';
import { GuideEntry } from '../types';

export type GuideFilter = 'all' | 'dining' | 'travel' | 'story';

interface GuidePageProps {
  entries: GuideEntry[];
  getAssetUrl: (url: string | undefined) => string;
  getEntryPhotos: (entry: GuideEntry) => string[];
  initialFilter?: GuideFilter;
  onShareTab: (tab: string) => void;
  openEntry: (entry: GuideEntry) => void;
  footer: React.ReactNode;
}

const GUIDE_TABS: { id: GuideFilter; label: string }[] = [
  { id: 'all', label: 'all' },
  { id: 'dining', label: 'food' },
  { id: 'travel', label: 'places' },
  { id: 'story', label: 'journal' },
];

const getCategoryLabel = (category: GuideEntry['category']) => {
  if (category === 'dining') return 'food';
  if (category === 'travel') return 'places';
  return 'journal';
};

const getReviewSnippet = (entry: GuideEntry): string => {
  if (typeof entry.guideReview === 'string') return entry.guideReview;
  if (Array.isArray(entry.guideReview)) {
    return entry.guideReview
      .filter(b => b.type === 'text')
      .map(b => b.content)
      .join(' ');
  }
  return '';
};

const GuidePage: React.FC<GuidePageProps> = ({
  entries,
  getAssetUrl,
  getEntryPhotos,
  initialFilter = 'all',
  onShareTab,
  openEntry,
  footer,
}) => {
  const [filter, setFilter] = useState<GuideFilter>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return [...entries]
      .sort((a, b) => {
        const timeA = a.updatedAt || a.timestamp;
        const timeB = b.updatedAt || b.timestamp;
        if (timeA !== timeB) return timeB - timeA;
        return b.id - a.id;
      })
      .filter(entry => {
        if (filter !== 'all' && entry.category !== filter) return false;
        if (!query) return true;
        const haystack = [
          entry.name,
          entry.cuisine,
          entry.country,
          entry.city,
          entry.address,
          getReviewSnippet(entry),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      });
  }, [entries, filter, searchQuery]);

  return (
    <div className="min-h-full flex flex-col bg-[#f8f8f6] text-[#000053]">
      <div className="max-w-5xl w-full mx-auto px-6 md:px-10 pt-10 md:pt-14 pb-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-stone-200 pb-6">
          <h1 className="font-serif text-3xl md:text-4xl font-bold tracking-wide text-[#000053]">
            guide
          </h1>

          <div className="flex items-center gap-5 font-sans text-xs tracking-[0.14em] uppercase">
            <span className="text-stone-400">{filteredEntries.length} entries</span>
            <span className="h-3 w-px bg-stone-300" />
            <button
              type="button"
              onClick={() => onShareTab(filter === 'all' ? 'guide' : filter)}
              className="cursor-pointer pb-1 text-stone-500 hover:text-[#000053] transition-colors duration-200"
            >
              share
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-5">
          <div className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-xs tracking-[0.14em] uppercase">
            {GUIDE_TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`cursor-pointer transition-colors duration-200 ${
                  filter === tab.id
                    ? 'text-[#000053] font-semibold underline underline-offset-4'
                    : 'text-stone-400 hover:text-stone-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-52 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="search guide..."
              aria-label="Search guide"
              className="w-full bg-transparent border-b border-stone-300 focus:border-[#000053] py-1 pr-6 font-sans text-xs text-[#000053] placeholder:text-stone-400 placeholder:tracking-[0.12em] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#000053] text-xs px-1 cursor-pointer"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      <div
        key={`${filter}-${searchQuery.trim() ? 'filtered' : 'all'}`}
        className="max-w-5xl w-full mx-auto px-6 md:px-10 py-10 pb-20 flex-1 transition-opacity duration-300"
      >
        {filteredEntries.length === 0 ? (
          <div className="py-24 text-center font-sans text-xs tracking-widest uppercase text-stone-400">
            no matching entries found
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {filteredEntries.map(entry => {
              const cover = getEntryPhotos(entry)[0] || '/images/lg/coming_soon.png';
              const location = [entry.city, entry.country].filter(Boolean).join(', ');
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => openEntry(entry)}
                  className="text-left group cursor-pointer focus:outline-none"
                >
                  <div className="w-full aspect-[4/3] overflow-hidden bg-stone-100 border border-stone-200/70 mb-3">
                    <img
                      src={getAssetUrl(cover)}
                      alt={entry.name}
                      referrerPolicy="no-referrer"
                      onError={e => {
                        (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
                      }}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    />
                  </div>
                  <div className="flex items-baseline justify-between gap-2 font-sans text-[10px] uppercase tracking-[0.16em] text-stone-400 mb-1">
                    <span>{getCategoryLabel(entry.category)}</span>
                    {location && <span className="truncate">{location}</span>}
                  </div>
                  <h2 className="font-serif text-lg font-bold text-[#000053] group-hover:text-[#C5A059] transition-colors leading-snug">
                    {entry.name}
                  </h2>
                  {entry.cuisine && (
                    <p className="font-sans text-xs text-stone-500 mt-0.5 truncate">
                      {entry.cuisine}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {footer}
    </div>
  );
};

export default GuidePage;
