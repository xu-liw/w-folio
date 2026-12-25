import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  isLoaderDone?: boolean;
  footer?: React.ReactNode;
}

interface WorkMarqueeItem {
  id: string;
  projectId: string;
  src: string;
  label: string;
}

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: 'home' },
  { key: 'works', label: 'works' },
  { key: 'guide', label: 'guide' },
  { key: 'about', label: 'about' },
];

const DRAG_THRESHOLD = 8;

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

const buildMarqueeTrack = <T,>(items: T[], minHalfCount = 12): T[] => {
  if (items.length === 0) return [];
  const base: T[] = [];
  while (base.length < minHalfCount) {
    base.push(...items);
  }
  return [...base, ...base];
};

const getProjectCover = (project: WorkProject): string =>
  (project as any).coverUrl || (project as any).coverImage || '';

const getArtifactImage = (artifact: any): string =>
  artifact?.imageUrl || artifact?.image || '';

const getProjectRole = (project: WorkProject): string =>
  (project as any).myRole || (project as any).role || '';

const getPrimaryTitle = (project: WorkProject): string =>
  project.zhTitle || project.name;

const getSecondaryTitle = (project: WorkProject): string =>
  project.zhTitle ? project.name : '';

interface MarqueeRowProps<T> {
  items: T[];
  direction: 'left' | 'right';
  speedPxPerSec: number;
  preserveAspect?: boolean;
  renderKey: (item: T, index: number) => string;
  renderImageSrc: (item: T) => string;
  renderLabel: (item: T) => string;
  onSelect: (item: T) => void;
  onImageError?: (item: T) => void;
}

