import React, { useMemo, useState, useRef, useEffect } from 'react';
import { GuideEntry } from '../types';
import { WorkProject } from '../data/works';
import WorksSphere, { SphereItem } from '../components/WorksSphere';

interface HomePageProps {
  getAssetUrl: (url: string | undefined) => string;
  getEntryPhotos: (entry: GuideEntry) => string[];
  works: WorkProject[];
  entries: GuideEntry[];
  onNavigate: (tab: 'home' | 'works' | 'guide' | 'about') => void;
  onOpenProject: (projectId: string) => void;
  onOpenEntry: (entry: GuideEntry) => void;
  footer: React.ReactNode;
}

const getReviewText = (entry: GuideEntry): string => {
  if (typeof entry.guideReview === 'string') return entry.guideReview;
  if (Array.isArray(entry.guideReview)) {
    return entry.guideReview
      .filter(b => b.type === 'text')
      .map(b => b.content)
      .join(' ');
  }
  return '';
};

const shuffleItems = <T,>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const HomePage: React.FC<HomePageProps> = ({
  getAssetUrl,
  getEntryPhotos,
  works,
  entries,
  onNavigate,
  onOpenProject,
  onOpenEntry,
  footer,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const sphereItems: SphereItem[] = useMemo(() => {
    const workPool: SphereItem[] = [];
    works.forEach(w => {
      if (w.coverUrl && !w.coverUrl.includes('coming_soon')) {
        workPool.push({
          id: `home-work-${w.id}`,
          projectId: `work:${w.id}`,
          name: w.name,
          zhTitle: w.zhTitle,
          imageUrl: w.coverUrl,
        });
      }
      w.artifacts.forEach(a => {
        if (!a.category || !a.imageUrl || a.imageUrl.includes('coming_soon')) return;
        workPool.push({
          id: `home-work-${w.id}-${a.id}`,
          projectId: `work:${w.id}`,
          name: w.name,
          zhTitle: a.title,
          imageUrl: a.imageUrl,
        });
      });
    });

    const guidePool: SphereItem[] = entries
      .map(entry => {
        const photo = getEntryPhotos(entry)[0] || '';
        const subtitle = entry.category === 'dining' ? 'food' : entry.category === 'travel' ? 'places' : 'journal';
        return {
          id: `home-guide-${entry.id}`,
          projectId: `guide:${entry.id}`,
          name: entry.name,
          zhTitle: [subtitle, entry.city].filter(Boolean).join(' · '),
          imageUrl: photo,
        };
      })
      .filter(item => item.imageUrl && !item.imageUrl.includes('coming_soon'));

    const combinedPool = shuffleItems([...workPool, ...guidePool]);
    const targetCount = Math.min(10, Math.max(6, Math.ceil(combinedPool.length * 0.65)));
    return combinedPool.slice(0, targetCount);
  }, [works, entries, getEntryPhotos]);

  const searchResults = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return [];

    const matchedWorks = works
      .filter(w =>
        [
          w.name,
          w.zhTitle,
          w.summary,
          w.myRole,
          w.date,
          ...w.categories,
          ...w.artifacts.map(a => a.title),
        ]
          .join(' ')
          .toLowerCase()
          .includes(query)
      )
      .map(w => ({
        kind: 'work' as const,
        id: w.id,
        title: w.name,
        subtitle: w.zhTitle,
        tag: 'works',
      }));

    const matchedGuides = entries
      .filter(e =>
        [e.name, e.cuisine, e.country, e.city, e.address, getReviewText(e)]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(query)
      )
      .map(e => ({
        kind: 'guide' as const,
        id: e.id.toString(),
        entry: e,
        title: e.name,
        subtitle: [e.city, e.cuisine].filter(Boolean).join(' · '),
        tag: e.category === 'dining' ? 'food' : e.category === 'travel' ? 'places' : 'journal',
      }));

    return [...matchedWorks, ...matchedGuides].slice(0, 10);
  }, [searchQuery, works, entries]);

  const handleSphereSelect = (item: SphereItem) => {
    if (item.projectId.startsWith('work:')) {
      onOpenProject(item.projectId.replace('work:', ''));
      return;
    }
    if (item.projectId.startsWith('guide:')) {
      const targetId = item.projectId.replace('guide:', '');
      const found = entries.find(e => e.id.toString() === targetId);
      if (found) onOpenEntry(found);
    }
  };

  const navButtons: { key: 'home' | 'works' | 'guide' | 'about'; label: string }[] = [
    { key: 'home', label: 'home' },
    { key: 'works', label: 'works' },
    { key: 'guide', label: 'guide' },
    { key: 'about', label: 'about' },
  ];

  return (
    <div className="min-h-full flex flex-col bg-[#f8f8f6] text-[#000053]">
      <style>{`
        @keyframes wfHomeRise {
          0% {
            opacity: 0;
            transform: translate3d(0, 16px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
      `}</style>

      <div className="max-w-5xl w-full mx-auto px-6 md:px-10 flex-1 flex flex-col justify-center py-8 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-6 items-center">
          <div
            style={{ animation: 'wfHomeRise 550ms cubic-bezier(0.22, 1, 0.36, 1) both' }}
            className="md:col-span-5 flex flex-col items-start"
          >
            <h1 className="font-serif text-5xl md:text-6xl font-bold tracking-tight text-[#000053] leading-none mb-7">
              w. folio
            </h1>

            <div ref={searchBoxRef} className="relative w-full max-w-xs mb-8">
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                placeholder="search works & guide..."
                aria-label="Search site"
                className="w-full bg-transparent border-b border-stone-300 focus:border-[#000053] py-2 pr-6 font-sans text-xs md:text-sm text-[#000053] placeholder:text-stone-400 placeholder:tracking-[0.08em] focus:outline-none transition-colors"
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

              {isSearchOpen && searchQuery.trim() !== '' && (
                <div className="absolute left-0 right-0 top-full mt-2 z-40 bg-[#f8f8f6] border border-stone-200 shadow-lg max-h-72 overflow-y-auto divide-y divide-stone-200/70">
                  {searchResults.length === 0 ? (
                    <p className="px-3.5 py-3 font-sans text-xs text-stone-400">
                      no results found
                    </p>
                  ) : (
                    searchResults.map(res => (
                      <button
                        key={`${res.kind}-${res.id}`}
                        type="button"
                        onClick={() => {
                          setIsSearchOpen(false);
                          setSearchQuery('');
                          if (res.kind === 'work') {
                            onOpenProject(res.id);
                          } else {
                            onOpenEntry(res.entry);
                          }
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-stone-100 transition-colors cursor-pointer flex items-baseline justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-serif text-sm font-bold text-[#000053] truncate">
                            {res.title}
                          </p>
                          {res.subtitle && (
                            <p className="font-sans text-[11px] text-stone-500 truncate">
                              {res.subtitle}
                            </p>
                          )}
                        </div>
                        <span className="font-sans text-[10px] uppercase tracking-[0.14em] text-stone-400 shrink-0">
                          {res.tag}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <nav aria-label="Primary" className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-xs uppercase tracking-[0.16em]">
              {navButtons.map(btn => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => onNavigate(btn.key)}
                  className={`cursor-pointer pb-1 transition-colors duration-200 focus:outline-none ${
                    btn.key === 'home'
                      ? 'text-[#000053] font-semibold border-b border-[#000053]'
                      : 'text-stone-400 hover:text-[#000053]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="md:col-span-7 w-full">
            <WorksSphere
              items={sphereItems}
              getAssetUrl={getAssetUrl}
              onSelectItem={handleSphereSelect}
            />
          </div>
        </div>
      </div>

      {footer}
    </div>
  );
};

export default HomePage;
