import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GuideEntry, AppSettings, ContentBlock } from './types';
import { BegoniaIcon } from './components/Icons';
import { INITIAL_ENTRIES, DINING_SLIDES, TRAVEL_SLIDES, STORY_SLIDES, INITIAL_SETTINGS } from './data/entries';
import { WORK_PROJECTS } from './data/works';
import SidebarMenu from './components/SidebarMenu';
import Header from './components/Header';
import AboutPage from './pages/AboutPage';
import HomePage from './pages/HomePage';
import ListPage from './pages/ListPage';
import WorksPage from './pages/WorksPage';
import EntryModal from './components/EntryModal';

const getEntryCoords = (entry: GuideEntry): { lat: number; lng: number } | null => {
  if (entry.coordinates && typeof entry.coordinates.lat === 'number' && typeof entry.coordinates.lng === 'number') {
    return entry.coordinates;
  }
  const city = entry.city || '';
  if (city.includes('宜蘭') || city.includes('羅東')) return { lat: 24.6756, lng: 121.7706 };
  if (city.includes('永和')) return { lat: 25.0088, lng: 121.5165 };
  if (city.includes('台北') || city.includes('臺北')) return { lat: 25.0330, lng: 121.5654 };
  if (city.includes('新北')) return { lat: 25.0118, lng: 121.4627 };
  if (city.includes('東京')) return { lat: 35.6762, lng: 139.6503 };
  if (city.includes('京都')) return { lat: 35.0116, lng: 135.7681 };
  if (city.includes('吉隆坡')) return { lat: 3.1390, lng: 101.6869 };
  if (city.includes('曼谷')) return { lat: 13.7563, lng: 100.5018 };
  return null;
};

const calculateDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const NAVY = '#000053';
const VALID_TABS = ['home', 'works', 'dining', 'travel', 'story', 'about'] as const;
type TabKey = (typeof VALID_TABS)[number];

const escapeRegExp = (str: string) => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const highlightText = (text: string, highlight: string) => {
  if (!highlight.trim()) return <span className="text-stone-800">{text}</span>;
  const regex = new RegExp(`(${escapeRegExp(highlight)})`, 'gi');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <span key={i} className="text-[#C5A059] font-bold">{part}</span>
        ) : (
          <span key={i} className="text-stone-800">{part}</span>
        )
      )}
    </>
  );
};

export const getAssetUrl = (url: string | undefined): string => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  const baseUrl = import.meta.env.BASE_URL || "/";
  const cleanBase = baseUrl.replace(/^\/|\/$/g, "");
  if (cleanBase) {
    if (url.startsWith(baseUrl)) return url;
    if (url.startsWith(`/${cleanBase}/`)) return url;
    if (url.startsWith(`${cleanBase}/`)) return `/${url}`;
  }
  const cleanUrl = url.startsWith("/") ? url.slice(1) : url;
  return baseUrl.endsWith("/") ? `${baseUrl}${cleanUrl}` : `${baseUrl}/${cleanUrl}`;
};

const getEntryReviewText = (entry: GuideEntry): string => {
  if (typeof entry.guideReview === 'string') {
    return entry.guideReview;
  }
  if (Array.isArray(entry.guideReview)) {
    return entry.guideReview
      .filter(block => block.type === 'text')
      .map(block => block.content)
      .join(' ');
  }
  return '';
};

const getEntryPhotos = (entry: GuideEntry): string[] => {
  const photos = entry.photos && entry.photos.length > 0 ? entry.photos : [entry.photoUrl];
  const validPhotos = photos.filter(p => p && p.trim() !== "");
  return validPhotos.length > 0 ? validPhotos : ["/images/lg/coming_soon.png"];
};

