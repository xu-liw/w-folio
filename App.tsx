import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { SidebarMenu } from './components/SidebarMenu';
import { EntryModal } from './components/EntryModal';
import { BegoniaIcon } from './components/Icons';
import { HomePage } from './pages/HomePage';
import { WorksPage } from './pages/WorksPage';
import { GuidePage, GuideFilterType } from './pages/GuidePage';
import { AboutPage } from './pages/AboutPage';
import { WORK_PROJECTS } from './data/works';
import { INITIAL_ENTRIES, INITIAL_SETTINGS } from './data/entries';

type TabKey = 'home' | 'works' | 'guide' | 'about';
type ThemeMode = 'light' | 'dark';

const getInitialTheme = (): ThemeMode => {
  try {
    const saved = localStorage.getItem('wfolio_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
  }
  return 'light';
};

const getAssetUrl = (path: string): string => {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '');
  return `${import.meta.env.BASE_URL}${clean}`;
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
    if (block?.type === 'image' && (block.url || block.src)) {
      return (
        <div key={index} className="my-4 overflow-hidden select-none">
          <img
            src={getAssetUrl(block.url || block.src)}
            alt={block.caption || block.alt || ''}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            className="w-full h-auto object-cover select-none"
          />
          {block.caption && (
            <p
              className="text-xs mt-1.5"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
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
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('wfolio_theme', theme);
    } catch {
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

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

  const initialRoute = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const rawTab = (params.get('tab') || 'home').toLowerCase();
    const skipIntro = params.get('skip') === '1';
    const projectId = params.get('project');
    const entryId = params.get('entry');

    let tab: TabKey = 'home';
    let guideFilter: GuideFilterType = 'all';

    if (rawTab === 'works') tab = 'works';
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
  }, []);

  const [activeTab, setActiveTab] = useState<TabKey>(initialRoute.tab);
  const [guideInitialFilter, setGuideInitialFilter] = useState<GuideFilterType>(
    initialRoute.guideFilter
  );
  const [initialProjectId, setInitialProjectId] = useState<string | null>(
    initialRoute.projectId
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewingEntry, setViewingEntry] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(!initialRoute.skipIntro);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialRoute.entryId) {
      const found = guideEntries.find(
        (e: any) => String(e.id) === String(initialRoute.entryId)
      );
      if (found) setViewingEntry(found);
    }
  }, [initialRoute.entryId, guideEntries]);

  useEffect(() => {
    if (isLoading) {
      const timer = window.setTimeout(() => setIsLoading(false), 4000);
      return () => window.clearTimeout(timer);
    }
  }, [isLoading]);

  useEffect(() => {
    const urls = new Set<string>();
    WORK_PROJECTS.forEach((p) => {
      if (p.coverUrl) urls.add(getAssetUrl(p.coverUrl));
      (p.artifacts || []).forEach((a) => {
        if (a.imageUrl) urls.add(getAssetUrl(a.imageUrl));
      });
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
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  }, []);

  const handleNavigate = useCallback(
    (tab: TabKey) => {
      setActiveTab(tab);
      if (tab !== 'works') {
        setInitialProjectId(null);
      }
      if (tab === 'guide') {
        setGuideInitialFilter('all');
      }
      setMenuOpen(false);
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      url.searchParams.delete('project');
      url.searchParams.delete('entry');
      window.history.replaceState({}, '', url.toString());
      scrollToTop();
    },
    [scrollToTop]
  );

  const handleOpenProject = useCallback(
    (projectId: string) => {
      setInitialProjectId(projectId);
      setActiveTab('works');
      scrollToTop();
    },
    [scrollToTop]
  );

  return (
    <div
      ref={scrollContainerRef}
      className="h-[100dvh] w-full overflow-y-auto overflow-x-hidden flex flex-col transition-colors duration-300"
      style={{
        backgroundColor: 'var(--wf-bg)',
        color: 'var(--wf-text)',
      }}
    >
      <style>{`
        img {
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          user-select: none;
          -webkit-user-drag: none;
        }
        @keyframes wfTabEnter {
          0% {
            opacity: 0;
            transform: translate3d(0, 10px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes wfLoaderSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .wf-tab-enter {
          animation: wfTabEnter 340ms cubic-bezier(0.22, 1, 0.36, 1) both;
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
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden select-none"
          style={{
            backgroundColor: '#000046',
            backgroundImage:
              'radial-gradient(circle at 50% 48%, rgba(28, 38, 128, 0.36) 0%, rgba(0, 0, 56, 0) 62%)',
          }}
        >
          <div className="bg-noise" aria-hidden="true" />
          <div className="relative z-10 flex flex-col items-center text-center px-6">
            <BegoniaIcon className="w-8 h-8 text-white/95 mb-6 wf-loader-spin" />
            <p className="font-serif text-lg tracking-[0.2em] text-[#f8f8f6]/90">
              w. folio
            </p>
          </div>
        </div>
      )}

      <Header
        onOpenMenu={() => setMenuOpen(true)}
        onGoHome={() => handleNavigate('home')}
        theme={theme}
        onToggleTheme={toggleTheme}
        title="w. folio"
      />

      <SidebarMenu
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeTab={activeTab}
        onNavigate={handleNavigate}
      />

      <main
        className="flex-1 w-full"
        style={{ paddingTop: 'calc(3.5rem + env(safe-area-inset-top, 0px))' }}
      >
        <div key={activeTab} className="wf-tab-enter">
          {activeTab === 'home' && (
            <HomePage
              guideEntries={guideEntries}
              getAssetUrl={getAssetUrl}
              onNavigate={handleNavigate}
              onOpenProject={handleOpenProject}
              onSelectEntry={setViewingEntry}
              footer={<Footer />}
            />
          )}

          {activeTab === 'works' && (
            <WorksPage
              getAssetUrl={getAssetUrl}
              initialProjectId={initialProjectId}
              footer={<Footer />}
            />
          )}

          {activeTab === 'guide' && (
            <GuidePage
              entries={guideEntries}
              getAssetUrl={getAssetUrl}
              onSelectEntry={setViewingEntry}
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
              footer={<Footer />}
            />
          )}
        </div>
      </main>

      {viewingEntry && (
        <EntryModal
          viewingEntry={viewingEntry}
          onClose={() => setViewingEntry(null)}
          getAssetUrl={getAssetUrl}
          renderContentBlocks={renderContentBlocks}
        />
      )}
    </div>
  );
}

export default App;
