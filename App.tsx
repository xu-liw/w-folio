import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { BackToTopOrb } from './components/BackToTopOrb';
import { SidebarMenu } from './components/SidebarMenu';
import { EntryModal } from './components/EntryModal';
import { CustomCursor } from './components/CustomCursor';
import { BegoniaIcon } from './components/Icons';
import { HomePage } from './pages/HomePage';
import { WorksPage } from './pages/WorksPage';
import { GuidePage, GuideFilterType } from './pages/GuidePage';
import { AboutPage } from './pages/AboutPage';
import { WORK_PROJECTS } from './data/works';
import { INITIAL_ENTRIES, INITIAL_SETTINGS } from './data/entries';

type TabKey = 'home' | 'works' | 'guide' | 'about';
type ThemeMode = 'light' | 'dark';

const WORKS_VIEW_STORAGE_KEYS = [
  'wfolio_works_view_mode',
  'wfolio_works_category',
  'works_view_mode',
  'works_category',
];

const clearWorksSessionState = () => {
  try {
    WORKS_VIEW_STORAGE_KEYS.forEach((key) => {
      window.sessionStorage.removeItem(key);
    });
  } catch {
  }
};

const getAssetUrl = (path: string): string => {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '');
  return `${import.meta.env.BASE_URL}${clean}`;
};

const parseRouteFromLocation = () => {
  const params = new URLSearchParams(window.location.search);
  const rawTab = (params.get('tab') || 'home').toLowerCase();
  const skipIntro = params.get('skip') === '1';
  const projectId = params.get('project');
  const entryId = params.get('entry');

  let tab: TabKey = 'home';
  let guideFilter: GuideFilterType = 'all';

  if (rawTab === 'works' || projectId) tab = 'works';
  else if (rawTab === 'about') tab = 'about';
  else if (rawTab === 'guide') tab = 'guide';
  else if (rawTab === 'dining' || rawTab === 'food') {
    tab = 'guide';
    guideFilter = 'food';
  } else if (rawTab === 'travel' || rawTab === 'places') {
    tab = 'guide';
    guideFilter = 'places';
  } else if (rawTab === 'story' || rawTab === 'journal') {
    tab = 'guide';
    guideFilter = 'journal';
  }

  return { tab, guideFilter, skipIntro, projectId, entryId };
};

const buildRouteUrl = (
  tab: TabKey,
  projectId?: string | null,
  entryId?: string | null
): string => {
  const url = new URL(window.location.href);
  url.searchParams.set('tab', tab);
  url.searchParams.delete('skip');
  if (projectId) url.searchParams.set('project', projectId);
  else url.searchParams.delete('project');
  if (entryId) url.searchParams.set('entry', entryId);
  else url.searchParams.delete('entry');
  return url.toString();
};

