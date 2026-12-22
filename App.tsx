import React, { useState, useEffect, useRef } from 'react';
import { GuideEntry, AppSettings, ContentBlock } from './types';
import { BegoniaIcon } from './components/Icons';
import { INITIAL_ENTRIES, INITIAL_SETTINGS } from './data/entries';
import { WORK_PROJECTS } from './data/works';
import SidebarMenu from './components/SidebarMenu';
import Header from './components/Header';
import AboutPage from './pages/AboutPage';
import HomePage from './pages/HomePage';
import GuidePage, { GuideFilter } from './pages/GuidePage';
import WorksPage from './pages/WorksPage';
import EntryModal from './components/EntryModal';

const NAVY = '#000053';
type TabKey = 'home' | 'works' | 'guide' | 'about';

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
  const [guideInitialFilter, setGuideInitialFilter] = useState<GuideFilter>('all');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [guideEntries] = useState<GuideEntry[]>(INITIAL_ENTRIES);
  const [appSettings] = useState<AppSettings>(INITIAL_SETTINGS);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [viewingEntry, setViewingEntry] = useState<GuideEntry | null>(null);
  const [isClosingEntry, setIsClosingEntry] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxPhotoIndex, setLightboxPhotoIndex] = useState(0);

  const mainContentRef = useRef<HTMLDivElement>(null);
  const headerClickRef = useRef<{ count: number; lastTime: number }>({ count: 0, lastTime: 0 });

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

      if (tab === 'works') {
        setActiveTab('works');
      } else if (tab === 'about') {
        setActiveTab('about');
      } else if (tab === 'guide') {
        setActiveTab('guide');
        setGuideInitialFilter('all');
      } else if (tab === 'dining' || tab === 'travel' || tab === 'story') {
        setActiveTab('guide');
        setGuideInitialFilter(tab);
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

  const handleHeaderIconClick = () => {
    if (activeTab !== 'guide') return;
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

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    if (tab === 'guide') setGuideInitialFilter('all');
    setActiveProjectId(null);
    setIsMenuOpen(false);

    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    url.searchParams.delete('id');
    url.searchParams.delete('project');
    window.history.pushState({}, '', url.toString());
  };

  const handleOpenProjectFromHome = (projectId: string) => {
    setActiveTab('works');
    setActiveProjectId(projectId);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'works');
    url.searchParams.set('project', projectId);
    url.searchParams.delete('id');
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
                className="w-full rounded-sm border border-stone-200/70"
              />
              {block.caption && <figcaption className="text-center text-sm text-stone-500 mt-2 italic">{block.caption}</figcaption>}
            </figure>
          );
        })}
      </div>
    );
  };

  const Footer = () => (
    <div className="pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-center mt-auto">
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
    <div className="flex flex-col h-[100dvh] bg-[#f8f8f6] font-serif overflow-hidden relative">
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

      <main ref={mainContentRef} className="flex-1 overflow-y-auto w-full relative scroll-smooth z-0">
        {activeTab === 'home' && (
          <HomePage
            getAssetUrl={getAssetUrl}
            getEntryPhotos={getEntryPhotos}
            works={WORK_PROJECTS}
            entries={guideEntries}
            onNavigate={handleTabChange}
            onOpenProject={handleOpenProjectFromHome}
            onOpenEntry={openEntry}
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

        {activeTab === 'guide' && (
          <GuidePage
            entries={guideEntries}
            getAssetUrl={getAssetUrl}
            getEntryPhotos={getEntryPhotos}
            initialFilter={guideInitialFilter}
            onShareTab={handleShareTab}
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