const collectPreloadUrls = (entries: GuideEntry[], settings: AppSettings): string[] => {
  const urlSet = new Set<string>();

  entries.forEach(entry => {
    if (entry.photoUrl) urlSet.add(entry.photoUrl);
    if (entry.photos) {
      entry.photos.forEach(p => {
        if (p) urlSet.add(p);
      });
    }
    if (Array.isArray(entry.guideReview)) {
      entry.guideReview.forEach(block => {
        if (block.type === 'image' && block.url) {
          urlSet.add(block.url);
        }
      });
    }
  });

  WORK_PROJECTS.forEach(project => {
    if (project.coverUrl) urlSet.add(project.coverUrl);
    project.artifacts.forEach(artifact => {
      if (artifact.imageUrl) urlSet.add(artifact.imageUrl);
    });
  });

  [...DINING_SLIDES, ...TRAVEL_SLIDES, ...STORY_SLIDES].forEach(slide => {
    if (slide.image) urlSet.add(slide.image);
  });

  if (Array.isArray(settings.aboutContent)) {
    settings.aboutContent.forEach(block => {
      if (block.type === 'image' && block.url) {
        urlSet.add(block.url);
      }
    });
  }

  return Array.from(urlSet).filter(url => url.trim() !== "");
};

const App: React.FC = () => {
  const [loading, setLoading] = useState(() => {
    if (typeof window === 'undefined') return true;
    return new URLSearchParams(window.location.search).get('skip') !== '1';
  });
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [guideEntries] = useState<GuideEntry[]>(INITIAL_ENTRIES);
  const [appSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const [sortByDistance, setSortByDistance] = useState<boolean>(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);

  const [carouselIndex, setCarouselIndex] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [filterCountry, setFilterCountry] = useState<string>('all');
  const [filterCity, setFilterCity] = useState<string>('all');
  const [filterCuisine, setFilterCuisine] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [searchPlaceholderWord, setSearchPlaceholderWord] = useState("guide");
  const [fadeClass, setFadeClass] = useState("opacity-100 scale-100");
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const [viewingEntry, setViewingEntry] = useState<GuideEntry | null>(null);
  const [isClosingEntry, setIsClosingEntry] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxPhotoIndex, setLightboxPhotoIndex] = useState(0);

  const mainContentRef = useRef<HTMLDivElement>(null);
  const diningScrollRef = useRef<HTMLDivElement>(null);
  const travelScrollRef = useRef<HTMLDivElement>(null);
  const storyScrollRef = useRef<HTMLDivElement>(null);
  const headerClickRef = useRef<{ count: number; lastTime: number }>({ count: 0, lastTime: 0 });

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 50;

  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const words = ["guide", "places", "journal"];
    let index = 0;
    const interval = setInterval(() => {
      setFadeClass("opacity-0 scale-95");
      setTimeout(() => {
        index = (index + 1) % words.length;
        setSearchPlaceholderWord(words[index]);
        setFadeClass("opacity-100 scale-100");
      }, 300);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!lightboxOpen || !viewingEntry) return;
    const currentPhotos = viewingEntry.photos && viewingEntry.photos.length > 0 ? viewingEntry.photos : [viewingEntry.photoUrl];
    if (currentPhotos.length <= 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxOpen(false);
      } else if (event.key === "ArrowRight") {
        setLightboxPhotoIndex(prev => (prev + 1) % currentPhotos.length);
      } else if (event.key === "ArrowLeft") {
        setLightboxPhotoIndex(prev => (prev - 1 + currentPhotos.length) % currentPhotos.length);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, viewingEntry]);

  useEffect(() => {
    if (!viewingEntry || lightboxOpen || isClosingEntry) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeEntry();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewingEntry, lightboxOpen, isClosingEntry]);

  useEffect(() => {
    const syncFromUrl = () => {
      const currentParams = new URLSearchParams(window.location.search);
      const tab = currentParams.get('tab');
      const id = currentParams.get('id');
      const project = currentParams.get('project');

      if (tab && (VALID_TABS as readonly string[]).includes(tab)) {
        setActiveTab(tab as TabKey);
      } else {
        setActiveTab('home');
      }

      setActiveProjectId(project);

      if (id) {
        const entry = guideEntries.find(e => e.id.toString() === id);
        if (entry) setViewingEntry(entry);
      } else {
        setViewingEntry(null);
      }
    };

    window.addEventListener('popstate', syncFromUrl);
    syncFromUrl();

    const params = new URLSearchParams(window.location.search);
    const skipIntro = params.get('skip') === '1';

    const preloadUrls = collectPreloadUrls(guideEntries, appSettings);
    preloadUrls.forEach(rawUrl => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = getAssetUrl(rawUrl);
    });

    if (skipIntro) {
      setLoading(false);
      return () => window.removeEventListener('popstate', syncFromUrl);
    }

    const timer = setTimeout(() => {
      setLoading(false);
    }, 4000);

    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      clearTimeout(timer);
    };
  }, [guideEntries, appSettings]);

  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo(0, 0);
    }
  }, [activeTab]);

  useEffect(() => {
    setCarouselIndex(0);
  }, [activeTab]);

  const currentSlides = useMemo(() => {
    switch (activeTab) {
      case 'travel': return TRAVEL_SLIDES;
      case 'story': return STORY_SLIDES;
      default: return DINING_SLIDES;
    }
  }, [activeTab]);

  useEffect(() => {
    if (!['dining', 'travel', 'story'].includes(activeTab)) return;
    const interval = setInterval(() => {
      setCarouselIndex(prev => (prev + 1) % currentSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [activeTab, currentSlides]);

  const searchSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase().trim();
    const suggestions: {
      entry: GuideEntry;
      matchField: 'name' | 'cuisine' | 'address' | 'review';
      matchLabel: string;
      matchValue: string;
    }[] = [];

    for (const entry of guideEntries) {
      if (entry.name && entry.name.toLowerCase().includes(query)) {
        suggestions.push({ entry, matchField: 'name', matchLabel: '名稱', matchValue: entry.name });
        continue;
      }
      if (entry.cuisine && entry.cuisine.toLowerCase().includes(query)) {
        suggestions.push({ entry, matchField: 'cuisine', matchLabel: '料理', matchValue: entry.cuisine });
        continue;
      }
      const cityMatch = entry.city && entry.city.toLowerCase().includes(query);
      const addressMatch = entry.address && entry.address.toLowerCase().includes(query);
      if (cityMatch || addressMatch) {
        suggestions.push({ entry, matchField: 'address', matchLabel: '地址與地區', matchValue: entry.address || entry.city || '' });
        continue;
      }
      const reviewText = getEntryReviewText(entry);
      if (reviewText && reviewText.toLowerCase().includes(query)) {
        const index = reviewText.toLowerCase().indexOf(query);
        const start = Math.max(0, index - 15);
        const end = Math.min(reviewText.length, index + query.length + 15);
        const snippet = (start > 0 ? "..." : "") + reviewText.slice(start, end).replace(/\s+/g, ' ') + (end < reviewText.length ? "..." : "");
        suggestions.push({ entry, matchField: 'review', matchLabel: '詳細內文', matchValue: snippet });
      }
    }

    return suggestions;
  }, [searchQuery, guideEntries]);

  const handleSelectSuggestion = (entry: GuideEntry) => {
    setSearchQuery("");
    setShowSuggestions(false);
    handleTabChange(entry.category);
    setTimeout(() => {
      openEntry(entry);
    }, 100);
  };

  const heroBackgroundStyle = useMemo(() => {
    const x = Math.floor(Math.random() * 40) + 30;
    const y = Math.floor(Math.random() * 40) + 30;
    return {
      background: `radial-gradient(circle at ${x}% ${y}%, #1a1a6e 0%, ${NAVY} 70%, #000020 100%)`,
      backgroundImage: `radial-gradient(circle at ${x}% ${y}%, #1a1a6e 0%, ${NAVY} 70%, #000020 100%), url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E")`,
      backgroundBlendMode: 'normal' as const
    };
  }, []);

  const getSlideImage = (slide: { image: string; entryId?: number }) => {
    if (slide.entryId) {
      const found = guideEntries.find(e => e.id === slide.entryId);
      if (found) {
        const photos = getEntryPhotos(found);
        if (photos.length > 0 && photos[0] && photos[0] !== getAssetUrl("/images/lg/coming_soon.png")) {
          return photos[0];
        }
        return getAssetUrl("/images/lg/coming_soon.png");
      }
    }
    return getAssetUrl(slide.image || "/images/lg/coming_soon.png");
  };

  const handleHeaderIconClick = () => {
    if (activeTab !== 'dining') return;
    const now = Date.now();
    const timeDiff = now - headerClickRef.current.lastTime;
    headerClickRef.current.count = timeDiff > 500 ? 1 : headerClickRef.current.count + 1;
    headerClickRef.current.lastTime = now;

    if (headerClickRef.current.count === 3) {
      const diningList = guideEntries.filter(e => e.category === 'dining');
      if (diningList.length > 0) {
        const randomIndex = Math.floor(Math.random() * diningList.length);
        openEntry(diningList[randomIndex]);
      }
      headerClickRef.current.count = 0;
    }
  };

  const resetFilters = () => {
    setFilterCountry('all');
    setFilterCity('all');
    setFilterCuisine('all');
    setSearchQuery("");
    mainContentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTabChange = (tab: any) => {
    setActiveTab(tab);
    setActiveProjectId(null);
    setIsMenuOpen(false);
    resetFilters();

    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    url.searchParams.delete('id');
    url.searchParams.delete('project');
    window.history.pushState({}, '', url.toString());
  };

  const handleShareTab = async (tab: string, projectId?: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    url.searchParams.delete('id');
    if (projectId) {
      url.searchParams.set('project', projectId);
    } else {
      url.searchParams.delete('project');
    }
    const shareUrl = url.toString();

    try {
      if (navigator.share) {
        await navigator.share({ title: `w. folio — ${projectId || tab}`, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        alert('已複製分享連結');
      }
    } catch (err) {
      console.warn('Share warning:', err);
    }
  };

  const handleProjectUrlChange = (projectId: string | null) => {
    setActiveProjectId(projectId);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'works');
    url.searchParams.delete('id');
    if (projectId) {
      url.searchParams.set('project', projectId);
    } else {
      url.searchParams.delete('project');
    }
    window.history.pushState({}, '', url.toString());
  };

  const openEntry = (entry: GuideEntry) => {
    setIsClosingEntry(false);
    setViewingEntry(entry);
    setActivePhotoIndex(0);
    setLightboxOpen(false);

    const url = new URL(window.location.href);
    url.searchParams.set('id', entry.id.toString());
    url.searchParams.delete('project');
    if (!url.searchParams.has('tab')) {
      url.searchParams.set('tab', activeTab);
    }
    window.history.pushState({}, '', url.toString());
  };

  const closeEntry = () => {
    if (isClosingEntry) return;
    setIsClosingEntry(true);
    setTimeout(() => {
      setViewingEntry(null);
      setIsClosingEntry(false);
      setActivePhotoIndex(0);
      setLightboxOpen(false);
      const url = new URL(window.location.href);
      url.searchParams.delete('id');
      window.history.pushState({}, '', url.toString());
    }, 260);
  };

  const nextSlide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCarouselIndex(prev => (prev + 1) % currentSlides.length);
  };

  const prevSlide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCarouselIndex(prev => (prev - 1 + currentSlides.length) % currentSlides.length);
  };

  const goToSlide = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    setCarouselIndex(index);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > minSwipeDistance) {
      setCarouselIndex(prev => (prev + 1) % currentSlides.length);
    } else if (distance < -minSwipeDistance) {
      setCarouselIndex(prev => (prev - 1 + currentSlides.length) % currentSlides.length);
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const handleCarouselClick = () => {
    const slide = currentSlides[carouselIndex];
    const entry = guideEntries.find(e => e.id === slide.entryId);
    if (entry) openEntry(entry);
  };

  const scrollContainer = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = ref.current.clientWidth * 0.8;
      ref.current.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
    }
  };

  const renderContentBlocks = (review: string | ContentBlock[]) => {
    if (typeof review === 'string') {
      return <p className="text-stone-800 leading-relaxed font-serif whitespace-pre-wrap text-lg">{review}</p>;
    }
    if (!review || review.length === 0) {
      return <p className="text-stone-400 italic">尚無內容...</p>;
    }
    return (
      <div className="space-y-6">
        {review.map(block => {
          if (block.type === 'text') {
            return <p key={block.id} className="text-stone-800 leading-relaxed font-serif whitespace-pre-wrap text-lg">{block.content}</p>;
          }
          return (
            <figure key={block.id} className="my-6">
              <img
                src={getAssetUrl(block.url || "/images/lg/coming_soon.png")}
                referrerPolicy="no-referrer"
                onError={e => {
                  (e.target as HTMLImageElement).src = getAssetUrl("/images/lg/coming_soon.png");
                }}
                alt={block.caption || 'Image'}
                className="w-full rounded-lg shadow-md"
              />
              {block.caption && <figcaption className="text-center text-sm text-stone-500 mt-2 italic">{block.caption}</figcaption>}
            </figure>
          );
        })}
      </div>
    );
  };

  const sortNewest = (a: GuideEntry, b: GuideEntry) => {
    const timeA = a.updatedAt || a.timestamp;
    const timeB = b.updatedAt || b.timestamp;
    if (timeA !== timeB) return timeB - timeA;
    return b.id - a.id;
  };

  const currentTabEntries = useMemo(() => {
    switch (activeTab) {
      case 'dining': return guideEntries.filter(e => e.category === 'dining');
      case 'travel': return guideEntries.filter(e => e.category === 'travel');
      case 'story': return guideEntries.filter(e => e.category === 'story');
      default: return [];
    }
  }, [activeTab, guideEntries]);

  const uniqueCountries = useMemo(() => {
    let entries = currentTabEntries;
    if (filterCity !== 'all') entries = entries.filter(e => e.city === filterCity);
    return Array.from(new Set(entries.map(e => e.country).filter(Boolean))) as string[];
  }, [currentTabEntries, filterCity]);

  const uniqueCities = useMemo(() => {
    let entries = currentTabEntries;
    if (filterCountry !== 'all') entries = entries.filter(e => e.country === filterCountry);
    return Array.from(new Set(entries.map(e => e.city).filter(Boolean))) as string[];
  }, [currentTabEntries, filterCountry]);

  const uniqueCuisines = useMemo(() => {
    let entries = currentTabEntries;
    if (filterCountry !== 'all') entries = entries.filter(e => e.country === filterCountry);
    if (filterCity !== 'all') entries = entries.filter(e => e.city === filterCity);
    return Array.from(new Set(entries.map(e => e.cuisine).filter(Boolean))) as string[];
  }, [currentTabEntries, filterCountry, filterCity]);

  useEffect(() => {
    if (filterCountry !== 'all' && !uniqueCountries.includes(filterCountry)) {
      setFilterCountry('all');
    }
  }, [uniqueCountries, filterCountry]);

  useEffect(() => {
    if (filterCity !== 'all' && !uniqueCities.includes(filterCity)) {
      setFilterCity('all');
    }
  }, [uniqueCities, filterCity]);

  useEffect(() => {
    if (filterCuisine !== 'all' && !uniqueCuisines.includes(filterCuisine)) {
      setFilterCuisine('all');
    }
  }, [uniqueCuisines, filterCuisine]);

  const entryDistances = useMemo(() => {
    if (!userCoords) return {} as Record<number, number>;
    const map: Record<number, number> = {};
    guideEntries.forEach(entry => {
      const coords = getEntryCoords(entry);
      if (coords) {
        map[entry.id] = calculateDistanceKm(userCoords.lat, userCoords.lng, coords.lat, coords.lng);
      }
    });
    return map;
  }, [userCoords, guideEntries]);

  const handleSortByDistance = () => {
    if (sortByDistance) {
      setSortByDistance(false);
      return;
    }
    if (userCoords) {
      setSortByDistance(true);
      return;
    }
    if (!navigator.geolocation) {
      alert("您的瀏覽器不支援地理位置定位功能");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortByDistance(true);
        setIsLocating(false);
      },
      err => {
        console.warn("Geolocation warning:", err);
        setIsLocating(false);
        const msg = err.code === err.PERMISSION_DENIED
          ? "您已拒絕位置存取權限。若要依距離排序，請在瀏覽器設定中開啟定位權限。"
          : "無法取得您的目前位置，請確認已允許瀏覽器定位權限。";
        alert(msg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const processedEntries = useMemo(() => {
    let result = [...currentTabEntries];

    if (filterCountry !== 'all') result = result.filter(e => e.country === filterCountry);
    if (filterCity !== 'all') result = result.filter(e => e.city === filterCity);
    if (filterCuisine !== 'all') result = result.filter(e => e.cuisine === filterCuisine);

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(e => {
        const name = (e.name || "").toLowerCase();
        const address = (e.address || "").toLowerCase();
        return name.includes(query) || address.includes(query);
      });
    }

    if (sortByDistance && userCoords) {
      result.sort((a, b) => {
        const distA = entryDistances[a.id];
        const distB = entryDistances[b.id];
        if (distA !== undefined && distB !== undefined) return distA - distB;
        if (distA !== undefined) return -1;
        if (distB !== undefined) return 1;
        return 0;
      });
    } else {
      result.sort((a, b) => {
        const timeA = a.updatedAt || a.timestamp;
        const timeB = b.updatedAt || b.timestamp;
        if (timeA !== timeB) {
          return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
        }
        return sortOrder === 'desc' ? b.id - a.id : a.id - b.id;
      });
    }

    return result;
  }, [currentTabEntries, sortOrder, sortByDistance, userCoords, entryDistances, filterCountry, filterCity, filterCuisine, searchQuery]);

  const toggleSort = () => {
    setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
  };

  const diningEntries = useMemo(() => guideEntries.filter(e => e.category === 'dining').sort(sortNewest), [guideEntries]);
  const travelEntries = useMemo(() => guideEntries.filter(e => e.category === 'travel').sort(sortNewest), [guideEntries]);
  const storyEntries = useMemo(() => guideEntries.filter(e => e.category === 'story').sort(sortNewest), [guideEntries]);

  const homeSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase().trim();
    return guideEntries.filter(entry => {
      const nameMatch = entry.name && entry.name.toLowerCase().includes(query);
      const cuisineMatch = entry.cuisine && entry.cuisine.toLowerCase().includes(query);
      const locationMatch = [entry.country, entry.city, entry.address].filter(Boolean).join(' ').toLowerCase().includes(query);
      const reviewMatch = getEntryReviewText(entry).toLowerCase().includes(query);
      return nameMatch || cuisineMatch || locationMatch || reviewMatch;
    }).sort(sortNewest);
  }, [searchQuery, guideEntries]);

  const Footer = () => (
    <div className="py-6 text-center mt-auto">
      <p className="text-[11px] text-stone-400 font-sans tracking-wide">© 2026 w. folio. All Rights Reserved.</p>
    </div>
  );

  const handleShareEntry = async (entry: GuideEntry) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?tab=${entry.category}&id=${entry.id}`;
    const shareData = {
      title: `w. folio - ${entry.name}`,
      text: `推薦你看看這個內容：${entry.name}`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        alert('已複製分享連結');
      }
    } catch (err) {
      console.warn('Share warning:', err);
    }
  };

  if (loading) {
    return (
      <div
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center text-white"
        style={{
          background: `radial-gradient(circle at center, #1a1a6e 0%, ${NAVY} 100%)`,
          backgroundImage: `radial-gradient(circle at center, #1a1a6e 0%, ${NAVY} 100%), url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E")`
        }}
      >
        <h1 className="text-4xl md:text-5xl font-bold font-serif mb-8 tracking-widest animate-pulse text-shadow-lg">w. folio</h1>
        <div className="animate-spin duration-[3000ms]">
          <BegoniaIcon className="w-16 h-16 text-white drop-shadow-md" />
        </div>
      </div>
    );
  }

  const entryPhotos = viewingEntry ? getEntryPhotos(viewingEntry) : [];

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (entryPhotos.length > 0) {
      setActivePhotoIndex(prev => (prev + 1) % entryPhotos.length);
    }
  };

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (entryPhotos.length > 0) {
      setActivePhotoIndex(prev => (prev - 1 + entryPhotos.length) % entryPhotos.length);
    }
  };

  const handleNextLightboxPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (entryPhotos.length > 0) {
      setLightboxPhotoIndex(prev => (prev + 1) % entryPhotos.length);
    }
  };

  const handlePrevLightboxPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (entryPhotos.length > 0) {
      setLightboxPhotoIndex(prev => (prev - 1 + entryPhotos.length) % entryPhotos.length);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#f8f8f6] font-serif overflow-hidden relative">
      <div className="bg-noise" />

      <SidebarMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onNavigate={handleTabChange}
        socialLinks={appSettings.socialLinks || []}
      />

      <Header
        onOpenMenu={() => setIsMenuOpen(true)}
        onGoHome={() => handleTabChange('home')}
        onIconClick={handleHeaderIconClick}
      />

      <main ref={mainContentRef} className="flex-1 overflow-y-auto w-full h-full relative scroll-smooth z-0">
        {activeTab === 'home' && (
          <HomePage
            heroBackgroundStyle={heroBackgroundStyle}
            searchContainerRef={searchContainerRef}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            showSuggestions={showSuggestions}
            setShowSuggestions={setShowSuggestions}
            isSearchFocused={isSearchFocused}
            setIsSearchFocused={setIsSearchFocused}
            searchPlaceholderWord={searchPlaceholderWord}
            fadeClass={fadeClass}
            searchSuggestions={searchSuggestions}
            handleSelectSuggestion={handleSelectSuggestion}
            highlightText={highlightText}
            homeSearchResults={homeSearchResults}
            entryDistances={entryDistances}
            openEntry={openEntry}
            diningEntries={diningEntries}
            travelEntries={travelEntries}
            storyEntries={storyEntries}
            diningScrollRef={diningScrollRef}
            travelScrollRef={travelScrollRef}
            storyScrollRef={storyScrollRef}
            scrollContainer={scrollContainer}
            onNavigate={handleTabChange}
            footer={<Footer />}
          />
        )}

        {activeTab === 'works' && (
          <WorksPage
            getAssetUrl={getAssetUrl}
            onShareTab={handleShareTab}
            initialProjectId={activeProjectId}
            onProjectUrlChange={handleProjectUrlChange}
            footer={<Footer />}
          />
        )}

        {(activeTab === 'dining' || activeTab === 'travel' || activeTab === 'story') && (
          <ListPage
            activeTab={activeTab}
            currentSlides={currentSlides}
            carouselIndex={carouselIndex}
            handleTouchStart={handleTouchStart}
            handleTouchMove={handleTouchMove}
            handleTouchEnd={handleTouchEnd}
            handleCarouselClick={handleCarouselClick}
            getSlideImage={getSlideImage}
            getAssetUrl={getAssetUrl}
            prevSlide={prevSlide}
            nextSlide={nextSlide}
            goToSlide={goToSlide}
            filterCountry={filterCountry}
            setFilterCountry={setFilterCountry}
            uniqueCountries={uniqueCountries}
            filterCity={filterCity}
            setFilterCity={setFilterCity}
            uniqueCities={uniqueCities}
            filterCuisine={filterCuisine}
            setFilterCuisine={setFilterCuisine}
            uniqueCuisines={uniqueCuisines}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            handleSortByDistance={handleSortByDistance}
            isLocating={isLocating}
            sortByDistance={sortByDistance}
            setSortByDistance={setSortByDistance}
            toggleSort={toggleSort}
            sortOrder={sortOrder}
            userCoords={userCoords}
            processedEntries={processedEntries}
            entryDistances={entryDistances}
            openEntry={openEntry}
            footer={<Footer />}
          />
        )}

        {activeTab === 'about' && (
          <AboutPage
            appSettings={appSettings}
            getAssetUrl={getAssetUrl}
            renderContentBlocks={renderContentBlocks}
            onNavigate={handleTabChange}
            footer={<Footer />}
          />
        )}
      </main>

      {viewingEntry && (
        <EntryModal
          viewingEntry={viewingEntry}
          isClosingEntry={isClosingEntry}
          closeEntry={closeEntry}
          handleShareEntry={handleShareEntry}
          entryPhotos={entryPhotos}
          activePhotoIndex={activePhotoIndex}
          setActivePhotoIndex={setActivePhotoIndex}
          handlePrevPhoto={handlePrevPhoto}
          handleNextPhoto={handleNextPhoto}
          lightboxOpen={lightboxOpen}
          setLightboxOpen={setLightboxOpen}
          lightboxPhotoIndex={lightboxPhotoIndex}
          setLightboxPhotoIndex={setLightboxPhotoIndex}
          handlePrevLightboxPhoto={handlePrevLightboxPhoto}
          handleNextLightboxPhoto={handleNextLightboxPhoto}
          getAssetUrl={getAssetUrl}
          renderContentBlocks={renderContentBlocks}
        />
      )}
    </div>
  );
};

export default App;