const getInitialTheme = (): ThemeMode => {
  try {
    const saved = window.localStorage.getItem('wfolio_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
};

const getYouTubeEmbedUrl = (url: string): string | null => {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

const renderContentBlocks = (blocks: any[]): React.ReactNode => {
  if (!Array.isArray(blocks)) return null;
  return blocks.map((block, index) => {
    if (typeof block === 'string') {
      return (
        <p key={index} className="whitespace-pre-line">
          {block}
        </p>
      );
    }
    if (block?.type === 'heading') {
      return (
        <h3
          key={index}
          className="font-serif text-lg pt-2"
          style={{ color: 'var(--wf-text)' }}
        >
          {block.text || block.content}
        </h3>
      );
    }
    if (block?.type === 'image' && block.src) {
      return (
        <div key={index} className="my-4 overflow-hidden select-none">
          <img
            src={getAssetUrl(block.src)}
            alt={block.alt || ''}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            className="w-full h-auto object-cover select-none"
          />
          {block.caption && (
            <p className="text-xs mt-1.5" style={{ color: 'var(--wf-text-subtle)' }}>
              {block.caption}
            </p>
          )}
        </div>
      );
    }
    if (block?.type === 'video' && block.url) {
      const embedUrl = getYouTubeEmbedUrl(block.url);
      if (!embedUrl) return null;
      return (
        <div key={index} className="my-6">
          <div
            className="relative w-full aspect-video overflow-hidden"
            style={{ backgroundColor: 'var(--wf-surface)' }}
          >
            <iframe
              src={embedUrl}
              title={block.caption || 'YouTube video'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
          {block.caption && (
            <p className="text-xs mt-1.5" style={{ color: 'var(--wf-text-subtle)' }}>
              {block.caption}
            </p>
          )}
        </div>
      );
    }
    return (
      <p key={index} className="whitespace-pre-line">
        {block?.text || block?.content || ''}
      </p>
    );
  });
};

const Footer: React.FC = () => (
  <footer className="w-full py-6 px-5 text-center bg-transparent">
    <p
      className="text-[11px] tracking-[0.08em]"
      style={{ color: 'var(--wf-text-subtle)' }}
    >
      © 2026 w. folio. All Rights Reserved.
    </p>
  </footer>
);

export function App() {
  const guideEntries = useMemo(
    () =>
      INITIAL_ENTRIES.map((e: any) => ({
        ...e,
        coverImage: e.coverImage || e.photoUrl || '',
        mapUrl: e.mapUrl || e.mapLink || '',
        contentBlocks: e.contentBlocks || e.guideReview || [],
      })),
    []
  );

  const appSettings = useMemo(
    () => ({
      ...INITIAL_SETTINGS,
      aboutCover:
        (INITIAL_SETTINGS as any).aboutCover ||
        INITIAL_SETTINGS.aboutCoverImageUrl ||
        '',
    }),
    []
  );

  const initialRoute = useMemo(() => parseRouteFromLocation(), []);

  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeTab, setActiveTab] = useState<TabKey>(initialRoute.tab);
  const [guideInitialFilter, setGuideInitialFilter] = useState<GuideFilterType>(
    initialRoute.guideFilter
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    initialRoute.projectId
  );
  const [worksResetToken, setWorksResetToken] = useState(0);
  const [viewingEntry, setViewingEntry] = useState<any | null>(() => {
    if (!initialRoute.entryId) return null;
    return (
      guideEntries.find((e: any) => String(e.id) === String(initialRoute.entryId)) ||
      null
    );
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(!initialRoute.skipIntro);
  const [loaderFading, setLoaderFading] = useState(false);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const pushedModalRef = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('wfolio_theme', theme);
    } catch {
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#000046' : '#f8f8f6');
    }
  }, [theme]);

  useEffect(() => {
    const syncState = () => {
      const next = parseRouteFromLocation();
      document.body.style.overflow = '';
      setMenuOpen(false);
      setActiveTab(next.tab);
      setGuideInitialFilter(next.guideFilter);
      setSelectedProjectId(next.projectId);
      if (next.entryId) {
        const found = guideEntries.find(
          (e: any) => String(e.id) === String(next.entryId)
        );
        setViewingEntry(found || null);
      } else {
        setViewingEntry(null);
      }
      pushedModalRef.current = false;
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        document.body.style.overflow = '';
      }
    };

    window.addEventListener('popstate', syncState);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('popstate', syncState);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [guideEntries]);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (!isLoading) {
      const resetScroll = () => {
        window.scrollTo({ top: 0, behavior: 'auto' });
        mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      };
      resetScroll();
      const raf = window.requestAnimationFrame(resetScroll);
      return () => window.cancelAnimationFrame(raf);
    }
    const fadeTimer = window.setTimeout(() => setLoaderFading(true), 2200);
    const doneTimer = window.setTimeout(() => setIsLoading(false), 2800);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [isLoading]);

  useEffect(() => {
    const urls = new Set<string>();
    WORK_PROJECTS.forEach((p) => {
      const src = (p as any).coverUrl || (p as any).coverImage || '';
      if (src) urls.add(getAssetUrl(src));
    });
    guideEntries.forEach((e: any) => {
      const raw = e.coverImage || e.photoUrl || e.cover || e.image;
      if (raw) urls.add(getAssetUrl(raw));
    });
    if (appSettings.aboutCover) urls.add(getAssetUrl(appSettings.aboutCover));
    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [guideEntries, appSettings]);

  useEffect(() => {
    const blockImgContext = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'IMG') {
        e.preventDefault();
      }
    };
    const blockImgDrag = (e: DragEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'IMG') {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', blockImgContext);
    document.addEventListener('dragstart', blockImgDrag);
    return () => {
      document.removeEventListener('contextmenu', blockImgContext);
      document.removeEventListener('dragstart', blockImgDrag);
    };
  }, []);

  const scrollToTop = useCallback(() => {
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    });
  }, []);

  const handleNavigate = useCallback(
    (tab: TabKey) => {
      setMenuOpen(false);
      setSelectedProjectId(null);
      setViewingEntry(null);
      document.body.style.overflow = '';
      if (tab === 'guide') {
        setGuideInitialFilter('all');
      }
      if (tab === 'works') {
        clearWorksSessionState();
        setWorksResetToken((prev) => prev + 1);
      }
      setActiveTab(tab);

      const nextUrl = buildRouteUrl(tab, null, null);
      if (nextUrl !== window.location.href) {
        window.history.pushState({ tab }, '', nextUrl);
      }
      pushedModalRef.current = false;
      scrollToTop();
    },
    [scrollToTop]
  );

  const handleOpenProject = useCallback(
    (projectId: string) => {
      setMenuOpen(false);
      setViewingEntry(null);
      setActiveTab('works');
      setSelectedProjectId(projectId);

      const nextUrl = buildRouteUrl('works', projectId, null);
      if (nextUrl !== window.location.href) {
        window.history.pushState({ tab: 'works', projectId }, '', nextUrl);
        pushedModalRef.current = true;
      }
      scrollToTop();
    },
    [scrollToTop]
  );

  const handleCloseProject = useCallback(() => {
    document.body.style.overflow = '';
    setSelectedProjectId(null);
    if (pushedModalRef.current) {
      pushedModalRef.current = false;
      window.history.back();
    } else {
      const nextUrl = buildRouteUrl('works', null, null);
      window.history.replaceState({ tab: 'works' }, '', nextUrl);
    }
  }, []);

  const handleOpenEntry = useCallback(
    (entry: any) => {
      setMenuOpen(false);
      setSelectedProjectId(null);
      setViewingEntry(entry);

      const entryId = entry?.id !== undefined ? String(entry.id) : null;
      if (entryId) {
        const nextUrl = buildRouteUrl(activeTab, null, entryId);
        if (nextUrl !== window.location.href) {
          window.history.pushState({ tab: activeTab, entryId }, '', nextUrl);
          pushedModalRef.current = true;
        }
      }
    },
    [activeTab]
  );

  const handleCloseEntry = useCallback(() => {
    document.body.style.overflow = '';
    setViewingEntry(null);
    if (pushedModalRef.current) {
      pushedModalRef.current = false;
      window.history.back();
    } else {
      const nextUrl = buildRouteUrl(activeTab, null, null);
      window.history.replaceState({ tab: activeTab }, '', nextUrl);
    }
  }, [activeTab]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <div
      ref={mainScrollRef}
      className="h-[100dvh] overflow-y-auto overflow-x-clip flex flex-col transition-colors duration-300"
      style={{ backgroundColor: 'var(--wf-bg)', color: 'var(--wf-text)' }}
    >
      <style>{`
        img {
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          user-select: none;
          -webkit-user-drag: none;
        }
        @keyframes wfTabEnter {
          0% { opacity: 0; transform: translate3d(0, 10px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .wf-tab-enter {
          animation: wfTabEnter 340ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes wfLoaderSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .wf-loader-spin {
          animation: wfLoaderSpin 1s linear infinite;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {isLoading && (
        <div
          className={`fixed inset-0 z-[120] flex flex-col items-center justify-center transition-opacity duration-[600ms] ${
            loaderFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{
            backgroundColor: 'var(--wf-bg)',
            color: 'var(--wf-text)',
          }}
        >
          <div className="wf-loader-spin">
            <BegoniaIcon className="w-10 h-10" />
          </div>
        </div>
      )}

      <CustomCursor />

      <BackToTopOrb scrollContainerRef={mainScrollRef} />

      <Header
        onOpenMenu={() => setMenuOpen(true)}
        onGoHome={() => handleNavigate('home')}
        title="w. folio"
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <SidebarMenu
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeTab={activeTab}
        onNavigate={handleNavigate}
      />

      <main className="pt-[calc(3.5rem+env(safe-area-inset-top,0px))] flex-1 w-full">
        <div key={activeTab} className="wf-tab-enter">
          {activeTab === 'home' && (
            <HomePage
              guideEntries={guideEntries}
              getAssetUrl={getAssetUrl}
              onNavigate={handleNavigate}
              onOpenProject={handleOpenProject}
              onSelectEntry={handleOpenEntry}
              isLoaderDone={!isLoading}
              footer={<Footer />}
            />
          )}

          {activeTab === 'works' && (
            <WorksPage
              getAssetUrl={getAssetUrl}
              selectedProjectId={selectedProjectId}
              onOpenProject={handleOpenProject}
              onCloseProject={handleCloseProject}
              resetToken={worksResetToken}
              footer={<Footer />}
            />
          )}

          {activeTab === 'guide' && (
            <GuidePage
              entries={guideEntries}
              getAssetUrl={getAssetUrl}
              onSelectEntry={handleOpenEntry}
              initialFilter={guideInitialFilter}
              footer={<Footer />}
            />
          )}

          {activeTab === 'about' && (
            <AboutPage
              appSettings={appSettings}
              getAssetUrl={getAssetUrl}
              renderContentBlocks={renderContentBlocks}
              onNavigate={handleNavigate}
              onOpenProject={handleOpenProject}
              footer={<Footer />}
            />
          )}
        </div>
      </main>

      {viewingEntry && (
        <EntryModal
          viewingEntry={viewingEntry}
          onClose={handleCloseEntry}
          getAssetUrl={getAssetUrl}
          renderContentBlocks={renderContentBlocks}
        />
      )}
    </div>
  );
}

export default App;
