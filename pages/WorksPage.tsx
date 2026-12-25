import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WORK_PROJECTS, WorkCategory, WorkProject } from '../data/works';
import WorksSphere from '../components/WorksSphere';
import { MagnifyingGlassIcon } from '../components/Icons';

interface WorksPageProps {
  getAssetUrl: (path: string) => string;
  selectedProjectId?: string | null;
  onOpenProject?: (projectId: string) => void;
  onCloseProject?: () => void;
  resetToken?: number;
  footer?: React.ReactNode;
}

const CATEGORIES: Array<{ key: 'all' | WorkCategory; label: string }> = [
  { key: 'all', label: 'all' },
  { key: 'graphic', label: 'graphic' },
  { key: 'digital', label: 'digital' },
  { key: 'video', label: 'video' },
  { key: 'illustration', label: 'illustration' },
];

const VIEW_STORAGE_KEY = 'wfolio_works_view';
const CAT_STORAGE_KEY = 'wfolio_works_cat';
const VISITED_STORAGE_KEY = 'wfolio_visited_works';

const getInitialViewMode = (): 'space' | 'index' => {
  try {
    const saved = window.sessionStorage.getItem(VIEW_STORAGE_KEY);
    if (saved === 'space' || saved === 'index') return saved;
  } catch {
  }
  return 'space';
};

const getInitialCategory = (): 'all' | WorkCategory => {
  try {
    const saved = window.sessionStorage.getItem(CAT_STORAGE_KEY);
    if (
      saved === 'all' ||
      saved === 'graphic' ||
      saved === 'digital' ||
      saved === 'video' ||
      saved === 'illustration'
    ) {
      return saved;
    }
  } catch {
  }
  return 'all';
};

