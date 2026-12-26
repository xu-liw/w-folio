import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import WorksSphere from '../components/WorksSphere';
import GuideMap, { GuideMapItem } from '../components/GuideMap';
import { BegoniaIcon, MagnifyingGlassIcon } from '../components/Icons';

export type GuideFilterType = 'all' | 'food' | 'places' | 'journal';
type SortMode = 'default' | 'nearest' | 'rating_asc' | 'rating_desc';

interface GuidePageProps {
  entries: any[];
  getAssetUrl: (path: string) => string;
  onSelectEntry: (entry: any) => void;
  initialFilter?: GuideFilterType;
  footer?: React.ReactNode;
}

const GUIDE_TABS: Array<{ key: GuideFilterType; label: string }> = [
  { key: 'all', label: 'all' },
  { key: 'food', label: 'food' },
  { key: 'places', label: 'places' },
  { key: 'journal', label: 'journal' },
];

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

const normalizeCategory = (entry: any): GuideFilterType => {
  const raw = String(entry.category || entry.type || entry.section || '').toLowerCase();
  if (raw === 'dining' || raw === 'food') return 'food';
  if (raw === 'travel' || raw === 'place' || raw === 'temple') return 'places';
  if (raw === 'story' || raw === 'journal') return 'journal';
  return 'food';
};

const getEntryCoords = (entry: any): { lat: number; lng: number } | null => {
  if (typeof entry.lat === 'number' && typeof entry.lng === 'number') {
    return { lat: entry.lat, lng: entry.lng };
  }
  if (typeof entry.latitude === 'number' && typeof entry.longitude === 'number') {
    return { lat: entry.latitude, lng: entry.longitude };
  }
  if (entry.coords && typeof entry.coords.lat === 'number' && typeof entry.coords.lng === 'number') {
    return { lat: entry.coords.lat, lng: entry.coords.lng };
  }
  if (
    entry.coordinates &&
    typeof entry.coordinates.lat === 'number' &&
    typeof entry.coordinates.lng === 'number'
  ) {
    return { lat: entry.coordinates.lat, lng: entry.coordinates.lng };
  }
  const mapUrl = String(entry.mapUrl || entry.mapLink || entry.googleMapsUrl || entry.mapsUrl || '');
  const match = mapUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (match) {
    return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
  }
  return null;
};

const calculateDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const formatDistance = (km: number): string => {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
};

const getCountry = (entry: any): string => String(entry.country || '').trim();
const getCuisine = (entry: any): string => String(entry.cuisine || '').trim();
const getDiningType = (entry: any): string =>
  String(entry.diningType || entry.mealType || '').trim();

const getCardMeta = (entry: any): string => {
  const country = getCountry(entry);
  const cat = normalizeCategory(entry);
  const detail =
    cat === 'food'
      ? getDiningType(entry) || getCuisine(entry)
      : String(entry.city || '').trim();
  return [country, detail].filter(Boolean).join(' · ');
};

