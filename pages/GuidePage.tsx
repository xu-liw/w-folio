import React, { useMemo, useState } from 'react';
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

const DEFAULT_DINING_TYPES = ['正餐', '甜點', '小吃'];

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
  if (raw === 'travel' || raw === 'place' || raw === 'places') return 'places';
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

const getDiningType = (entry: any): string =>
  String(entry.diningType || entry.mealType || '').trim();

export const GuidePage: React.FC<GuidePageProps> = ({
  entries,
  getAssetUrl,
  onSelectEntry,
  initialFilter = 'all',
  footer,
}) => {
  const [activeFilter, setActiveFilter] = useState<GuideFilterType>(initialFilter);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedCuisine, setSelectedCuisine] = useState<string>('all');
  const [selectedDiningType, setSelectedDiningType] = useState<string>('all');
  const [filterOpen, setFilterOpen] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});

  const countries = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((entry) => {
      const c = String(entry.country || '').trim();
      if (c) set.add(c);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  }, [entries]);

  const foodEntries = useMemo(
    () => entries.filter((entry) => normalizeCategory(entry) === 'food'),
    [entries]
  );

  const cuisines = useMemo(() => {
    const set = new Set<string>();
    foodEntries.forEach((entry) => {
      const c = String(entry.cuisine || '').trim();
      if (c) set.add(c);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  }, [foodEntries]);

  const diningTypes = useMemo(() => {
    const set = new Set<string>(DEFAULT_DINING_TYPES);
    foodEntries.forEach((entry) => {
      const t = getDiningType(entry);
      if (t) set.add(t);
    });
    return Array.from(set);
  }, [foodEntries]);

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

    const list = entries
      .filter((entry) => {
        if (activeFilter !== 'all' && normalizeCategory(entry) !== activeFilter) {
          return false;
        }
        if (selectedCountry !== 'all' && String(entry.country || '').trim() !== selectedCountry) {
          return false;
        }
        if (activeFilter === 'food') {
          if (selectedCuisine !== 'all' && String(entry.cuisine || '').trim() !== selectedCuisine) {
            return false;
          }
          if (selectedDiningType !== 'all' && getDiningType(entry) !== selectedDiningType) {
            return false;
          }
        }
        if (!q) return true;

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
    entries,
    activeFilter,
    selectedCountry,
    selectedCuisine,
    selectedDiningType,
    searchQuery,
    sortMode,
    userCoords,
  ]);

  const markLoaded = (url: string) => {
    setLoadedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  return (
    <div
      className="min-h-[calc(100dvh-3.5rem)] flex flex-col transition-colors duration-300"
      style={{ backgroundColor: 'var(--wf-bg)' }}
    >
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-10 sm:pt-14 pb-16 flex-1">
        <div className="flex items-baseline justify-between flex-nowrap gap-3 mb-5">
          <h1
            className="font-serif text-3xl sm:text-4xl shrink-0"
            style={{ color: 'var(--wf-text)' }}
          >
            guide
          </h1>
          <span
            className="text-[11px] tracking-[0.14em] uppercase whitespace-nowrap shrink-0"
            style={{ color: 'var(--wf-text-subtle)' }}
          >
            {filteredEntries.length} entries
          </span>
        </div>

        <nav
          aria-label="Guide categories"
          className="flex items-center gap-5 mb-5"
        >
          {GUIDE_TABS.map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`text-xs tracking-[0.12em] uppercase py-1 transition-opacity hover:opacity-80 focus:outline-none ${
                  active ? 'underline underline-offset-8' : ''
                }`}
                style={{
                  color: active ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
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
                  className="absolute right-0 top-1/2 -translate-y-1/2 px-1 py-1 text-sm hover:opacity-70"
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-4 sm:gap-5 shrink-0">
              <button
                type="button"
                onClick={() => setFilterOpen((prev) => !prev)}
                aria-expanded={filterOpen}
                className={`text-[11px] tracking-[0.14em] uppercase whitespace-nowrap py-1 transition-opacity hover:opacity-75 focus:outline-none ${
                  filterOpen ? 'underline underline-offset-4' : ''
                }`}
                style={{
                  color:
                    filterOpen || activeFilterCount > 0
                      ? 'var(--wf-text)'
                      : 'var(--wf-text-subtle)',
                }}
              >
                {activeFilterCount > 0 ? `filter (${activeFilterCount})` : 'filter'}
              </button>

              <div className="relative">
                <select
                  value={sortMode}
                  onChange={(e) => handleSortChange(e.target.value as SortMode)}
                  aria-label="排序方式"
                  className="appearance-none rounded-none bg-transparent border-0 py-1 pl-0 pr-4 text-[11px] tracking-[0.06em] focus:outline-none cursor-pointer"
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
              filterOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div
                className="pt-4 pb-3 border-b space-y-3"
                style={{ borderColor: 'var(--wf-border)' }}
              >
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                  <span
                    className="text-[10px] tracking-[0.16em] uppercase w-16 shrink-0"
                    style={{ color: 'var(--wf-text-subtle)' }}
                  >
                    region
                  </span>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 flex-1">
                    {['all', ...countries].map((country) => {
                      const active = selectedCountry === country;
                      return (
                        <button
                          key={country}
                          type="button"
                          onClick={() => setSelectedCountry(country)}
                          className={`text-xs transition-opacity hover:opacity-80 focus:outline-none ${
                            active ? 'underline underline-offset-4' : ''
                          }`}
                          style={{
                            color: active ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                          }}
                        >
                          {country === 'all' ? '全部' : country}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeFilter === 'food' && (
                  <>
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                      <span
                        className="text-[10px] tracking-[0.16em] uppercase w-16 shrink-0"
                        style={{ color: 'var(--wf-text-subtle)' }}
                      >
                        cuisine
                      </span>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 flex-1">
                        {['all', ...cuisines].map((cuisine) => {
                          const active = selectedCuisine === cuisine;
                          return (
                            <button
                              key={cuisine}
                              type="button"
                              onClick={() => setSelectedCuisine(cuisine)}
                              className={`text-xs transition-opacity hover:opacity-80 focus:outline-none ${
                                active ? 'underline underline-offset-4' : ''
                              }`}
                              style={{
                                color: active ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                              }}
                            >
                              {cuisine === 'all' ? '全部' : cuisine}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                      <span
                        className="text-[10px] tracking-[0.16em] uppercase w-16 shrink-0"
                        style={{ color: 'var(--wf-text-subtle)' }}
                      >
                        type
                      </span>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 flex-1">
                        {['all', ...diningTypes].map((type) => {
                          const active = selectedDiningType === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setSelectedDiningType(type)}
                              className={`text-xs transition-opacity hover:opacity-80 focus:outline-none ${
                                active ? 'underline underline-offset-4' : ''
                              }`}
                              style={{
                                color: active ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                              }}
                            >
                              {type === 'all' ? '全部' : type}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {activeFilterCount > 0 && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="text-[10px] tracking-[0.14em] uppercase underline underline-offset-4 hover:opacity-70 transition-opacity focus:outline-none"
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

        {filteredEntries.length === 0 ? (
          <div className="py-24 text-center">
            <p
              className="text-xs tracking-[0.26em] uppercase"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
              COMING SOON
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10 md:gap-x-8 md:gap-y-12 pt-2">
            {filteredEntries.map(({ entry, distanceKm }) => {
              const title = entry.name || entry.title || '';
              const rating = Number(entry.guideRating || entry.rating || 0);
              const coverRaw = entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
              const coverSrc = coverRaw ? getAssetUrl(coverRaw) : '';
              const real = !isPlaceholderImage(coverSrc);
              const isLoaded = coverSrc ? !!loadedUrls[coverSrc] : false;

              return (
                <button
                  key={entry.id || title}
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="text-left group focus:outline-none min-w-0"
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
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-[1.03] select-none ${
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
                      {entry.country || ''}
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
