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

export const GuidePage: React.FC<GuidePageProps> = ({
  entries,
  getAssetUrl,
  onSelectEntry,
  initialFilter = 'all',
  footer,
}) => {
  const [activeFilter, setActiveFilter] = useState<GuideFilterType>(initialFilter);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [pageCopied, setPageCopied] = useState(false);

  const countries = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((entry) => {
      const c = String(entry.country || '').trim();
      if (c) set.add(c);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  }, [entries]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice('此裝置或瀏覽器不支援定位，已維持預設排序');
      setSortMode('default');
      return;
    }

    setLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setSortMode('nearest');
        setLocating(false);
        setLocationNotice(null);
      },
      (err) => {
        setLocating(false);
        setSortMode('default');
        if (err.code === err.PERMISSION_DENIED) {
          setLocationNotice('未取得定位權限，請到瀏覽器設定開啟後再試');
        } else if (err.code === err.TIMEOUT) {
          setLocationNotice('定位逾時，已維持預設排序');
        } else {
          setLocationNotice('目前無法取得位置資訊，已維持預設排序');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSortChange = (nextMode: SortMode) => {
    setLocationNotice(null);
    if (nextMode !== 'nearest') {
      setSortMode(nextMode);
      return;
    }

    if (userCoords) {
      setSortMode('nearest');
      return;
    }

    requestLocation();
  };

  const handleSharePage = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'guide');
    const shareUrl = url.toString();

    if (navigator.share) {
      try {
        await navigator.share({ title: 'guide — w. folio', url: shareUrl });
        return;
      } catch {
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setPageCopied(true);
      setTimeout(() => setPageCopied(false), 1800);
    } catch {
    }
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
        if (!q) return true;

        const haystack = [
          entry.name,
          entry.title,
          entry.country,
          entry.city,
          entry.area,
          entry.address,
          entry.cuisine,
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
  }, [entries, activeFilter, selectedCountry, searchQuery, sortMode, userCoords]);

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-[#f8f8f6] flex flex-col">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-16 flex-1">
        <div className="flex items-baseline justify-between flex-nowrap gap-3 mb-5">
          <h1 className="font-serif text-3xl sm:text-4xl text-[#000053] shrink-0">
            guide
          </h1>
          <div className="flex items-center gap-3 sm:gap-5 flex-nowrap shrink-0">
            <span className="text-[11px] tracking-[0.14em] uppercase text-stone-400 whitespace-nowrap">
              {filteredEntries.length} entries
            </span>
            <span className="h-3 w-px bg-stone-300" aria-hidden="true" />
            <button
              type="button"
              onClick={handleSharePage}
              className="text-xs tracking-[0.12em] uppercase text-stone-500 hover:text-[#000053] transition-colors whitespace-nowrap"
            >
              {pageCopied ? 'copied' : 'share'}
            </button>
          </div>
        </div>

        <div className="border-t border-stone-200/80 pt-4 mb-6 space-y-4">
          <div className="flex items-center gap-5 overflow-x-auto pb-1 no-scrollbar">
            {GUIDE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
                className={`text-xs tracking-[0.12em] uppercase pb-1 border-b shrink-0 transition-colors ${
                  activeFilter === tab.key
                    ? 'text-[#000053] border-[#000053]'
                    : 'text-stone-400 border-transparent hover:text-[#000053]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-6">
            <div className="relative flex-1 border-b border-stone-300/90 focus-within:border-[#000053] transition-colors">
              <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="search guide..."
                className="w-full bg-transparent pl-7 pr-8 py-2 text-sm text-[#000053] placeholder:text-stone-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#000053] px-2 py-1 text-sm"
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                aria-label="篩選國家或地區"
                className="bg-transparent border-b border-stone-300/90 focus:border-[#000053] py-2 pr-2 text-xs text-stone-700 focus:outline-none cursor-pointer"
              >
                <option value="all">國家／地區：全部</option>
                {countries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>

              <select
                value={sortMode}
                onChange={(e) => handleSortChange(e.target.value as SortMode)}
                aria-label="排序方式"
                className="bg-transparent border-b border-stone-300/90 focus:border-[#000053] py-2 pr-2 text-xs text-stone-700 focus:outline-none cursor-pointer"
              >
                <option value="default">排序：預設</option>
                <option value="nearest">離我最近</option>
                <option value="rating_desc">星等：高至低</option>
                <option value="rating_asc">星等：低至高</option>
              </select>
            </div>
          </div>

          {(locating || locationNotice || (sortMode === 'nearest' && userCoords)) && (
            <div className="flex items-center gap-3 text-[11px] text-stone-500">
              <span>
                {locating
                  ? '正在取得目前位置…'
                  : locationNotice || '已依目前位置由近到遠排序'}
              </span>
              {!locating && sortMode === 'nearest' && (
                <button
                  type="button"
                  onClick={requestLocation}
                  className="text-[#000053] border-b border-[#000053]/40 hover:border-[#000053]"
                >
                  重新定位
                </button>
              )}
            </div>
          )}
        </div>

        {filteredEntries.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-xs tracking-[0.26em] uppercase text-stone-400">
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

              return (
                <button
                  key={entry.id || title}
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="text-left group focus:outline-none min-w-0"
                >
                  <div className="relative w-full aspect-[4/3] bg-stone-200/50 overflow-hidden mb-2 select-none">
                    {real ? (
                      <img
                        src={coverSrc}
                        alt={title}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] select-none"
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

                  <p className="font-serif text-[12px] sm:text-sm md:text-[15px] text-[#000053] truncate leading-snug group-hover:opacity-75 transition-opacity">
                    {title}
                  </p>

                  <div className="flex items-center justify-between gap-1 mt-0.5 min-w-0">
                    <span className="text-[10px] sm:text-[11px] text-stone-400 truncate">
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