function DraggableMarqueeRow<T>({
  items,
  direction,
  speedPxPerSec,
  preserveAspect = false,
  renderKey,
  renderImageSrc,
  renderLabel,
  onSelect,
  onImageError,
}: MarqueeRowProps<T>) {
  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const hoveredRef = useRef(false);
  const lastTriggerRef = useRef(0);
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    pressedItem: null as T | null,
  });

  const triggerSelect = (item: T | null) => {
    if (!item) return;
    const now = performance.now();
    if (now - lastTriggerRef.current < 260) return;
    lastTriggerRef.current = now;
    onSelect(item);
  };

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTime) / 1000;
      lastTime = now;

      const track = trackRef.current;
      if (track) {
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          if (!dragRef.current.active && !hoveredRef.current) {
            const delta = speedPxPerSec * dt;
            offsetRef.current += direction === 'left' ? -delta : delta;
          }

          while (offsetRef.current <= -halfWidth) {
            offsetRef.current += halfWidth;
          }
          while (offsetRef.current > 0) {
            offsetRef.current -= halfWidth;
          }

          track.style.transform = `translate3d(${offsetRef.current.toFixed(2)}px, 0, 0)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [direction, speedPxPerSec, items.length]);

  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || e.pointerId !== drag.pointerId) return;

      const dx = e.clientX - drag.lastX;
      drag.lastX = e.clientX;

      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (dist > DRAG_THRESHOLD) {
        drag.moved = true;
      }

      if (drag.moved) {
        offsetRef.current += dx;
      }
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || e.pointerId !== drag.pointerId) return;

      const wasMoved = drag.moved;
      const pressedItem = drag.pressedItem;

      drag.active = false;
      drag.pointerId = -1;
      drag.pressedItem = null;

      if (!wasMoved && pressedItem) {
        triggerSelect(pressedItem);
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, []);

  return (
    <div
      className="overflow-hidden w-full cursor-grab active:cursor-grabbing touch-pan-y select-none"
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
      onPointerDown={(e) => {
        dragRef.current.active = true;
        dragRef.current.moved = false;
        dragRef.current.pointerId = e.pointerId;
        dragRef.current.startX = e.clientX;
        dragRef.current.startY = e.clientY;
        dragRef.current.lastX = e.clientX;
        dragRef.current.pressedItem = null;
      }}
    >
      <div
        ref={trackRef}
        className="flex items-center w-max gap-3 sm:gap-4 px-2 will-change-transform"
      >
        {items.map((item, idx) => (
          <button
            key={renderKey(item, idx)}
            type="button"
            aria-label={renderLabel(item)}
            onPointerDown={(e) => {
              dragRef.current.active = true;
              dragRef.current.moved = false;
              dragRef.current.pointerId = e.pointerId;
              dragRef.current.startX = e.clientX;
              dragRef.current.startY = e.clientY;
              dragRef.current.lastX = e.clientX;
              dragRef.current.pressedItem = item;
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (dragRef.current.moved) return;
              triggerSelect(item);
            }}
            className={
              preserveAspect
                ? 'h-28 sm:h-40 w-auto shrink-0 overflow-hidden cursor-pointer focus:outline-none select-none flex items-center justify-center'
                : 'w-36 sm:w-48 h-24 sm:h-32 shrink-0 overflow-hidden cursor-pointer focus:outline-none select-none'
            }
            style={{ backgroundColor: 'var(--wf-surface)' }}
          >
            <img
              src={renderImageSrc(item)}
              alt={renderLabel(item)}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              onError={() => onImageError?.(item)}
              className={
                preserveAspect
                  ? 'h-full w-auto max-w-none object-contain hover:scale-[1.04] transition-transform duration-500 select-none pointer-events-none block'
                  : 'w-full h-full object-cover hover:scale-[1.04] transition-transform duration-500 select-none pointer-events-none'
              }
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export const HomePage: React.FC<HomePageProps> = ({
  guideEntries,
  getAssetUrl,
  onNavigate,
  onOpenProject,
  onSelectEntry,
  isLoaderDone = true,
  footer,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showTagline, setShowTagline] = useState(false);
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isLoaderDone) return;
    setShowTagline(false);
    const enterTimer = window.setTimeout(() => {
      setShowTagline(true);
    }, 2000);
    const exitTimer = window.setTimeout(() => {
      setShowTagline(false);
    }, 5000);
    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(exitTimer);
    };
  }, [isLoaderDone]);

  useEffect(() => {
    const scroller = rootRef.current?.closest('.overflow-y-auto') || window;
    const getScrollTop = () =>
      scroller instanceof Window ? window.scrollY : scroller.scrollTop;
    const onScroll = () => setShowMobileSearch(getScrollTop() > 48);
    onScroll();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, []);

  const candidateUrls = useMemo(() => {
    const urls = new Set<string>();
    WORK_PROJECTS.forEach((project) => {
      const cover = getAssetUrl(getProjectCover(project));
      if (!isPlaceholderImage(cover)) urls.add(cover);
      (project.artifacts || []).forEach((artifact) => {
        if (artifact.featured !== true) return;
        const artSrc = getAssetUrl(getArtifactImage(artifact));
        if (!isPlaceholderImage(artSrc)) urls.add(artSrc);
      });
    });
    guideEntries.forEach((entry) => {
      if (entry.featured !== true) return;
      if (String(entry.status || '').toLowerCase() === 'coming_soon') return;
      const raw = entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
      const src = raw ? getAssetUrl(raw) : '';
      if (!isPlaceholderImage(src)) urls.add(src);
    });
    return Array.from(urls);
  }, [guideEntries, getAssetUrl]);

  useEffect(() => {
    let active = true;
    candidateUrls.forEach((src) => {
      if (loadedUrls[src] || brokenUrls[src]) return;
      const img = new Image();
      img.onload = () => {
        if (!active) return;
        setLoadedUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
      };
      img.onerror = () => {
        if (!active) return;
        setBrokenUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
      };
      img.src = src;
    });
    return () => {
      active = false;
    };
  }, [candidateUrls, loadedUrls, brokenUrls]);

  const markBrokenUrl = (src: string) => {
    if (!src) return;
    setBrokenUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const realWorkItems = useMemo(() => {
    const items: WorkMarqueeItem[] = [];
    WORK_PROJECTS.forEach((project: WorkProject) => {
      const coverSrc = getAssetUrl(getProjectCover(project));
      if (!isPlaceholderImage(coverSrc) && loadedUrls[coverSrc] && !brokenUrls[coverSrc]) {
        items.push({
          id: `work-${project.id}`,
          projectId: project.id,
          src: coverSrc,
          label: getPrimaryTitle(project),
        });
      }

      (project.artifacts || []).forEach((artifact, idx) => {
        if (artifact.featured !== true) return;
        const artSrc = getAssetUrl(getArtifactImage(artifact));
        if (!isPlaceholderImage(artSrc) && loadedUrls[artSrc] && !brokenUrls[artSrc]) {
          items.push({
            id: `work-${project.id}-art-${artifact.id || idx}`,
            projectId: project.id,
            src: artSrc,
            label: artifact.title
              ? `${getPrimaryTitle(project)} - ${artifact.title}`
              : getPrimaryTitle(project),
          });
        }
      });
    });
    return items;
  }, [getAssetUrl, loadedUrls, brokenUrls]);

  const realGuideEntries = useMemo(() => {
    return guideEntries.filter((entry) => {
      if (entry.featured !== true) return false;
      if (String(entry.status || '').toLowerCase() === 'coming_soon') return false;
      const raw = entry.coverImage || entry.photoUrl || entry.cover || entry.image || '';
      const src = raw ? getAssetUrl(raw) : '';
      return !isPlaceholderImage(src) && Boolean(loadedUrls[src]) && !brokenUrls[src];
    });
  }, [guideEntries, getAssetUrl, loadedUrls, brokenUrls]);

  const sphereItems = useMemo(() => {
    const pool: Array<{
      id: string;
      src: string;
      title: string;
      subtitle: string;
      onClick: () => void;
    }> = [];

    WORK_PROJECTS.forEach((project: WorkProject) => {
      const coverSrc = getAssetUrl(getProjectCover(project));
      if (!isPlaceholderImage(coverSrc) && loadedUrls[coverSrc] && !brokenUrls[coverSrc]) {
        pool.push({
          id: `work-${project.id}`,
          src: coverSrc,
          title: getPrimaryTitle(project),
          subtitle: getSecondaryTitle(project) || 'works',
          onClick: () => onOpenProject(project.id),
        });
      }

      (project.artifacts || []).forEach((artifact, idx) => {
        if (artifact.featured !== true) return;
        const artSrc = getAssetUrl(getArtifactImage(artifact));
        if (!isPlaceholderImage(artSrc) && loadedUrls[artSrc] && !brokenUrls[artSrc]) {
          pool.push({
            id: `work-${project.id}-art-${artifact.id || idx}`,
            src: artSrc,
            title: getPrimaryTitle(project),
            subtitle: artifact.title || getSecondaryTitle(project),
            onClick: () => onOpenProject(project.id),
          });
        }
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

    return shuffleArray(pool).slice(0, 15);
  }, [realGuideEntries, getAssetUrl, loadedUrls, brokenUrls, onOpenProject, onSelectEntry]);

  const worksMarquee = useMemo(
    () => buildMarqueeTrack(shuffleArray(realWorkItems), 12),
    [realWorkItems]
  );

  const guideMarquee = useMemo(
    () => buildMarqueeTrack(shuffleArray(realGuideEntries), 12),
    [realGuideEntries]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { works: [] as WorkProject[], guide: [] as any[] };

    const works = WORK_PROJECTS.filter((project) => {
      const text = [
        project.name,
        project.zhTitle,
        project.summary,
        getProjectRole(project),
        project.medium || '',
        project.date,
        (project.categories || []).join(' '),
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
        entry.review,
        entry.summary,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });

    return { works, guide };
  }, [searchQuery, guideEntries]);

  const isSearching = searchQuery.trim().length > 0;
  const showAnimatedPlaceholder = !searchQuery && !searchFocused;

  return (
    <div
      ref={rootRef}
      className="overflow-x-clip transition-colors duration-300"
      style={{ backgroundColor: 'var(--wf-bg)' }}
    >
      <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 md:pt-12 pb-8 flex flex-col justify-start md:min-h-[calc(100dvh-3.5rem)] md:flex-row md:items-center md:justify-between gap-6 md:gap-12">
        <div className="wf-card-in w-full md:w-[380px] lg:w-[420px] shrink-0 mx-auto md:mx-0">
          <h1
            className="hidden md:block font-serif text-5xl lg:text-6xl tracking-tight mb-7"
            style={{ color: 'var(--wf-text)' }}
          >
            w. folio
          </h1>

          <nav
            aria-label="Primary sections"
            className="w-full grid grid-cols-4 md:flex md:items-center md:gap-7 gap-2 text-center md:text-left mb-5"
          >
            {NAV_ITEMS.map((item) => {
              const active = item.key === 'home';
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigate(item.key)}
                  className="text-xs tracking-[0.14em] uppercase py-1.5 hover:opacity-75 focus:outline-none"
                  style={{
                    color: active ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                  }}
                >
                  <span className="inline-block">
                    {item.label}
                    <span
                      className="block h-px w-full mt-1 origin-left transition-transform duration-300 ease-out"
                      style={{
                        backgroundColor: 'var(--wf-text)',
                        transform: active ? 'scaleX(1)' : 'scaleX(0)',
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </nav>

          <div
            className="hidden md:block relative border-b transition-colors duration-200"
            style={{
              borderColor: searchFocused ? 'var(--wf-border-strong)' : 'var(--wf-border)',
            }}
          >
            <span
              className="absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none flex items-center"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
              <MagnifyingGlassIcon className="w-4 h-4" />
            </span>

            {showAnimatedPlaceholder && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-7 right-8 overflow-hidden flex items-center"
              >
                <span
                  className={`absolute inset-x-0 truncate text-sm transition-all duration-500 ease-out ${
                    showTagline
                      ? 'opacity-0 -translate-y-2'
                      : 'opacity-100 translate-y-0'
                  }`}
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  search works &amp; guide
                </span>
                <span
                  className={`absolute inset-x-0 truncate text-xs tracking-[0.14em] transition-all duration-500 ease-out ${
                    showTagline
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-2'
                  }`}
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  design &amp; notes by LIWEI
                </span>
              </div>
            )}

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder={searchFocused ? 'search works & guide' : ''}
              className="w-full bg-transparent pl-7 pr-8 py-2 text-sm focus:outline-none"
              style={{ color: 'var(--wf-text)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 -translate-y-1/2 px-2 py-1 text-sm hover:opacity-70"
                style={{ color: 'var(--wf-text-subtle)' }}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col justify-center">
          {isSearching ? (
            <div
              key={searchQuery.trim()}
              className="wf-card-in max-w-xl w-full mx-auto md:ml-auto md:mr-0 py-4 space-y-8"
            >
              {searchResults.works.length === 0 && searchResults.guide.length === 0 ? (
                <p
                  className="text-center text-xs tracking-[0.24em] uppercase py-12"
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  COMING SOON
                </p>
              ) : (
                <>
                  {searchResults.works.length > 0 && (
                    <div>
                      <p
                        className="text-[11px] tracking-[0.18em] uppercase mb-3"
                        style={{ color: 'var(--wf-text-subtle)' }}
                      >
                        works
                      </p>
                      <div
                        className="divide-y"
                        style={{ borderColor: 'var(--wf-border)' }}
                      >
                        {searchResults.works.map((project, idx) => (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            style={{
                              borderColor: 'var(--wf-border)',
                              animationDelay: `${Math.min(idx * 30, 210)}ms`,
                            }}
                            className="wf-card-in w-full py-3 flex items-center justify-between gap-4 text-left hover:opacity-70 focus:outline-none"
                          >
                            <div className="min-w-0">
                              <p
                                className="font-serif text-sm truncate"
                                style={{ color: 'var(--wf-text)' }}
                              >
                                {getPrimaryTitle(project)}
                              </p>
                              {getSecondaryTitle(project) && (
                                <p
                                  className="text-xs truncate mt-0.5"
                                  style={{ color: 'var(--wf-text-muted)' }}
                                >
                                  {getSecondaryTitle(project)}
                                </p>
                              )}
                            </div>
                            <span
                              className="text-[11px] shrink-0"
                              style={{ color: 'var(--wf-text-subtle)' }}
                            >
                              {project.date || '→'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.guide.length > 0 && (
                    <div>
                      <p
                        className="text-[11px] tracking-[0.18em] uppercase mb-3"
                        style={{ color: 'var(--wf-text-subtle)' }}
                      >
                        guide
                      </p>
                      <div
                        className="divide-y"
                        style={{ borderColor: 'var(--wf-border)' }}
                      >
                        {searchResults.guide.map((entry, idx) => (
                          <button
                            key={entry.id || idx}
                            type="button"
                            onClick={() => onSelectEntry(entry)}
                            style={{
                              borderColor: 'var(--wf-border)',
                              animationDelay: `${Math.min(idx * 30, 210)}ms`,
                            }}
                            className="wf-card-in w-full py-3 flex items-center justify-between gap-4 text-left hover:opacity-70 focus:outline-none"
                          >
                            <span
                              className="font-serif text-sm truncate"
                              style={{ color: 'var(--wf-text)' }}
                            >
                              {entry.name || entry.title}
                            </span>
                            <span
                              className="text-[11px] shrink-0"
                              style={{ color: 'var(--wf-text-subtle)' }}
                            >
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
          ) : sphereItems.length > 0 ? (
            <div className="wf-card-in">
              <WorksSphere items={sphereItems} size="hero" />
            </div>
          ) : (
            <div className="wf-card-in py-20 text-center">
              <p
                className="text-xs tracking-[0.26em] uppercase"
                style={{ color: 'var(--wf-text-subtle)' }}
              >
                COMING SOON
              </p>
            </div>
          )}
        </div>
      </section>

      {!isSearching && (
        <div className="wf-card-in pt-8 pb-16 space-y-16 sm:space-y-20">
          {worksMarquee.length > 0 && (
            <section className="space-y-5">
              <div className="max-w-6xl mx-auto px-5 sm:px-8 flex items-baseline justify-between">
                <h2
                  className="font-serif text-2xl sm:text-3xl"
                  style={{ color: 'var(--wf-text)' }}
                >
                  works
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('works')}
                  className="text-xs tracking-[0.16em] uppercase hover:opacity-70 focus:outline-none"
                  style={{ color: 'var(--wf-text-muted)' }}
                >
                  more →
                </button>
              </div>

              <DraggableMarqueeRow
                items={worksMarquee}
                direction="left"
                speedPxPerSec={34}
                preserveAspect
                renderKey={(item, idx) => `${item.id}-${idx}`}
                renderImageSrc={(item) => item.src}
                renderLabel={(item) => item.label}
                onSelect={(item) => onOpenProject(item.projectId)}
                onImageError={(item) => markBrokenUrl(item.src)}
              />
            </section>
          )}

          {guideMarquee.length > 0 && (
            <section className="space-y-5">
              <div className="max-w-6xl mx-auto px-5 sm:px-8 flex items-baseline justify-between">
                <h2
                  className="font-serif text-2xl sm:text-3xl"
                  style={{ color: 'var(--wf-text)' }}
                >
                  guide
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('guide')}
                  className="text-xs tracking-[0.16em] uppercase hover:opacity-70 focus:outline-none"
                  style={{ color: 'var(--wf-text-muted)' }}
                >
                  more →
                </button>
              </div>

              <DraggableMarqueeRow
                items={guideMarquee}
                direction="right"
                speedPxPerSec={32}
                renderKey={(entry, idx) => `${entry.id || 'g'}-${idx}`}
                renderImageSrc={(entry) =>
                  getAssetUrl(entry.coverImage || entry.photoUrl || entry.cover || entry.image || '')
                }
                renderLabel={(entry) => entry.name || entry.title || 'guide entry'}
                onSelect={(entry) => onSelectEntry(entry)}
                onImageError={(entry) =>
                  markBrokenUrl(
                    getAssetUrl(entry.coverImage || entry.photoUrl || entry.cover || entry.image || '')
                  )
                }
              />
            </section>
          )}
        </div>
      )}

      <div className="flex items-center justify-center gap-7 pt-4 pb-2">
        <a
          href="https://www.youtube.com/@liwei180"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="YouTube"
          className="hover:opacity-65"
          style={{ color: 'var(--wf-text)' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-5 h-5"
          >
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
          </svg>
        </a>

        <a
          href="https://www.instagram.com/xu_liw/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          className="hover:opacity-65"
          style={{ color: 'var(--wf-text)' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-[18px] h-[18px]"
          >
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069Zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
          </svg>
        </a>

        <a
          href="https://maps.app.goo.gl/RrxFB5mu65kwqmY68"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Google Maps"
          className="hover:opacity-65"
          style={{ color: 'var(--wf-text)' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.7}
            stroke="currentColor"
            className="w-5 h-5"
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
        </a>

        <a
          href="mailto:willy2005109@gmail.com"
          aria-label="Email"
          className="hover:opacity-65"
          style={{ color: 'var(--wf-text)' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.7}
            stroke="currentColor"
            className="w-5 h-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
            />
          </svg>
        </a>
      </div>

      {footer}

      {typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`md:hidden fixed top-[calc(3.5rem+env(safe-area-inset-top,0px))] inset-x-0 z-30 px-5 py-2.5 backdrop-blur-md border-b transition-all duration-300 ${
              showMobileSearch || searchQuery.trim().length > 0 || searchFocused
                ? 'translate-y-0 opacity-100 pointer-events-auto'
                : '-translate-y-full opacity-0 pointer-events-none'
            }`}
            style={{
              backgroundColor: 'var(--wf-header-bg)',
              borderColor: 'var(--wf-border)',
            }}
          >
            <div className="relative border-b" style={{ borderColor: 'var(--wf-border)' }}>
              <span
                className="absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none flex items-center"
                style={{ color: 'var(--wf-text-subtle)' }}
              >
                <MagnifyingGlassIcon className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="search works & guide"
                className="w-full bg-transparent pl-7 pr-8 py-1.5 text-sm focus:outline-none"
                style={{ color: 'var(--wf-text)' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-0 top-1/2 -translate-y-1/2 px-2 py-1 text-sm hover:opacity-70"
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  ×
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default HomePage;