const getVisitedWorkIds = (): string[] => {
  try {
    const raw = window.localStorage.getItem(VISITED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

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

const getYouTubeEmbedUrl = (url?: string): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    } else if (host.endsWith('youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
    }

    if (!videoId) return null;
    return `https://www.youtube.com/embed/${videoId}?rel=0`;
  } catch {
    return null;
  }
};

export const WorksPage: React.FC<WorksPageProps> = ({
  getAssetUrl,
  selectedProjectId,
  onOpenProject,
  onCloseProject,
  resetToken = 0,
  footer,
}) => {
  const [viewMode, setViewMode] = useState<'space' | 'index'>(getInitialViewMode);
  const [activeCategory, setActiveCategory] = useState<'all' | WorkCategory>(getInitialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [nextTransitioning, setNextTransitioning] = useState(false);
  const [previewMode, setPreviewMode] = useState<'image' | 'live' | 'video'>('image');
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);
  const [lightboxVisible, setLightboxVisible] = useState(false);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});
  const [visitedIds, setVisitedIds] = useState<string[]>(getVisitedWorkIds);
  const modalScrollRef = useRef<HTMLDivElement>(null);
  const nextTimerRef = useRef<number | null>(null);
  const lastResetTokenRef = useRef(resetToken);

  const catRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [catIndicator, setCatIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const viewRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [viewIndicator, setViewIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const isControlled = selectedProjectId !== undefined;
  const activeProjectId = isControlled ? selectedProjectId : localSelectedId;
  const effectiveViewMode = searchQuery.trim().length > 0 ? 'index' : viewMode;

  useLayoutEffect(() => {
    const updateCat = () => {
      const btn = catRefs.current[activeCategory];
      if (!btn) return;
      setCatIndicator({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true });
    };
    updateCat();
    window.addEventListener('resize', updateCat);
    return () => window.removeEventListener('resize', updateCat);
  }, [activeCategory]);

  useLayoutEffect(() => {
    const updateView = () => {
      const btn = viewRefs.current[effectiveViewMode];
      if (!btn) return;
      setViewIndicator({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true });
    };
    updateView();
    window.addEventListener('resize', updateView);
    return () => window.removeEventListener('resize', updateView);
  }, [effectiveViewMode]);

  const selectedProject = useMemo(() => {
    if (!activeProjectId) return null;
    return WORK_PROJECTS.find((p) => p.id === activeProjectId) || null;
  }, [activeProjectId]);

  useEffect(() => {
    if (resetToken === lastResetTokenRef.current) return;
    lastResetTokenRef.current = resetToken;
    setViewMode('space');
    setActiveCategory('all');
    setSearchQuery('');
  }, [resetToken]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(VIEW_STORAGE_KEY, viewMode);
    } catch {
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(CAT_STORAGE_KEY, activeCategory);
    } catch {
    }
  }, [activeCategory]);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current !== null) {
        window.clearTimeout(nextTimerRef.current);
      }
    };
  }, []);

  const markBrokenUrl = (src: string) => {
    if (!src) return;
    setBrokenUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const markLoadedUrl = (src: string) => {
    if (!src) return;
    setLoadedUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const isMissingImage = (src: string): boolean =>
    isPlaceholderImage(src) || Boolean(brokenUrls[src]);

  useEffect(() => {
    if (!selectedProject) {
      setModalVisible(false);
      setNextTransitioning(false);
      setLightboxImage(null);
      return;
    }
    setPreviewMode('image');
    setVisitedIds((prev) => {
      if (prev.includes(selectedProject.id)) return prev;
      const next = [...prev, selectedProject.id];
      try {
        window.localStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify(next));
      } catch {
      }
      return next;
    });
    const raf = requestAnimationFrame(() => {
      setModalVisible(true);
      modalScrollRef.current?.scrollTo({ top: 0 });
    });
    return () => cancelAnimationFrame(raf);
  }, [selectedProject]);

  useEffect(() => {
    if (!selectedProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxImage) closeLightbox();
        else handleCloseProject();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedProject, lightboxImage]);

  useEffect(() => {
    if (!lightboxImage) {
      setLightboxVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setLightboxVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [lightboxImage]);

  const handleOpenProject = (project: WorkProject) => {
    if (onOpenProject) {
      onOpenProject(project.id);
    } else {
      setLocalSelectedId(project.id);
    }
  };

  const handleNextProject = (project: WorkProject) => {
    if (nextTransitioning) return;
    setNextTransitioning(true);
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
    }
    nextTimerRef.current = window.setTimeout(() => {
      modalScrollRef.current?.scrollTo({ top: 0 });
      handleOpenProject(project);
      setNextTransitioning(false);
      nextTimerRef.current = null;
    }, 180);
  };

  const handleCloseProject = () => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    setNextTransitioning(false);
    setModalVisible(false);
    setLightboxImage(null);
    if (onCloseProject) {
      onCloseProject();
    } else {
      setTimeout(() => setLocalSelectedId(null), 160);
    }
  };

  const closeLightbox = () => {
    setLightboxVisible(false);
    setTimeout(() => setLightboxImage(null), 180);
  };

  const handleShare = async (project: WorkProject) => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'works');
    url.searchParams.set('project', project.id);
    const shareUrl = url.toString();

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${getPrimaryTitle(project)} — w. folio`,
          url: shareUrl,
        });
        return;
      } catch {
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
    }
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORK_PROJECTS.filter((project) => {
      const matchesCat = activeCategory === 'all' || project.categories.includes(activeCategory);
      if (!matchesCat) return false;
      if (!q) return true;
      const text = [
        project.name,
        project.zhTitle,
        project.summary,
        getProjectRole(project),
        project.medium || '',
        project.date,
        project.categories.join(' '),
        (project.artifacts || []).map((a) => `${a.title || ''} ${a.caption || ''}`).join(' '),
        (project.credits || []).map((c) => `${c.role || ''} ${c.name || ''}`).join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [activeCategory, searchQuery]);

  const sphereItems = useMemo(() => {
    const items: Array<{ id: string; src: string; title: string; subtitle: string; onClick: () => void }> = [];
    filteredProjects.forEach((project) => {
      const coverSrc = getAssetUrl(getProjectCover(project));
      if (!isMissingImage(coverSrc)) {
        items.push({
          id: `${project.id}-cover`,
          src: coverSrc,
          title: getPrimaryTitle(project),
          subtitle: getSecondaryTitle(project),
          onClick: () => handleOpenProject(project),
        });
      }
      (project.artifacts || []).forEach((artifact, idx) => {
        if (artifact.featured !== true) return;
        if (activeCategory !== 'all' && artifact.category && artifact.category !== activeCategory) return;
        const artSrc = getAssetUrl(getArtifactImage(artifact));
        if (isMissingImage(artSrc)) return;
        items.push({
          id: `${project.id}-art-${artifact.id || idx}`,
          src: artSrc,
          title: getPrimaryTitle(project),
          subtitle: artifact.title || getSecondaryTitle(project),
          onClick: () => handleOpenProject(project),
        });
      });
    });
    return items;
  }, [filteredProjects, activeCategory, getAssetUrl, brokenUrls]);

  const indexItems = useMemo(() => {
    const items: Array<{
      id: string;
      src: string;
      title: string;
      subtitle: string;
      missing: boolean;
      onClick: () => void;
    }> = [];
    filteredProjects.forEach((project) => {
      const coverSrc = getAssetUrl(getProjectCover(project));
      items.push({
        id: `${project.id}-cover`,
        src: coverSrc,
        title: getPrimaryTitle(project),
        subtitle: getSecondaryTitle(project) || project.date,
        missing: isMissingImage(coverSrc),
        onClick: () => handleOpenProject(project),
      });
      (project.artifacts || []).forEach((artifact, idx) => {
        if (artifact.featured !== true) return;
        if (activeCategory !== 'all' && artifact.category && artifact.category !== activeCategory) return;
        const artSrc = getAssetUrl(getArtifactImage(artifact));
        const missing = isMissingImage(artSrc);
        if (missing) return;
        items.push({
          id: `${project.id}-art-${artifact.id || idx}`,
          src: artSrc,
          title: artifact.title || getPrimaryTitle(project),
          subtitle: getPrimaryTitle(project),
          missing,
          onClick: () => handleOpenProject(project),
        });
      });
    });
    return items;
  }, [filteredProjects, activeCategory, getAssetUrl, brokenUrls]);

  const nextProject = useMemo(() => {
    if (!selectedProject) return null;
    const unvisited = WORK_PROJECTS.filter(
      (p) => p.id !== selectedProject.id && !visitedIds.includes(p.id)
    );
    if (unvisited.length === 0) return null;
    const differentCat = unvisited.find(
      (p) => !p.categories.some((cat) => selectedProject.categories.includes(cat))
    );
    return differentCat || unvisited[0];
  }, [selectedProject, visitedIds]);

  const selectedCoverSrc = selectedProject ? getAssetUrl(getProjectCover(selectedProject)) : '';
  const hasRealCover = selectedProject ? !isMissingImage(selectedCoverSrc) : false;
  const selectedEmbedUrl = selectedProject ? getYouTubeEmbedUrl(selectedProject.videoUrl) : null;
  const hasVideoTab = Boolean(selectedProject && selectedProject.videoUrl !== undefined);
  const hasLiveTab = Boolean(selectedProject?.liveUrl && selectedProject.allowEmbed !== false);
  const showSwitcher = hasVideoTab || hasLiveTab;
  const embedAspect = selectedProject?.embedAspect || 'default';

  const liveContainerClass =
    embedAspect === 'portrait'
      ? 'w-full max-w-[400px] mx-auto aspect-[9/16]'
      : embedAspect === 'video'
        ? 'w-full aspect-video'
        : 'w-full h-[68dvh] min-h-[440px] max-h-[680px]';

  const gridAnimationKey = `${effectiveViewMode}|${activeCategory}|${searchQuery.trim()}`;

  const projectModal =
    selectedProject &&
    createPortal(
      <div
        className={`fixed inset-0 z-[90] flex flex-col transition-opacity duration-200 ${
          modalVisible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ backgroundColor: 'var(--wf-bg)' }}
        role="dialog"
        aria-modal="true"
      >
        <style>{`
          @keyframes wfWorkSlideIn {
            0% { opacity: 0; transform: translate3d(20px, 0, 0); }
            100% { opacity: 1; transform: translate3d(0, 0, 0); }
          }
          .wf-work-slide-in {
            animation: wfWorkSlideIn 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
          }
        `}</style>
        <div ref={modalScrollRef} className="flex-1 overflow-y-auto overscroll-contain">
          <div
            className="sticky top-0 z-20 backdrop-blur-md border-b pt-[env(safe-area-inset-top,0px)]"
            style={{ backgroundColor: 'var(--wf-header-bg)', borderColor: 'var(--wf-border)' }}
          >
            <div className="max-w-4xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
              <button
                type="button"
                onClick={handleCloseProject}
                className="text-xs tracking-[0.14em] uppercase hover:opacity-65 focus:outline-none"
                style={{ color: 'var(--wf-text)' }}
              >
                ← back
              </button>
              <button
                type="button"
                onClick={handleCloseProject}
                aria-label="Close project"
                className="text-xl leading-none px-1 py-1 hover:opacity-65 focus:outline-none"
                style={{ color: 'var(--wf-text)' }}
              >
                ×
              </button>
            </div>
          </div>

          <article
            key={selectedProject.id}
            className={`max-w-4xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] transition-all duration-200 ${
              nextTransitioning
                ? 'opacity-0 -translate-x-4'
                : modalVisible
                  ? 'wf-work-slide-in'
                  : 'opacity-0 translate-y-3'
            }`}
          >
            <header className="space-y-2 pb-6 border-b" style={{ borderColor: 'var(--wf-border)' }}>
              <div className="flex items-center justify-between gap-4">
                <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: 'var(--wf-text-subtle)' }}>
                  {selectedProject.number} · {selectedProject.categories.join(' / ')}
                </p>
                <button
                  type="button"
                  onClick={() => handleShare(selectedProject)}
                  aria-label="Share project"
                  className="shrink-0 p-1 -mr-1 hover:opacity-65 focus:outline-none"
                  style={{ color: 'var(--wf-text)' }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.6}
                    stroke="currentColor"
                    className="w-4 h-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z"
                    />
                  </svg>
                </button>
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl tracking-tight pt-1" style={{ color: 'var(--wf-text)' }}>
                {getPrimaryTitle(selectedProject)}
              </h1>
              {getSecondaryTitle(selectedProject) && (
                <p className="text-sm sm:text-base pt-1" style={{ color: 'var(--wf-text-muted)' }}>
                  {getSecondaryTitle(selectedProject)}
                </p>
              )}
            </header>

            <div
              className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 py-5 border-b"
              style={{ borderColor: 'var(--wf-border)' }}
            >
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase mb-1" style={{ color: 'var(--wf-text-subtle)' }}>
                  date
                </p>
                <p className="text-sm" style={{ color: 'var(--wf-text)' }}>
                  {selectedProject.date}
                </p>
              </div>
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase mb-1" style={{ color: 'var(--wf-text-subtle)' }}>
                  type
                </p>
                <p className="text-sm" style={{ color: 'var(--wf-text)' }}>
                  {selectedProject.isGroup ? 'group project' : 'solo project'}
                </p>
              </div>
              {getProjectRole(selectedProject) && (
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-[10px] tracking-[0.2em] uppercase mb-1" style={{ color: 'var(--wf-text-subtle)' }}>
                    my role
                  </p>
                  <p className="text-sm" style={{ color: 'var(--wf-text)' }}>
                    {getProjectRole(selectedProject)}
                  </p>
                </div>
              )}
              {selectedProject.medium && (
                <div className="col-span-2 sm:col-span-3">
                  <p className="text-[10px] tracking-[0.2em] uppercase mb-1" style={{ color: 'var(--wf-text-subtle)' }}>
                    medium
                  </p>
                  <p className="text-sm" style={{ color: 'var(--wf-text)' }}>
                    {selectedProject.medium}
                  </p>
                </div>
              )}
            </div>

            {showSwitcher && (
              <div
                className="mt-6 flex items-center justify-between gap-4 flex-nowrap border-b pb-3"
                style={{ borderColor: 'var(--wf-border)' }}
              >
                <div className="flex items-center gap-5 flex-nowrap">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('image')}
                    className="text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 hover:opacity-70 focus:outline-none"
                    style={{
                      color: previewMode === 'image' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                    }}
                  >
                    preview
                    <span
                      className="block h-px w-full mt-1 origin-left transition-transform duration-300 ease-out"
                      style={{
                        backgroundColor: 'var(--wf-text)',
                        transform: previewMode === 'image' ? 'scaleX(1)' : 'scaleX(0)',
                      }}
                    />
                  </button>
                  {hasLiveTab && (
                    <button
                      type="button"
                      onClick={() => setPreviewMode('live')}
                      className="text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 hover:opacity-70 focus:outline-none"
                      style={{
                        color: previewMode === 'live' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                      }}
                    >
                      live
                      <span
                        className="block h-px w-full mt-1 origin-left transition-transform duration-300 ease-out"
                        style={{
                          backgroundColor: 'var(--wf-text)',
                          transform: previewMode === 'live' ? 'scaleX(1)' : 'scaleX(0)',
                        }}
                      />
                    </button>
                  )}
                  {hasVideoTab && (
                    <button
                      type="button"
                      onClick={() => setPreviewMode('video')}
                      className="text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 hover:opacity-70 focus:outline-none"
                      style={{
                        color: previewMode === 'video' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                      }}
                    >
                      video
                      <span
                        className="block h-px w-full mt-1 origin-left transition-transform duration-300 ease-out"
                        style={{
                          backgroundColor: 'var(--wf-text)',
                          transform: previewMode === 'video' ? 'scaleX(1)' : 'scaleX(0)',
                        }}
                      />
                    </button>
                  )}
                </div>

                {hasVideoTab ? (
                  selectedProject.videoUrl ? (
                    <a
                      href={selectedProject.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 hover:opacity-65"
                      style={{ color: 'var(--wf-text)' }}
                    >
                      open video ↗
                    </a>
                  ) : (
                    <span
                      className="text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 opacity-40"
                      style={{ color: 'var(--wf-text-subtle)' }}
                    >
                      open video ↗
                    </span>
                  )
                ) : selectedProject.liveUrl ? (
                  <a
                    href={selectedProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 hover:opacity-65"
                    style={{ color: 'var(--wf-text)' }}
                  >
                    open site ↗
                  </a>
                ) : null}
              </div>
            )}

            <div key={previewMode} className="mt-6 wf-card-in">
              {previewMode === 'video' ? (
                selectedEmbedUrl ? (
                  <div
                    className="w-full aspect-video overflow-hidden border bg-[#000028]"
                    style={{ borderColor: 'var(--wf-border)' }}
                  >
                    <iframe
                      src={selectedEmbedUrl}
                      title={getPrimaryTitle(selectedProject)}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : (
                  <div className="w-full aspect-video bg-[#000046] flex items-center justify-center">
                    <span className="font-serif text-lg sm:text-xl tracking-[0.16em] uppercase text-white">
                      COMING SOON
                    </span>
                  </div>
                )
              ) : previewMode === 'live' && selectedProject.liveUrl ? (
                <div
                  className={`${liveContainerClass} overflow-hidden border`}
                  style={{ borderColor: 'var(--wf-border)', backgroundColor: 'var(--wf-surface)' }}
                >
                  <iframe
                    src={selectedProject.liveUrl}
                    title={getPrimaryTitle(selectedProject)}
                    className="w-full h-full border-0"
                  />
                </div>
              ) : hasRealCover ? (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({ src: selectedCoverSrc, title: getPrimaryTitle(selectedProject) })
                  }
                  className="w-full block overflow-hidden focus:outline-none cursor-zoom-in"
                  style={{ backgroundColor: 'var(--wf-surface)' }}
                >
                  <img
                    src={selectedCoverSrc}
                    alt={getPrimaryTitle(selectedProject)}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                    onLoad={() => markLoadedUrl(selectedCoverSrc)}
                    onError={() => markBrokenUrl(selectedCoverSrc)}
                    className={`w-full max-h-[68dvh] object-contain mx-auto block transition-opacity duration-500 ${
                      loadedUrls[selectedCoverSrc] ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </button>
              ) : (
                <div className="w-full aspect-[16/10] bg-[#000046] flex items-center justify-center">
                  <span className="font-serif text-xl sm:text-2xl tracking-[0.16em] uppercase text-white">
                    COMING SOON
                  </span>
                </div>
              )}
            </div>

            {selectedProject.summary && (
              <div
                className="mt-8 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line"
                style={{ color: 'var(--wf-text)' }}
              >
                {selectedProject.summary}
              </div>
            )}

            {selectedProject.artifacts && selectedProject.artifacts.length > 0 && (
              <section className="mt-12 pt-8 border-t" style={{ borderColor: 'var(--wf-border)' }}>
                <h2 className="text-[11px] tracking-[0.2em] uppercase mb-6" style={{ color: 'var(--wf-text-subtle)' }}>
                  artifacts
                </h2>
                <div className="grid grid-cols-2 gap-4 sm:gap-6">
                  {selectedProject.artifacts.map((artifact, idx) => {
                    const artSrc = getAssetUrl(getArtifactImage(artifact));
                    const missing = isMissingImage(artSrc);
                    return (
                      <figure key={artifact.id || idx} className="flex flex-col items-center">
                        <button
                          type="button"
                          disabled={missing}
                          onClick={() =>
                            !missing &&
                            setLightboxImage({
                              src: artSrc,
                              title: artifact.title || getPrimaryTitle(selectedProject),
                            })
                          }
                          className={`w-full h-44 sm:h-64 flex items-center justify-center overflow-hidden focus:outline-none ${
                            missing ? 'cursor-default bg-[#000046]' : 'cursor-zoom-in'
                          }`}
                        >
                          {missing ? (
                            <span className="font-serif text-xs sm:text-sm tracking-[0.16em] uppercase text-white text-center px-2">
                              COMING SOON
                            </span>
                          ) : (
                            <img
                              src={artSrc}
                              alt={artifact.title || ''}
                              draggable={false}
                              onContextMenu={(e) => e.preventDefault()}
                              onDragStart={(e) => e.preventDefault()}
                              onLoad={() => markLoadedUrl(artSrc)}
                              onError={() => markBrokenUrl(artSrc)}
                              className={`max-w-full max-h-full w-auto h-auto object-contain block transition-opacity duration-500 ${
                                loadedUrls[artSrc] ? 'opacity-100' : 'opacity-0'
                              }`}
                            />
                          )}
                        </button>
                        {artifact.title && (
                          <figcaption className="mt-2.5 text-xs text-center leading-snug" style={{ color: 'var(--wf-text)' }}>
                            {artifact.title}
                          </figcaption>
                        )}
                      </figure>
                    );
                  })}
                </div>
              </section>
            )}

            {selectedProject.credits && selectedProject.credits.length > 0 && (
              <section className="mt-12 pt-8 border-t" style={{ borderColor: 'var(--wf-border)' }}>
                <h2 className="text-[11px] tracking-[0.2em] uppercase mb-5" style={{ color: 'var(--wf-text-subtle)' }}>
                  credits
                </h2>
                <div className="divide-y" style={{ borderColor: 'var(--wf-border)' }}>
                  {selectedProject.credits.map((credit, idx) => (
                    <div
                      key={`${credit.name}-${idx}`}
                      className="py-3 flex items-baseline justify-between gap-4 text-sm"
                      style={{ borderColor: 'var(--wf-border)' }}
                    >
                      <span style={{ color: 'var(--wf-text-subtle)' }}>{credit.role}</span>
                      <span className="shrink-0" style={{ color: 'var(--wf-text-subtle)' }}>
                        {credit.name}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {nextProject && (
              <div className="mt-14 pt-8 border-t flex justify-end" style={{ borderColor: 'var(--wf-border)' }}>
                <button
                  type="button"
                  onClick={() => handleNextProject(nextProject)}
                  className="group text-right focus:outline-none"
                >
                  <span
                    className="block text-[10px] tracking-[0.2em] uppercase mb-1 group-hover:opacity-65 transition-opacity"
                    style={{ color: 'var(--wf-text-subtle)' }}
                  >
                    next →
                  </span>
                  <span
                    className="font-serif text-lg sm:text-2xl group-hover:opacity-65 transition-opacity"
                    style={{ color: 'var(--wf-text)' }}
                  >
                    {getPrimaryTitle(nextProject)}
                  </span>
                </button>
              </div>
            )}
          </article>

          {footer}
        </div>
      </div>,
      document.body
    );

  const lightboxModal =
    lightboxImage &&
    createPortal(
      <div
        className={`fixed inset-0 z-[110] flex flex-col items-center justify-center p-4 sm:p-8 backdrop-blur-md transition-opacity duration-200 ${
          lightboxVisible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ backgroundColor: 'rgba(0, 0, 24, 0.72)' }}
        onClick={closeLightbox}
        role="dialog"
        aria-modal="true"
      >
        <button
          type="button"
          onClick={closeLightbox}
          aria-label="Close image preview"
          className="fixed top-[calc(1rem+env(safe-area-inset-top,0px))] right-5 text-white/80 hover:text-white text-2xl leading-none px-2 py-1 focus:outline-none"
        >
          ×
        </button>
        <img
          src={lightboxImage.src}
          alt={lightboxImage.title}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          onClick={(e) => e.stopPropagation()}
          className={`max-w-full max-h-[82dvh] object-contain select-none transition-transform duration-200 ${
            lightboxVisible ? 'scale-100' : 'scale-95'
          }`}
        />
        {lightboxImage.title && (
          <p className="mt-4 text-xs tracking-[0.12em] text-white/80 text-center">
            {lightboxImage.title}
          </p>
        )}
      </div>,
      document.body
    );

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] flex flex-col transition-colors duration-300" style={{ backgroundColor: 'var(--wf-bg)' }}>
      <div className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-16">
        <div
          className="flex items-baseline justify-between gap-4 flex-nowrap pb-4 border-b"
          style={{ borderColor: 'var(--wf-border)' }}
        >
          <h1 className="font-serif text-3xl sm:text-4xl tracking-tight shrink-0" style={{ color: 'var(--wf-text)' }}>
            works
          </h1>
          <div className="relative flex items-center gap-3.5 flex-nowrap shrink-0 pb-1.5">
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
                color: effectiveViewMode === 'space' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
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
                color: effectiveViewMode === 'index' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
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

        <div className="relative mt-5 flex items-center justify-between gap-2 sm:justify-start sm:gap-5 pb-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              ref={(el) => {
                catRefs.current[cat.key] = el;
              }}
              type="button"
              onClick={() => setActiveCategory(cat.key)}
              className="text-[10px] sm:text-[11px] tracking-[0.06em] sm:tracking-[0.16em] uppercase whitespace-nowrap shrink-0 py-1 hover:opacity-75 focus:outline-none"
              style={{
                color: activeCategory === cat.key ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
              }}
            >
              {cat.label}
            </button>
          ))}
          {catIndicator.ready && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 h-px transition-all duration-300 ease-out"
              style={{
                left: catIndicator.left,
                width: catIndicator.width,
                backgroundColor: 'var(--wf-text)',
              }}
            />
          )}
        </div>

        <div className="relative mt-4 border-b" style={{ borderColor: 'var(--wf-border)' }}>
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
            placeholder="search works..."
            className="w-full bg-transparent pl-7 pr-8 py-2 text-sm focus:outline-none"
            style={{ color: 'var(--wf-text)' }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-0 top-1/2 -translate-y-1/2 px-2 py-1 text-sm hover:opacity-70 focus:outline-none"
              style={{ color: 'var(--wf-text-subtle)' }}
            >
              ×
            </button>
          )}
        </div>

        <div className="mt-6">
          {effectiveViewMode === 'space' ? (
            sphereItems.length > 0 ? (
              <div key={gridAnimationKey} className="wf-card-in">
                <WorksSphere items={sphereItems} />
              </div>
            ) : (
              <div key={gridAnimationKey} className="wf-card-in py-24 text-center">
                <p className="text-xs tracking-[0.26em] uppercase" style={{ color: 'var(--wf-text-subtle)' }}>
                  COMING SOON
                </p>
              </div>
            )
          ) : indexItems.length > 0 ? (
            <div
              key={gridAnimationKey}
              className="grid grid-cols-3 gap-x-3 sm:gap-x-6 gap-y-6 sm:gap-y-10 pt-2"
            >
              {indexItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  style={{ animationDelay: `${Math.min(idx * 35, 245)}ms` }}
                  className="wf-card-in group flex flex-col items-center text-center focus:outline-none"
                >
                  <div
                    className={`w-full h-24 sm:h-40 md:h-44 overflow-hidden flex items-center justify-center ${
                      item.missing ? 'bg-[#000046]' : ''
                    }`}
                    style={item.missing ? undefined : { backgroundColor: 'transparent' }}
                  >
                    {item.missing ? (
                      <span className="font-serif text-[9px] sm:text-xs tracking-[0.14em] uppercase text-white text-center px-1">
                        COMING SOON
                      </span>
                    ) : (
                      <img
                        src={item.src}
                        alt={item.title}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        onLoad={() => markLoadedUrl(item.src)}
                        onError={() => markBrokenUrl(item.src)}
                        className={`max-w-full max-h-full w-auto h-auto object-contain block group-hover:scale-[1.03] transition-all duration-500 ${
                          loadedUrls[item.src] ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    )}
                  </div>
                  <div className="mt-2 w-full space-y-0.5 text-center">
                    <p className="font-serif text-xs sm:text-sm truncate" style={{ color: 'var(--wf-text)' }}>
                      {item.title}
                    </p>
                    <p className="text-[10px] sm:text-[11px] truncate" style={{ color: 'var(--wf-text-subtle)' }}>
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div key={gridAnimationKey} className="wf-card-in py-24 text-center">
              <p className="text-xs tracking-[0.26em] uppercase" style={{ color: 'var(--wf-text-subtle)' }}>
                COMING SOON
              </p>
            </div>
          )}
        </div>
      </div>

      {footer}
      {projectModal}
      {lightboxModal}
    </div>
  );
};

export default WorksPage;
