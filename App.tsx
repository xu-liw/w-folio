import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GuideEntry, AppSettings, LinkItem, ContentBlock } from './types';
import { UtensilsIcon, XMarkIcon, PhotoIcon, SortIcon, MapPinIcon, Bars3Icon, GlobeIcon, BegoniaIcon, CalendarIcon, NavigateIcon, MagnifyingGlassIcon, ChevronLeftIcon, ChevronRightIcon, ShareIcon, EnvelopeIcon } from './components/Icons';
import PlaceCard from './components/PlaceCard';
import { INITIAL_ENTRIES, DINING_SLIDES, TRAVEL_SLIDES, STORY_SLIDES, INITIAL_SETTINGS } from './data/entries';
import SidebarMenu from './components/SidebarMenu';
import Header from './components/Header';
import AboutPage from './pages/AboutPage';
import HomePage from './pages/HomePage';
import ListPage from './pages/ListPage';
import EntryModal from './components/EntryModal';

// Helper to extract entry coordinate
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

// Haversine distance in kilometers
const calculateDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// CONSTANTS & COLORS
const NAVY = '#000053'; // Navy Blue
const GOLD = '#C5A059'; // Champagne Gold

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
  // Prevent duplicate base path when getAssetUrl is called multiple times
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
  const result = validPhotos.length > 0 ? validPhotos : ["/images/lg/coming_soon.png"];
  return result;
};