export const GuidePage: React.FC<GuidePageProps> = ({
  entries,
  getAssetUrl,
  onSelectEntry,
  initialFilter = 'all',
  footer,
}) => {
  const [viewMode, setViewMode] = useState<'space' | 'index' | 'map'>('index');
  const [activeFilter, setActiveFilter] = useState<GuideFilterType>(initialFilter);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedCuisine, setSelectedCuisine] = useState<string>('all');
  const [selectedDiningType, setSelectedDiningType] = useState<string>('all');
  const [filterOpen, setFilterOpen] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const viewGroupRef = useRef<HTMLDivElement>(null);
  const viewRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [viewIndicator, setViewIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const activeBtn = tabRefs.current[activeFilter];
      if (!activeBtn) return;
      setIndicatorStyle({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        ready: true,
      });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeFilter]);

  const tabEntries = useMemo(() => {
    if (activeFilter === 'all') return entries;
    return entries.filter((entry) => normalizeCategory(entry) === activeFilter);
  }, [entries, activeFilter]);

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    tabEntries.forEach((entry) => {
      if (activeFilter === 'food') {
        if (selectedCuisine !== 'all' && getCuisine(entry) !== selectedCuisine) return;
        if (selectedDiningType !== 'all' && getDiningType(entry) !== selectedDiningType) return;
      }
      const c = getCountry(entry);
      if (c) set.add(c);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  }, [tabEntries, activeFilter, selectedCuisine, selectedDiningType]);

  const availableCuisines = useMemo(() => {
    if (activeFilter !== 'food') return [] as string[];
    const set = new Set<string>();
    tabEntries.forEach((entry) => {
      if (selectedCountry !== 'all' && getCountry(entry) !== selectedCountry) return;
      if (selectedDiningType !== 'all' && getDiningType(entry) !== selectedDiningType) return;
      const c = getCuisine(entry);
      if (c) set.add(c);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  }, [tabEntries, activeFilter, selectedCountry, selectedDiningType]);

  const availableDiningTypes = useMemo(() => {
    if (activeFilter !== 'food') return [] as string[];
    const set = new Set<string>();
    tabEntries.forEach((entry) => {
      if (selectedCountry !== 'all' && getCountry(entry) !== selectedCountry) return;
      if (selectedCuisine !== 'all' && getCuisine(entry) !== selectedCuisine) return;
      const t = getDiningType(entry);
      if (t) set.add(t);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  }, [tabEntries, activeFilter, selectedCountry, selectedCuisine]);

  useEffect(() => {
    if (selectedCountry !== 'all' && !availableCountries.includes(selectedCountry)) {
      setSelectedCountry('all');
    }
  }, [selectedCountry, availableCountries]);

  useEffect(() => {
    if (selectedCuisine !== 'all' && !availableCuisines.includes(selectedCuisine)) {
      setSelectedCuisine('all');
    }
  }, [selectedCuisine, availableCuisines]);

  useEffect(() => {
    if (selectedDiningType !== 'all' && !availableDiningTypes.includes(selectedDiningType)) {
      setSelectedDiningType('all');
    }
  }, [selectedDiningType, availableDiningTypes]);

  const showRegionRow = availableCountries.length > 1 || selectedCountry !== 'all';
  const showCuisineRow =
    activeFilter === 'food' && (availableCuisines.length > 1 || selectedCuisine !== 'all');
  const showTypeRow =
    activeFilter === 'food' && (availableDiningTypes.length > 1 || selectedDiningType !== 'all');
  const hasAnyFilterOptions = showRegionRow || showCuisineRow || showTypeRow;

  const activeFilterCount =
    (selectedCountry !== 'all' ? 1 : 0) +
    (activeFilter === 'food' && selectedCuisine !== 'all' ? 1 : 0) +
    (activeFilter === 'food' && selectedDiningType !== 'all' ? 1 : 0);

  const handleTabChange = (nextTab: GuideFilterType) => {
    setActiveFilter(nextTab);
    if (nextTab !== 'food') {
      setSelectedCuisine('all');
      setSelectedDiningType('all');
    }
  };

  const handleClearFilters = () => {
    setSelectedCountry('all');
    setSelectedCuisine('all');
    setSelectedDiningType('all');
  };

  const handleSortChange = (nextMode: SortMode) => {
    if (nextMode !== 'nearest') {
      setSortMode(nextMode);
      return;
    }

    if (userCoords) {
      setSortMode('nearest');
      return;
    }

    if (!navigator.geolocation) {
      setSortMode('default');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setSortMode('nearest');
      },
      () => {
        setSortMode('default');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = tabEntries
      .filter((entry) => {
        if (selectedCountry !== 'all' && getCountry(entry) !== selectedCountry) {
          return false;
        }
        if (activeFilter === 'food') {
          if (selectedCuisine !== 'all' && getCuisine(entry) !== selectedCuisine) {
            return false;
          }
          if (selectedDiningType !== 'all' && getDiningType(entry) !== selectedDiningType) {
            return false;
          }
        }
        if (!q) return true;

        const reviewText = Array.isArray(entry.guideReview)
          ? entry.guideReview
              .map((b: any) =>
                typeof b === 'string'
                  ? b
                  : b?.type === 'text'
                    ? b.content || b.text || ''
                    : ''
              )
              .join(' ')
          : typeof entry.guideReview === 'string'
            ? entry.guideReview
            : '';

        const haystack = [
          entry.name,
          entry.title,
          entry.country,
          entry.city,
          entry.area,
          entry.address,
          entry.cuisine,
          entry.diningType,
          entry.mealType,
          entry.category,
          entry.type,
          entry.review,
          entry.summary,
          entry.description,
          reviewText,
          Array.isArray(entry.tags) ? entry.tags.join(' ') : '',
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return haystack.includes(q);
      })
      .map((entry, idx) => {
        const coords = getEntryCoords(entry);
        const distanceKm =
          userCoords && coords
            ? calculateDistanceKm(userCoords.lat, userCoords.lng, coords.lat, coords.lng)
            : null;
        return { entry, idx, distanceKm };
      });

    if (sortMode === 'nearest') {
      list.sort((a, b) => {
        if (a.distanceKm === null && b.distanceKm === null) return a.idx - b.idx;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    } else if (sortMode === 'rating_asc') {
      list.sort((a, b) => {
        const ra = Number(a.entry.guideRating || a.entry.rating || 0);
        const rb = Number(b.entry.guideRating || b.entry.rating || 0);
        if (ra === rb) return a.idx - b.idx;
        return ra - rb;
      });
    } else if (sortMode === 'rating_desc') {
      list.sort((a, b) => {
        const ra = Number(a.entry.guideRating || a.entry.rating || 0);
        const rb = Number(b.entry.guideRating || b.entry.rating || 0);
        if (ra === rb) return a.idx - b.idx;
        return rb - ra;
      });
    }

    return list;
  }, [
    tabEntries,
    activeFilter,
    selectedCountry,
    selectedCuisine,
    selectedDiningType,
    searchQuery,
    sortMode,
    userCoords,
  ]);

  useLayoutEffect(() => {
    const updateViewIndicator = () => {
      const container = viewGroupRef.current;
      const activeBtn = viewRefs.current[viewMode];
      if (!container || !activeBtn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      setViewIndicator({
        left: bRect.left - cRect.left,
        width: bRect.width,
        ready: true,
      });
    };

    const raf = requestAnimationFrame(updateViewIndicator);
    window.addEventListener('resize', updateViewIndicator);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateViewIndicator);
    };
  }, [viewMode, filteredEntries.length]);

  const sphereItems = useMemo(() => {
    const items: Array<{ id: string; src: string; title: string; subtitle: string; onClick: () => void }> = [];
    filteredEntries.forEach(({ entry }) => {
      const title = entry.name || entry.title || '';
      const coverRaw = entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
      const coverSrc = coverRaw ? getAssetUrl(coverRaw) : '';
      const real =
        Boolean(coverSrc) && !isPlaceholderImage(coverSrc) && !failedUrls[coverSrc];
      if (!real) return;
      items.push({
        id: String(entry.id || title),
        src: coverSrc,
        title,
        subtitle: getCardMeta(entry),
        onClick: () => onSelectEntry(entry),
      });
    });
    return items;
  }, [filteredEntries, getAssetUrl, failedUrls, onSelectEntry]);

  const mapItems = useMemo<GuideMapItem[]>(() => {
    const items: GuideMapItem[] = [];
    filteredEntries.forEach(({ entry }) => {
      const coords = getEntryCoords(entry);
      if (!coords) return;
      const title = entry.name || entry.title || '';
      const coverRaw = entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
      const coverSrc = coverRaw ? getAssetUrl(coverRaw) : '';
      const hasRealCover =
        Boolean(coverSrc) && !isPlaceholderImage(coverSrc) && !failedUrls[coverSrc];
      const cat = normalizeCategory(entry);
      items.push({
        id: String(entry.id || title),
        entry,
        title,
        meta: getCardMeta(entry),
        category: cat === 'places' || cat === 'journal' ? cat : 'food',
        rating: Number(entry.guideRating || entry.rating || 0),
        coverSrc,
        hasRealCover,
        lat: coords.lat,
        lng: coords.lng,
      });
    });
    return items;
  }, [filteredEntries, getAssetUrl, failedUrls]);

  const gridAnimationKey = `${viewMode}|${activeFilter}|${selectedCountry}|${selectedCuisine}|${selectedDiningType}|${sortMode}|${searchQuery.trim()}`;

  const markLoaded = (url: string) => {
    setLoadedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const markFailed = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const renderFilterChip = (
    label: string,
    active: boolean,
    onClick: () => void,
    key: string
  ) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      className="relative text-xs py-0.5 transition-all duration-200 hover:opacity-80 active:scale-[0.94] focus:outline-none"
      style={{
        color: active ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
      }}
    >
      <span>{label}</span>
      <span
        className="block h-px w-full origin-left transition-transform duration-300 ease-out"
        style={{
          backgroundColor: 'var(--wf-text)',
          transform: active ? 'scaleX(1)' : 'scaleX(0)',
        }}
      />
    </button>
  );

  return (
    <div
      className="min-h-[calc(100dvh-3.5rem)] flex flex-col transition-colors duration-300"
      style={{ backgroundColor: 'var(--wf-bg)' }}
    >
      <style>{`
        @keyframes wfCardIn {
          from {
            opacity: 0;
            transform: translate3d(0, 10px, 0) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        .wf-card-in {
          animation: wfCardIn 340ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .wf-guide-card {
          transition: opacity 280ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms ease;
        }
        @media (hover: hover) and (pointer: fine) {
          .wf-guide-grid:has(.wf-guide-card:hover) .wf-guide-card:not(:hover) {
            opacity: 0.62;
          }
        }
      `}</style>

      <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-10 sm:pt-14 pb-16 flex-1">
        <div className="flex items-baseline justify-between flex-nowrap gap-3 mb-5">
          <h1
            className="font-serif text-3xl sm:text-4xl shrink-0"
            style={{ color: 'var(--wf-text)' }}
          >
            guide
          </h1>
          <div className="flex items-center gap-4 shrink-0">
            <span
              className="text-[11px] tracking-[0.14em] uppercase whitespace-nowrap shrink-0 pb-1.5 transition-opacity duration-200"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
              {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
            </span>
            <div
              ref={viewGroupRef}
              className="relative flex items-center gap-3 flex-nowrap shrink-0 pb-1.5"
            >
              <button
                ref={(el) => {
                  viewRefs.current.space = el;
                }}
                type="button"
                onClick={() => setViewMode('space')}
                aria-label="Space view"
                title="space"
                className="p-0.5 flex items-center justify-center hover:opacity-70 focus:outline-none"
                style={{
                  color: viewMode === 'space' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-[18px] h-[18px]"
                >
                  <circle cx="12" cy="12" r="9" />
                  <ellipse cx="12" cy="12" rx="4.2" ry="9" />
                  <path d="M3 12h18" />
                </svg>
              </button>
              <button
                ref={(el) => {
                  viewRefs.current.index = el;
                }}
                type="button"
                onClick={() => setViewMode('index')}
                aria-label="Index view"
                title="index"
                className="p-0.5 flex items-center justify-center hover:opacity-70 focus:outline-none"
                style={{
                  color: viewMode === 'index' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-[18px] h-[18px]"
                >
                  <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
                  <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
                  <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
                  <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
                </svg>
              </button>
              <button
                ref={(el) => {
                  viewRefs.current.map = el;
                }}
                type="button"
                onClick={() => setViewMode('map')}
                aria-label="Map view"
                title="map"
                className="p-0.5 flex items-center justify-center hover:opacity-70 focus:outline-none"
                style={{
                  color: viewMode === 'map' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-[18px] h-[18px]"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                  />
                </svg>
              </button>
              {viewIndicator.ready && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 h-px transition-all duration-300 ease-out"
                  style={{
                    left: viewIndicator.left,
                    width: viewIndicator.width,
                    backgroundColor: 'var(--wf-text)',
                  }}
                />
              )}
            </div>
          </div>
        </div>

        <nav
          aria-label="Guide categories"
          className="relative flex items-center justify-between sm:justify-start sm:gap-5 mb-5"
        >
          {GUIDE_TABS.map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabRefs.current[tab.key] = el;
                }}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className="text-xs tracking-[0.12em] uppercase py-1.5 transition-all duration-200 hover:opacity-80 active:scale-[0.95] focus:outline-none"
                style={{
                  color: active ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
          {indicatorStyle.ready && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 h-px transition-all duration-300 ease-out"
              style={{
                left: indicatorStyle.left,
                width: indicatorStyle.width,
                backgroundColor: 'var(--wf-text)',
              }}
            />
          )}
        </nav>

        <div className="mb-6">
          <div
            className="flex items-center gap-4 sm:gap-6 border-b pb-1"
            style={{ borderColor: 'var(--wf-border-strong)' }}
          >
            <div className="relative flex-1 min-w-0">
              <span
                className="w-4 h-4 absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center"
                style={{ color: 'var(--wf-text-subtle)' }}
              >
                <MagnifyingGlassIcon className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="search guide..."
                className="w-full bg-transparent pl-6 pr-6 py-1.5 text-sm focus:outline-none"
                style={{ color: 'var(--wf-text)' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-0 top-1/2 -translate-y-1/2 px-1 py-1 text-sm transition-all duration-150 hover:opacity-70 active:scale-90"
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-4 sm:gap-5 shrink-0">
              {hasAnyFilterOptions && (
                <button
                  type="button"
                  onClick={() => setFilterOpen((prev) => !prev)}
                  aria-expanded={filterOpen}
                  className="inline-flex items-center gap-1 text-[11px] tracking-[0.14em] uppercase whitespace-nowrap py-1 transition-all duration-200 hover:opacity-75 active:scale-[0.95] focus:outline-none"
                  style={{
                    color:
                      filterOpen || activeFilterCount > 0
                        ? 'var(--wf-text)'
                        : 'var(--wf-text-subtle)',
                  }}
                >
                  <span>{activeFilterCount > 0 ? `filter (${activeFilterCount})` : 'filter'}</span>
                  <span
                    aria-hidden="true"
                    className={`text-[9px] inline-block transition-transform duration-300 ${
                      filterOpen ? 'rotate-180' : ''
                    }`}
                  >
                    ▾
                  </span>
                </button>
              )}

              <div className="relative">
                <select
                  value={sortMode}
                  onChange={(e) => handleSortChange(e.target.value as SortMode)}
                  aria-label="排序方式"
                  className="appearance-none rounded-none bg-transparent border-0 py-1 pl-0 pr-4 text-[11px] tracking-[0.06em] transition-opacity duration-200 hover:opacity-75 focus:outline-none cursor-pointer"
                  style={{ color: 'var(--wf-text)' }}
                >
                  <option value="default" style={{ color: '#000053' }}>
                    SORT: 預設
                  </option>
                  <option value="nearest" style={{ color: '#000053' }}>
                    離我最近
                  </option>
                  <option value="rating_desc" style={{ color: '#000053' }}>
                    星等：高至低
                  </option>
                  <option value="rating_asc" style={{ color: '#000053' }}>
                    星等：低至高
                  </option>
                </select>
                <span
                  className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-[9px]"
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  ▾
                </span>
              </div>
            </div>
          </div>

          <div
            className={`grid transition-all duration-300 ease-out ${
              filterOpen && hasAnyFilterOptions
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div
                className={`pt-4 pb-3 border-b space-y-3 transition-transform duration-300 ease-out ${
                  filterOpen && hasAnyFilterOptions ? 'translate-y-0' : '-translate-y-1.5'
                }`}
                style={{ borderColor: 'var(--wf-border)' }}
              >
                {showRegionRow && (
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                    <span
                      className="text-[10px] tracking-[0.16em] uppercase w-16 shrink-0"
                      style={{ color: 'var(--wf-text-subtle)' }}
                    >
                      region
                    </span>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 flex-1">
                      {['all', ...availableCountries].map((country) =>
                        renderFilterChip(
                          country === 'all' ? '全部' : country,
                          selectedCountry === country,
                          () => setSelectedCountry(country),
                          `country-${country}`
                        )
                      )}
                    </div>
                  </div>
                )}

                {showCuisineRow && (
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                    <span
                      className="text-[10px] tracking-[0.16em] uppercase w-16 shrink-0"
                      style={{ color: 'var(--wf-text-subtle)' }}
                    >
                      cuisine
                    </span>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 flex-1">
                      {['all', ...availableCuisines].map((cuisine) =>
                        renderFilterChip(
                          cuisine === 'all' ? '全部' : cuisine,
                          selectedCuisine === cuisine,
                          () => setSelectedCuisine(cuisine),
                          `cuisine-${cuisine}`
                        )
                      )}
                    </div>
                  </div>
                )}

                {showTypeRow && (
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                    <span
                      className="text-[10px] tracking-[0.16em] uppercase w-16 shrink-0"
                      style={{ color: 'var(--wf-text-subtle)' }}
                    >
                      type
                    </span>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 flex-1">
                      {['all', ...availableDiningTypes].map((type) =>
                        renderFilterChip(
                          type === 'all' ? '全部' : type,
                          selectedDiningType === type,
                          () => setSelectedDiningType(type),
                          `type-${type}`
                        )
                      )}
                    </div>
                  </div>
                )}

                {activeFilterCount > 0 && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="text-[10px] tracking-[0.14em] uppercase underline underline-offset-4 transition-all duration-200 hover:opacity-70 active:scale-95 focus:outline-none"
                      style={{ color: 'var(--wf-text-subtle)' }}
                    >
                      clear
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {viewMode === 'space' ? (
          sphereItems.length > 0 ? (
            <div key={gridAnimationKey} className="wf-card-in pt-2">
              <WorksSphere items={sphereItems} />
            </div>
          ) : (
            <div key={gridAnimationKey} className="py-24 text-center wf-card-in">
              <p
                className="text-xs tracking-[0.26em] uppercase"
                style={{ color: 'var(--wf-text-subtle)' }}
              >
                COMING SOON
              </p>
            </div>
          )
        ) : viewMode === 'map' ? (
          mapItems.length > 0 ? (
            <div key={gridAnimationKey} className="wf-card-in pt-2">
              <GuideMap items={mapItems} onSelectEntry={onSelectEntry} />
            </div>
          ) : (
            <div key={gridAnimationKey} className="py-24 text-center wf-card-in">
              <p
                className="text-xs tracking-[0.26em] uppercase"
                style={{ color: 'var(--wf-text-subtle)' }}
              >
                COMING SOON
              </p>
            </div>
          )
        ) : filteredEntries.length === 0 ? (
          <div className="py-24 text-center wf-card-in">
            <p
              className="text-xs tracking-[0.26em] uppercase"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
              COMING SOON
            </p>
          </div>
        ) : (
          <div
            key={gridAnimationKey}
            className="wf-guide-grid grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10 md:gap-x-8 md:gap-y-12 pt-2"
          >
            {filteredEntries.map(({ entry, distanceKm }, index) => {
              const title = entry.name || entry.title || '';
              const rating = Number(entry.guideRating || entry.rating || 0);
              const coverRaw = entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
              const coverSrc = coverRaw ? getAssetUrl(coverRaw) : '';
              const real =
                Boolean(coverSrc) && !isPlaceholderImage(coverSrc) && !failedUrls[coverSrc];
              const isLoaded = coverSrc ? !!loadedUrls[coverSrc] : false;
              const metaText = getCardMeta(entry);

              return (
                <div
                  key={entry.id || title}
                  style={{ animationDelay: `${Math.min(index * 35, 245)}ms` }}
                  className="wf-card-in min-w-0"
                >
                  <button
                    type="button"
                    onClick={() => onSelectEntry(entry)}
                    className="wf-guide-card w-full text-left group focus:outline-none min-w-0 active:scale-[0.98]"
                  >
                    <div
                      className="relative w-full aspect-[4/3] overflow-hidden mb-2 select-none"
                      style={{ backgroundColor: 'var(--wf-surface)' }}
                    >
                      {real ? (
                        <img
                          src={coverSrc}
                          alt={title}
                          draggable={false}
                          onLoad={() => markLoaded(coverSrc)}
                          onError={() => markFailed(coverSrc)}
                          onContextMenu={(e) => e.preventDefault()}
                          onDragStart={(e) => e.preventDefault()}
                          className={`w-full h-full object-cover saturate-[0.94] group-hover:saturate-100 transition-all duration-500 group-hover:scale-[1.03] select-none ${
                            isLoaded ? 'opacity-100' : 'opacity-0'
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#000053] to-[#111168] flex items-center justify-center">
                          <span className="text-[9px] sm:text-[10px] tracking-[0.18em] uppercase text-white/75 text-center px-1">
                            COMING SOON
                          </span>
                        </div>
                      )}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5"
                      />

                      {sortMode === 'nearest' && distanceKm !== null && (
                        <span className="absolute bottom-1.5 right-1.5 bg-[#000053]/80 backdrop-blur-sm text-white text-[9px] sm:text-[10px] tracking-[0.04em] px-1.5 py-0.5">
                          {formatDistance(distanceKm)}
                        </span>
                      )}
                    </div>

                    <p
                      className="font-serif text-[12px] sm:text-sm md:text-[15px] truncate leading-snug group-hover:opacity-75 transition-opacity"
                      style={{ color: 'var(--wf-text)' }}
                    >
                      {title}
                    </p>

                    <div className="flex items-center justify-between gap-1 mt-0.5 min-w-0">
                      <span
                        className="text-[10px] sm:text-[11px] truncate"
                        style={{ color: 'var(--wf-text-subtle)' }}
                      >
                        {metaText}
                      </span>
                      {rating > 0 && (
                        <span className="hidden sm:inline-flex items-center gap-0.5 shrink-0">
                          {Array.from({ length: rating }).map((_, i) => (
                            <BegoniaIcon key={i} className="w-2.5 h-2.5 text-[#C5A059]" />
                          ))}
                        </span>
                      )}
                    </div>
                  </button>
                </div>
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
