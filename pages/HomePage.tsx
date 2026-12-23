import React, { useMemo, useState } from 'react';
import { WORK_PROJECTS, WorkProject } from '../data/works';
import WorksSphere from '../components/WorksSphere';
import { MagnifyingGlassIcon } from '../components/Icons';

type TabKey = 'home' | 'works' | 'guide' | 'about';

interface HomePageProps {
  guideEntries: any[];
  getAssetUrl: (path: string) => string;
  onNavigate: (tab: TabKey) => void;
  onOpenProject: (projectId: string) => void;
  onSelectEntry: (entry: any) => void;
  footer?: React.ReactNode;
}

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: 'home' },
  { key: 'works', label: 'works' },
  { key: 'guide', label: 'guide' },
  { key: 'about', label: 'about' },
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

const shuffleArray = <T,>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const HomePage: React.FC<HomePageProps> = ({
  guideEntries,
  getAssetUrl,
  onNavigate,
  onOpenProject,
  onSelectEntry,
  footer,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [worksPaused, setWorksPaused] = useState(false);
  const [guidePaused, setGuidePaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const workMediaItems = useMemo(() => {
    const list: Array<{
      id: string;
      src: string;
      title: string;
      subtitle: string;
      projectId: string;
    }> = [];

    WORK_PROJECTS.forEach((project: WorkProject) => {
      if (project.coverUrl) {
        const coverSrc = getAssetUrl(project.coverUrl);
        if (!isPlaceholderImage(coverSrc)) {
          list.push({
            id: `work-${project.id}-cover`,
            src: coverSrc,
            title: project.name,
            subtitle: project.zhTitle || 'works',
            projectId: project.id,
          });
        }
      }

      (project.artifacts || []).forEach((artifact) => {
        if (!artifact.category || !artifact.imageUrl) return;
        const artSrc = getAssetUrl(artifact.imageUrl);
        if (isPlaceholderImage(artSrc)) return;
        list.push({
          id: `work-${project.id}-art-${artifact.id}`,
          src: artSrc,
          title: project.name,
          subtitle: artifact.title || project.zhTitle || '',
          projectId: project.id,
        });
      });
    });

    return list;
  }, [getAssetUrl]);

  const realGuideEntries = useMemo(() => {
    return guideEntries.filter((entry) => {
      if (String(entry.status || '').toLowerCase() === 'coming_soon') return false;
      const raw = entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
      const src = raw ? getAssetUrl(raw) : '';
      return !isPlaceholderImage(src);
    });
  }, [guideEntries, getAssetUrl]);

  const sphereItems = useMemo(() => {
    const pool: Array<{
      id: string;
      src: string;
      title: string;
      subtitle: string;
      onClick: () => void;
    }> = [];

    workMediaItems.forEach((item) => {
      pool.push({
        id: item.id,
        src: item.src,
        title: item.title,
        subtitle: item.subtitle,
        onClick: () => onOpenProject(item.projectId),
      });
    });

    realGuideEntries.forEach((entry, idx) => {
      const raw = entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
      pool.push({
        id: `guide-${entry.id || idx}`,
        src: getAssetUrl(raw),
        title: entry.name || entry.title || '',
        subtitle: entry.country || 'guide',
        onClick: () => onSelectEntry(entry),
      });
    });

    return shuffleArray(pool).slice(0, 10);
  }, [workMediaItems, realGuideEntries, getAssetUrl, onOpenProject, onSelectEntry]);

  const worksMarquee = useMemo(() => {
    const visible = workMediaItems.filter((item) => !failedImages[item.id]);
    if (visible.length === 0) return [];
    const base =
      visible.length < 4
        ? [...visible, ...visible, ...visible, ...visible]
        : visible;
    return [...base, ...base];
  }, [workMediaItems, failedImages]);

  const guideMarquee = useMemo(() => {
    const visible = realGuideEntries.filter(
      (entry) => !failedImages[`guide-m-${entry.id}`]
    );
    if (visible.length === 0) return [];
    const base =
      visible.length < 4
        ? [...visible, ...visible, ...visible]
        : visible;
    return [...base, ...base];
  }, [realGuideEntries, failedImages]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { works: [] as WorkProject[], guide: [] as any[] };

    const works = WORK_PROJECTS.filter((project) => {
      const text = [
        project.name,
        project.zhTitle,
        project.summary,
        project.myRole,
        project.date,
        project.categories.join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });

    const guide = guideEntries.filter((entry) => {
      const text = [
        entry.name,
        entry.title,
        entry.country,
        entry.city,
        entry.address,
        entry.cuisine,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });

    return { works, guide };
  }, [searchQuery, guideEntries]);

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="bg-[#f8f8f6] overflow-x-clip">
      <style>{`
        @keyframes wfMarqueeLeft {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes wfMarqueeRight {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        .wf-marquee-left {
          animation: wfMarqueeLeft 28s linear infinite;
        }
        .wf-marquee-right {
          animation: wfMarqueeRight 34s linear infinite;
        }
      `}</style>

      <section className="min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl mx-auto px-5 sm:px-8 pt-8 md:pt-0 pb-8 flex flex-col justify-between md:grid md:grid-cols-[minmax(280px,380px)_1fr] md:items-center md:gap-12">
        <div className="w-full max-w-md mx-auto md:mx-0">
          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-[#000053] text-center md:text-left tracking-tight mb-6">
            w. folio
          </h1>

          <div className="relative border-b border-stone-300/90 focus-within:border-[#000053] transition-colors mb-6">
            <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="search works & guide..."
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

          <nav
            aria-label="Primary sections"
            className="w-full grid grid-cols-4 gap-2 text-center md:flex md:items-center md:justify-start md:gap-7 md:text-left"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className={`text-xs tracking-[0.14em] uppercase py-1 transition-colors focus:outline-none ${
                  item.key === 'home'
                    ? 'text-[#000053] underline underline-offset-8 decoration-[#000053]'
                    : 'text-stone-400 hover:text-[#000053]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {isSearching && (
            <div className="mt-8 space-y-6 max-h-[50dvh] overflow-y-auto pr-1">
              {searchResults.works.length === 0 && searchResults.guide.length === 0 ? (
                <p className="text-xs tracking-[0.22em] uppercase text-stone-400 py-4">
                  COMING SOON
                </p>
              ) : (
                <>
                  {searchResults.works.length > 0 && (
                    <div>
                      <p className="text-[11px] tracking-[0.18em] uppercase text-stone-400 mb-2">
                        works
                      </p>
                      <div className="divide-y divide-stone-200/80">
                        {searchResults.works.map((project) => (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            className="w-full py-2.5 flex items-center justify-between gap-4 text-left hover:opacity-70 transition-opacity"
                          >
                            <div className="min-w-0">
                              <p className="font-serif text-sm text-[#000053] truncate">
                                {project.name}
                              </p>
                              {project.zhTitle && (
                                <p className="text-xs text-stone-500 truncate">
                                  {project.zhTitle}
                                </p>
                              )}
                            </div>
                            <span className="text-[11px] text-stone-400 shrink-0">
                              {project.date || '→'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.guide.length > 0 && (
                    <div>
                      <p className="text-[11px] tracking-[0.18em] uppercase text-stone-400 mb-2">
                        guide
                      </p>
                      <div className="divide-y divide-stone-200/80">
                        {searchResults.guide.map((entry, idx) => (
                          <button
                            key={entry.id || idx}
                            type="button"
                            onClick={() => onSelectEntry(entry)}
                            className="w-full py-2.5 flex items-center justify-between gap-4 text-left hover:opacity-70 transition-opacity"
                          >
                            <span className="font-serif text-sm text-[#000053] truncate">
                              {entry.name || entry.title}
                            </span>
                            <span className="text-[11px] text-stone-400 shrink-0">
                              {entry.country || '→'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className={`flex-1 flex flex-col justify-center mt-4 md:mt-0 ${isSearching ? 'hidden md:flex' : ''}`}>
          {sphereItems.length > 0 ? (
            <WorksSphere items={sphereItems} />
          ) : (
            <div className="py-20 text-center">
              <p className="text-xs tracking-[0.26em] uppercase text-stone-400">
                COMING SOON
              </p>
            </div>
          )}
        </div>
      </section>

      {!isSearching && (worksMarquee.length > 0 || guideMarquee.length > 0) && (
        <div className="pt-8 pb-16 space-y-14 sm:space-y-18">
          {worksMarquee.length > 0 && (
            <section className="space-y-5">
              <div className="max-w-6xl mx-auto px-5 sm:px-8 flex items-baseline justify-between">
                <h2 className="font-serif text-2xl sm:text-3xl text-[#000053]">works</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('works')}
                  className="text-xs tracking-[0.16em] uppercase text-stone-500 hover:text-[#000053] transition-colors"
                >
                  more →
                </button>
              </div>

              <div
                className="overflow-hidden w-full cursor-pointer"
                onClick={() => setWorksPaused((prev) => !prev)}
                onMouseEnter={() => setWorksPaused(true)}
                onMouseLeave={() => setWorksPaused(false)}
              >
                <div
                  className="flex w-max gap-3 sm:gap-4 px-2 wf-marquee-left"
                  style={{ animationPlayState: worksPaused ? 'paused' : 'running' }}
                >
                  {worksMarquee.map((item, idx) => (
                    <button
                      key={`${item.id}-${idx}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setWorksPaused(true);
                        onOpenProject(item.projectId);
                      }}
                      aria-label={item.title}
                      className="w-36 sm:w-48 h-24 sm:h-32 shrink-0 overflow-hidden bg-stone-200/60 focus:outline-none select-none"
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        draggable={false}
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        className="w-full h-full object-cover hover:scale-[1.04] transition-transform duration-500 select-none"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {guideMarquee.length > 0 && (
            <section className="space-y-5">
              <div className="max-w-6xl mx-auto px-5 sm:px-8 flex items-baseline justify-between">
                <h2 className="font-serif text-2xl sm:text-3xl text-[#000053]">guide</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('guide')}
                  className="text-xs tracking-[0.16em] uppercase text-stone-500 hover:text-[#000053] transition-colors"
                >
                  more →
                </button>
              </div>

              <div
                className="overflow-hidden w-full cursor-pointer"
                onClick={() => setGuidePaused((prev) => !prev)}
                onMouseEnter={() => setGuidePaused(true)}
                onMouseLeave={() => setGuidePaused(false)}
              >
                <div
                  className="flex w-max gap-3 sm:gap-4 px-2 wf-marquee-right"
                  style={{ animationPlayState: guidePaused ? 'paused' : 'running' }}
                >
                  {guideMarquee.map((entry, idx) => {
                    const raw =
                      entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
                    return (
                      <button
                        key={`${entry.id || 'g'}-${idx}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setGuidePaused(true);
                          onSelectEntry(entry);
                        }}
                        aria-label={entry.name || entry.title || 'guide entry'}
                        className="w-36 sm:w-48 h-24 sm:h-32 shrink-0 overflow-hidden bg-stone-200/60 focus:outline-none select-none"
                      >
                        <img
                          src={getAssetUrl(raw)}
                          alt={entry.name || entry.title || ''}
                          draggable={false}
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [`guide-m-${entry.id}`]: true,
                            }))
                          }
                          onContextMenu={(e) => e.preventDefault()}
                          onDragStart={(e) => e.preventDefault()}
                          className="w-full h-full object-cover hover:scale-[1.04] transition-transform duration-500 select-none"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {footer}
    </div>
  );
};

export default HomePage;