const App: React.FC = () => {
  // App State
const [loading, setLoading] = useState(() => {
  try {
    return new URLSearchParams(window.location.search).get('skip') !== '1';
  } catch {
    return true;
  }
});
  const [activeTab, setActiveTab] = useState<'home' | 'dining' | 'travel' | 'story' | 'about'>('home');
  const [guideEntries] = useState<GuideEntry[]>(INITIAL_ENTRIES);
  const [appSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  
  // Location & Distance Sort State
  const [sortByDistance, setSortByDistance] = useState<boolean>(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  
  // Carousel State
  const [carouselIndex, setCarouselIndex] = useState(0);
  
  // UI State
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Filter & Search State
  const [filterCountry, setFilterCountry] = useState<string>('all');
  const [filterCity, setFilterCity] = useState<string>('all');
  const [filterCuisine, setFilterCuisine] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Rotating Placeholder State
  const [searchPlaceholderWord, setSearchPlaceholderWord] = useState("guide");
  const [fadeClass, setFadeClass] = useState("opacity-100 scale-100");
  const [isSearchFocused, setIsSearchFocused] = useState(false);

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

  // Detail Modal State (View Restaurant)
  const [viewingEntry, setViewingEntry] = useState<GuideEntry | null>(null);
  const [isClosingEntry, setIsClosingEntry] = useState(false);
  
  // Multi-photo slider in details modal
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  // Lightbox Modal State
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxPhotoIndex, setLightboxPhotoIndex] = useState(0);

  // Refs for Scrolling
  const mainContentRef = useRef<HTMLDivElement>(null);
  const diningScrollRef = useRef<HTMLDivElement>(null);
  const travelScrollRef = useRef<HTMLDivElement>(null);
  const storyScrollRef = useRef<HTMLDivElement>(null);

  // Ref for Triple Click Logic
  const headerClickRef = useRef<{ count: number; lastTime: number }>({ count: 0, lastTime: 0 });

  // Swipe logic states for Carousel
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 50;

  // Search Suggestions State & Refs
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Sync outside click to dismiss suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
            setShowSuggestions(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Keydown listener for Lightbox Modal (ESC, ArrowLeft, ArrowRight)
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
    return () => {
        window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, viewingEntry]);

  // Keydown listener for Viewing Entry Modal (ESC to close with smooth animation)
  useEffect(() => {
    if (!viewingEntry || lightboxOpen || isClosingEntry) return;
    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
            closeEntry();
        }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
        window.removeEventListener("keydown", handleKeyDown);
    };
  }, [viewingEntry, lightboxOpen, isClosingEntry]);

  // Compute all matching suggestions across dining, travel, and story pages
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
        // 1. Check title/name
        if (entry.name && entry.name.toLowerCase().includes(query)) {
            suggestions.push({
                entry,
                matchField: 'name',
                matchLabel: '名稱',
                matchValue: entry.name
            });
            continue;
        }

        // 2. Check cuisine
        if (entry.cuisine && entry.cuisine.toLowerCase().includes(query)) {
            suggestions.push({
                entry,
                matchField: 'cuisine',
                matchLabel: '料理',
                matchValue: entry.cuisine
            });
            continue;
        }

        // 3. Check city, country, or address
        const cityMatch = entry.city && entry.city.toLowerCase().includes(query);
        const addressMatch = entry.address && entry.address.toLowerCase().includes(query);
        if (cityMatch || addressMatch) {
            suggestions.push({
                entry,
                matchField: 'address',
                matchLabel: '地址與地區',
                matchValue: entry.address || entry.city || ''
            });
            continue;
        }

        // 4. Check review
        const reviewText = getEntryReviewText(entry);
        if (reviewText && reviewText.toLowerCase().includes(query)) {
            const index = reviewText.toLowerCase().indexOf(query);
            const start = Math.max(0, index - 15);
            const end = Math.min(reviewText.length, index + query.length + 15);
            const snippet = (start > 0 ? "..." : "") + reviewText.slice(start, end).replace(/\s+/g, ' ') + (end < reviewText.length ? "..." : "");
            suggestions.push({
                entry,
                matchField: 'review',
                matchLabel: '詳細內文',
                matchValue: snippet
            });
            continue;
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

  // Sync state with URL history (Browser Back/Next Button)
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        const id = params.get('id');

        // Sync Tab
        if (tab && ['home', 'dining', 'travel', 'story', 'about'].includes(tab)) {
            setActiveTab(tab as any);
        } else {
            setActiveTab('home'); // Default
        }

        // Sync Entry (Modal)
        if (id) {
            const entry = guideEntries.find(e => e.id.toString() === id);
            if (entry) setViewingEntry(entry);
        } else {
            setViewingEntry(null);
        }
    };

    window.addEventListener('popstate', handlePopState);
    
    // Initial load handling
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    const id = params.get('id');
    if (tab && ['home', 'dining', 'travel', 'story', 'about'].includes(tab)) {
        setActiveTab(tab as any);
    }
    if (id) {
        const entry = guideEntries.find(e => e.id.toString() === id);
        if (entry) setViewingEntry(entry);
    }

    // 3 Second Loading Screen
    let cancelled = false;
    const finishLoading = () => {
      if (!cancelled) setLoading(false);
    };

    if (params.get('skip') === '1') {
      finishLoading();
      return () => {
        cancelled = true;
        window.removeEventListener('popstate', handlePopState);
      };
    }

    const rawUrls = new Set<string>();
    guideEntries.forEach((entry) => {
      if (entry.photoUrl) rawUrls.add(entry.photoUrl);
      entry.photos?.forEach((p) => {
        if (p) rawUrls.add(p);
      });
    });
    [...DINING_SLIDES, ...TRAVEL_SLIDES, ...STORY_SLIDES].forEach((s) => {
      if (s.image) rawUrls.add(s.image);
    });
    if (appSettings.aboutCoverImageUrl) rawUrls.add(appSettings.aboutCoverImageUrl);
    if (appSettings.coverImageUrl) rawUrls.add(appSettings.coverImageUrl);

    const urls = Array.from(rawUrls).map((u) => getAssetUrl(u)).filter(Boolean);
    const maxTimer = window.setTimeout(finishLoading, 4000);

    if (urls.length === 0) {
      finishLoading();
    } else {
      let settled = 0;
      const onDone = () => {
        settled += 1;
        if (settled >= urls.length) {
          window.clearTimeout(maxTimer);
          finishLoading();
        }
      };
      urls.forEach((url) => {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.onload = onDone;
        img.onerror = onDone;
        img.src = url;
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('popstate', handlePopState);
      window.clearTimeout(maxTimer);
    };
  }, [guideEntries, appSettings]);

  // Scroll to top when activeTab changes
  useEffect(() => {
      if (mainContentRef.current) {
          mainContentRef.current.scrollTo(0, 0);
      }
  }, [activeTab]);

  // Generate Random Luxury Background for Home
  const heroBackgroundStyle = useMemo(() => {
    const x = Math.floor(Math.random() * 40) + 30; 
    const y = Math.floor(Math.random() * 40) + 30;
    return {
        background: `radial-gradient(circle at ${x}% ${y}%, #1a1a6e 0%, ${NAVY} 70%, #000020 100%)`,
        backgroundImage: `radial-gradient(circle at ${x}% ${y}%, #1a1a6e 0%, ${NAVY} 70%, #000020 100%), url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E")`,
        backgroundBlendMode: 'normal'
    };
  }, []);

  const currentSlides = useMemo(() => {
      switch (activeTab) {
          case 'travel': return TRAVEL_SLIDES;
          case 'story': return STORY_SLIDES;
          default: return DINING_SLIDES;
      }
  }, [activeTab]);

  const getSlideImage = (slide: { image: string, entryId?: number }) => {
      if (slide.entryId) {
          const found = guideEntries.find(e => e.id === slide.entryId);
          if (found) {
              const photos = getEntryPhotos(found);
              if (photos && photos.length > 0 && photos[0] && photos[0] !== getAssetUrl("/images/lg/coming_soon.png")) {
                  return photos[0];
              }
              return getAssetUrl("/images/lg/coming_soon.png");
          }
      }
      return getAssetUrl(slide.image || "/images/lg/coming_soon.png");
  };

  // Reset Carousel Index when tab changes
  useEffect(() => {
      setCarouselIndex(0);
  }, [activeTab]);

  // Carousel Auto-Slide
  useEffect(() => {
      if (!['dining', 'travel', 'story'].includes(activeTab)) return;
      const interval = setInterval(() => {
          setCarouselIndex(prev => (prev + 1) % currentSlides.length);
      }, 5000);
      return () => clearInterval(interval);
  }, [activeTab, currentSlides]);

  const handleHeaderIconClick = () => {
      if (activeTab !== 'dining') return;
      const now = Date.now();
      const timeDiff = now - headerClickRef.current.lastTime;
      if (timeDiff > 500) {
          headerClickRef.current.count = 1;
      } else {
          headerClickRef.current.count += 1;
      }
      headerClickRef.current.lastTime = now;
      if (headerClickRef.current.count === 3) {
          const diningEntries = guideEntries.filter(e => e.category === 'dining');
          if (diningEntries.length > 0) {
              const randomIndex = Math.floor(Math.random() * diningEntries.length);
              openEntry(diningEntries[randomIndex]);
          }
          headerClickRef.current.count = 0;
      }
  };

  // Navigation Wrappers using pushState for history support
  const handleTabChange = (tab: any) => {
    setActiveTab(tab);
    setIsMenuOpen(false);
    resetFilters();
    
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    url.searchParams.delete('id'); // Close entry if switching tabs
    window.history.pushState({}, '', url.toString());
  };

  const openEntry = (entry: GuideEntry) => {
      setIsClosingEntry(false);
      setViewingEntry(entry);
      setActivePhotoIndex(0);
      setLightboxOpen(false);
      const url = new URL(window.location.href);
      url.searchParams.set('id', entry.id.toString());
      // Ensure tab param persists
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

  // Carousel Manual Controls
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

  // Swipe Handlers
  const handleTouchStart = (e: React.TouchEvent) => {
      touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
      touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
      if (!touchStartX.current || !touchEndX.current) return;
      
      const distance = touchStartX.current - touchEndX.current;
      const isLeftSwipe = distance > minSwipeDistance;
      const isRightSwipe = distance < -minSwipeDistance;

      if (isLeftSwipe) {
          // Swiped Left -> Next Slide
          setCarouselIndex(prev => (prev + 1) % currentSlides.length);
      } else if (isRightSwipe) {
           // Swiped Right -> Prev Slide
          setCarouselIndex(prev => (prev - 1 + currentSlides.length) % currentSlides.length);
      }

      // Reset
      touchStartX.current = null;
      touchEndX.current = null;
  };

  const handleCarouselClick = () => {
      const slide = currentSlides[carouselIndex];
      const entry = guideEntries.find(e => e.id === slide.entryId);
      if (entry) {
          openEntry(entry);
      }
  };

  const resetFilters = () => {
      setFilterCountry('all');
      setFilterCity('all');
      setFilterCuisine('all');
      setSearchQuery("");
      mainContentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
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
              {review.map((block) => {
                  if (block.type === 'text') {
                      return <p key={block.id} className="text-stone-800 leading-relaxed font-serif whitespace-pre-wrap text-lg">{block.content}</p>;
                  } else {
                      return (
                          <figure key={block.id} className="my-6">
                              <img 
                                  src={getAssetUrl(block.url || "/images/lg/coming_soon.png")} 
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                      (e.target as HTMLImageElement).src = getAssetUrl("/images/lg/coming_soon.png");
                                  }} 
                                  alt={block.caption || 'Image'} 
                                  className="w-full rounded-lg shadow-md" 
                              />
                              {block.caption && <figcaption className="text-center text-sm text-stone-500 mt-2 italic">{block.caption}</figcaption>}
                          </figure>
                      );
                  }
              })}
          </div>
      );
  };

  // Helper sort function for home page sections: Newest first
  const sortNewest = (a: GuideEntry, b: GuideEntry) => {
      const timeA = a.updatedAt || a.timestamp;
      const timeB = b.updatedAt || b.timestamp;
      
      // If times are different, sort by time desc
      if (timeA !== timeB) return timeB - timeA;
      
      // Fallback to ID (Creation order) desc if times are equal
      return b.id - a.id;
  };

  // 1. Isolate entries based on the active tab first (This ensures filters only show relevant data)
  const currentTabEntries = useMemo(() => {
      switch (activeTab) {
          case 'dining': return guideEntries.filter(e => e.category === 'dining');
          case 'travel': return guideEntries.filter(e => e.category === 'travel');
          case 'story': return guideEntries.filter(e => e.category === 'story');
          default: return [];
      }
  }, [activeTab, guideEntries]);

  // 2. Derive unique filter options dynamically to prevent invalid combinations/empty options
  const uniqueCountries = useMemo(() => {
    let entries = currentTabEntries;
    if (filterCity !== 'all') {
      entries = entries.filter(e => e.city === filterCity);
    }
    return Array.from(new Set(entries.map(e => e.country).filter(Boolean))) as string[];
  }, [currentTabEntries, filterCity]);

  const uniqueCities = useMemo(() => {
    let entries = currentTabEntries;
    if (filterCountry !== 'all') {
      entries = entries.filter(e => e.country === filterCountry);
    }
    return Array.from(new Set(entries.map(e => e.city).filter(Boolean))) as string[];
  }, [currentTabEntries, filterCountry]);

  const uniqueCuisines = useMemo(() => {
    let entries = currentTabEntries;
    if (filterCountry !== 'all') {
      entries = entries.filter(e => e.country === filterCountry);
    }
    if (filterCity !== 'all') {
      entries = entries.filter(e => e.city === filterCity);
    }
    return Array.from(new Set(entries.map(e => e.cuisine).filter(Boolean))) as string[];
  }, [currentTabEntries, filterCountry, filterCity]);

  // Validate and auto-reset selected filters if they become invalid for the current selections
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

  // Compute distances of all entries relative to userCoords
  const entryDistances = useMemo(() => {
    if (!userCoords) return {} as Record<number, number>;
    const map: Record<number, number> = {};
    guideEntries.forEach((entry) => {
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
      setLocationError("您的瀏覽器不支援地理位置定位功能");
      return;
    }

    setIsLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setSortByDistance(true);
        setIsLocating(false);
      },
      (err) => {
        console.warn("Geolocation warning:", err);
        setIsLocating(false);
        let msg = "無法取得您的目前位置，請確認已允許瀏覽器定位權限。";
        if (err.code === err.PERMISSION_DENIED) {
          msg = "您已拒絕位置存取權限。若要依距離排序，請在瀏覽器設定中開啟定位權限。";
        }
        setLocationError(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  // 3. Apply user filters to the isolated entries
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
        // Sort by distance ascending (closest first)
        result.sort((a, b) => {
            const distA = entryDistances[a.id];
            const distB = entryDistances[b.id];
            if (distA !== undefined && distB !== undefined) {
                return distA - distB;
            }
            if (distA !== undefined) return -1;
            if (distB !== undefined) return 1;
            return 0;
        });
    } else {
        // UPDATED: Default Sort by Date (Newest first if desc)
        result.sort((a, b) => {
            const timeA = a.updatedAt || a.timestamp;
            const timeB = b.updatedAt || b.timestamp;
            
            // Primary Sort: Date
            if (timeA !== timeB) {
                 return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
            }
            
            // Secondary Sort: ID (Creation order) for deterministic sort
            return sortOrder === 'desc' ? b.id - a.id : a.id - b.id;
        });
    }
    return result;
  }, [currentTabEntries, sortOrder, sortByDistance, userCoords, entryDistances, filterCountry, filterCity, filterCuisine, searchQuery]);

  const toggleSort = () => {
      setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
  }

  // UPDATED: Apply sorting to Home Page data sources
  const diningEntries = useMemo(() => guideEntries.filter(e => e.category === 'dining').sort(sortNewest), [guideEntries]);
  const travelEntries = useMemo(() => guideEntries.filter(e => e.category === 'travel').sort(sortNewest), [guideEntries]);
  const storyEntries = useMemo(() => guideEntries.filter(e => e.category === 'story').sort(sortNewest), [guideEntries]);

  // Unified homepage search results across all categories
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
      <div className="py-12 text-center border-t border-stone-200 mt-auto bg-[#f4f4f4]">
          <p className="font-serif text-[#000053] font-bold text-lg">w. folio</p>
          <p className="text-xs text-stone-400 uppercase tracking-widest mt-1">EST. 2005</p>
          <p className="text-xs text-stone-400 mt-2 font-sans">© 2026 w. folio. All Rights Reserved.</p>
      </div>
  );

  const handleShareEntry = async (entry: GuideEntry) => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?tab=${entry.category}&id=${entry.id}`;
      const shareData = {
          title: `w. folio - ${entry.name}`,
          text: `推薦你看看這家餐廳：${entry.name}`,
          url: shareUrl,
      };

      try {
          if (navigator.share) {
              await navigator.share(shareData);
          } else {
              await navigator.clipboard.writeText(shareUrl);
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