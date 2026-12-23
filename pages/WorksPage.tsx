import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WORK_PROJECTS, WorkCategory, WorkProject } from '../data/works';
import WorksSphere from '../components/WorksSphere';
import { MagnifyingGlassIcon } from '../components/Icons';

interface WorksPageProps {
  getAssetUrl: (path: string) => string;
  initialProjectId?: string | null;
  footer?: React.ReactNode;
}

const CATEGORIES: Array<{ key: 'all' | WorkCategory; label: string }> = [
  { key: 'all', label: 'all' },
  { key: 'graphic', label: 'graphic' },
  { key: 'digital', label: 'digital' },
  { key: 'video', label: 'video' },
  { key: 'illustration', label: 'illustration' },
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

export const WorksPage: React.FC<WorksPageProps> = ({
  getAssetUrl,
  initialProjectId,
  footer,
}) => {
  const [viewMode, setViewMode] = useState<'space' | 'index'>('space');
  const [activeCategory, setActiveCategory] = useState<'all' | WorkCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<WorkProject | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [previewMode, setPreviewMode] = useState<'image' | 'live'>('image');
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pageCopied, setPageCopied] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const modalScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!initialProjectId) return;
    const match = WORK_PROJECTS.find((p) => p.id === initialProjectId);
    if (match) {
      openProject(match);
    }
  }, [initialProjectId]);

  useEffect(() => {
    if (!selectedProject) {
      setModalVisible(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => {
      setModalVisible(true);
      modalScrollRef.current?.scrollTo({ top: 0 });
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxImage) {
          setLightboxImage(null);
        } else {
          closeProject();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedProject, lightboxImage]);

  const openProject = (project: WorkProject) => {
    setPreviewMode('image');
    setLightboxImage(null);
    setSelectedProject(project);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'works');
    url.searchParams.set('project', project.id);
    window.history.replaceState({}, '', url.toString());
  };

  const closeProject = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedProject(null);
      setLightboxImage(null);
      const url = new URL(window.location.href);
      url.searchParams.delete('project');
      window.history.replaceState({}, '', url.toString());
    }, 200);
  };

  const handleSharePage = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'works');
    url.searchParams.delete('project');
    const shareUrl = url.toString();

    if (navigator.share) {
      try {
        await navigator.share({ title: 'works — w. folio', url: shareUrl });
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

  const handleShareProject = async (project: WorkProject) => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'works');
    url.searchParams.set('project', project.id);
    const shareUrl = url.toString();

    if (navigator.share) {
      try {
        await navigator.share({ title: `${project.name} — w. folio`, url: shareUrl });
        return;
      } catch {
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(project.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
    }
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORK_PROJECTS.filter((project) => {
      const matchesCategory =
        activeCategory === 'all' || project.categories.includes(activeCategory);
      if (!matchesCategory) return false;
      if (!q) return true;

      const haystack = [
        project.name,
        project.zhTitle,
        project.summary,
        project.myRole,
        project.date,
        project.categories.join(' '),
        (project.artifacts || []).map((a) => `${a.title || ''} ${a.caption || ''}`).join(' '),
        (project.credits || []).map((c) => `${c.role || ''} ${c.name || ''}`).join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [activeCategory, searchQuery]);

  const sphereItems = useMemo(() => {
    const items: Array<{
      id: string;
      src: string;
      title: string;
      subtitle: string;
      project: WorkProject;
    }> = [];

    filteredProjects.forEach((project) => {
      const coverSrc = getAssetUrl(project.coverUrl);
      if (!isPlaceholderImage(coverSrc)) {
        items.push({
          id: `${project.id}-cover`,
          src: coverSrc,
          title: project.name,
          subtitle: project.zhTitle || '',
          project,
        });
      }

      (project.artifacts || []).forEach((artifact, idx) => {
        if (!artifact.category) return;
        if (activeCategory !== 'all' && artifact.category !== activeCategory) return;
        const artSrc = getAssetUrl(artifact.imageUrl);
        if (isPlaceholderImage(artSrc)) return;
        items.push({
          id: `${project.id}-art-${artifact.id || idx}`,
          src: artSrc,
          title: project.name,
          subtitle: artifact.title || project.zhTitle || '',
          project,
        });
      });
    });

    return items;
  }, [filteredProjects, activeCategory, getAssetUrl]);

  const isSearching = searchQuery.trim().length > 0;
  const effectiveViewMode = isSearching ? 'index' : viewMode;

  const projectModal =
    selectedProject &&
    createPortal(
      <div
        className={`fixed inset-0 z-[90] flex flex-col bg-[#f8f8f6] transition-opacity duration-200 ${
          modalVisible ? 'opacity-100' : 'opacity-0'
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div ref={modalScrollRef} className="flex-1 overflow-y-auto overscroll-contain">
          <div className="sticky top-0 z-20 bg-[#f8f8f6]/95 backdrop-blur-md border-b border-stone-200/70">
            <div className="max-w-4xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
              <button
                type="button"
                onClick={closeProject}
                className="text-xs tracking-[0.14em] uppercase text-[#000053] hover:opacity-65 transition-opacity focus:outline-none"
              >
                ← back
              </button>
              <button
                type="button"
                onClick={() => handleShareProject(selectedProject)}
                className="text-xs tracking-[0.14em] uppercase text-[#000053] hover:opacity-65 transition-opacity focus:outline-none"
              >
                {copiedId === selectedProject.id ? 'copied' : 'share'}
              </button>
            </div>
          </div>

          <article
            className={`max-w-4xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-20 transition-transform duration-300 ${
              modalVisible ? 'translate-y-0' : 'translate-y-3'
            }`}
          >
            <p className="text-[11px] tracking-[0.18em] uppercase text-stone-400 mb-3">
              {selectedProject.number} · {selectedProject.categories.join(' · ')}
            </p>

            <h2 className="font-serif text-3xl sm:text-5xl leading-tight text-[#000053] mb-2">
              {selectedProject.name}
            </h2>

            {selectedProject.zhTitle && (
              <p className="font-serif text-base sm:text-lg text-stone-500 mb-8">
                {selectedProject.zhTitle}
              </p>
            )}

            <div className="border-y border-stone-200 py-4 mb-8 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {selectedProject.date && (
                <div>
                  <p className="text-[10px] tracking-[0.18em] uppercase text-stone-400 mb-1">
                    date
                  </p>
                  <p className="text-sm text-stone-800">{selectedProject.date}</p>
                </div>
              )}
              <div>
                <p className="text-[10px] tracking-[0.18em] uppercase text-stone-400 mb-1">
                  type
                </p>
                <p className="text-sm text-stone-800">
                  {selectedProject.isGroup ? 'group project' : 'solo project'}
                </p>
              </div>
              {selectedProject.myRole && (
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-[10px] tracking-[0.18em] uppercase text-stone-400 mb-1">
                    my role
                  </p>
                  <p className="text-sm text-stone-800">{selectedProject.myRole}</p>
                </div>
              )}
            </div>

            {selectedProject.liveUrl && (
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                {selectedProject.allowEmbed ? (
                  <div className="flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('image')}
                      className={`text-xs tracking-[0.14em] uppercase pb-1 border-b transition-colors ${
                        previewMode === 'image'
                          ? 'text-[#000053] border-[#000053]'
                          : 'text-stone-400 border-transparent hover:text-[#000053]'
                      }`}
                    >
                      preview image
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('live')}
                      className={`text-xs tracking-[0.14em] uppercase pb-1 border-b transition-colors ${
                        previewMode === 'live'
                          ? 'text-[#000053] border-[#000053]'
                          : 'text-stone-400 border-transparent hover:text-[#000053]'
                      }`}
                    >
                      live preview
                    </button>
                  </div>
                ) : (
                  <span />
                )}

                <a
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs tracking-[0.14em] uppercase text-[#000053] border-b border-[#000053]/40 hover:border-[#000053] pb-0.5 transition-colors"
                >
                  open site ↗
                </a>
              </div>
            )}

            <div className="mb-10">
              {selectedProject.liveUrl && selectedProject.allowEmbed && previewMode === 'live' ? (
                <div className="w-full aspect-[16/10] bg-white border border-stone-200 overflow-hidden">
                  <iframe
                    src={selectedProject.liveUrl}
                    title={selectedProject.name}
                    className="w-full h-full border-0"
                    loading="lazy"
                  />
                </div>
              ) : (() => {
                const coverSrc = getAssetUrl(selectedProject.coverUrl);
                const showReal =
                  !isPlaceholderImage(coverSrc) &&
                  !failedImages[`modal-${selectedProject.id}`];
                return (
                  <div
                    className={`w-full aspect-[16/10] bg-stone-200/60 overflow-hidden select-none ${
                      showReal ? 'cursor-zoom-in' : ''
                    }`}
                    onClick={() => {
                      if (showReal) {
                        setLightboxImage({ src: coverSrc, title: selectedProject.name });
                      }
                    }}
                  >
                    {showReal ? (
                      <img
                        src={coverSrc}
                        alt={selectedProject.name}
                        draggable={false}
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [`modal-${selectedProject.id}`]: true,
                          }))
                        }
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        className="w-full h-full object-cover select-none"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#000053] to-[#111168] flex items-center justify-center">
                        <span className="text-xs tracking-[0.26em] uppercase text-white/80">
                          COMING SOON
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {selectedProject.summary && (
              <p className="font-serif text-[15px] leading-[1.9] text-stone-700 whitespace-pre-line mb-12 max-w-2xl">
                {selectedProject.summary}
              </p>
            )}

            {selectedProject.artifacts && selectedProject.artifacts.length > 0 && (
              <section className="mb-12">
                <h3 className="text-[11px] tracking-[0.2em] uppercase text-stone-400 mb-5">
                  artifacts
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {selectedProject.artifacts.map((artifact, idx) => {
                    const src = getAssetUrl(artifact.imageUrl);
                    const key = `art-${selectedProject.id}-${artifact.id || idx}`;
                    const real = !isPlaceholderImage(src) && !failedImages[key];
                    return (
                      <div key={artifact.id || idx} className="space-y-2.5">
                        <div
                          className={`w-full aspect-[4/3] bg-stone-200/50 overflow-hidden select-none ${
                            real ? 'cursor-zoom-in' : ''
                          }`}
                          onClick={() => {
                            if (real) {
                              setLightboxImage({
                                src,
                                title: artifact.title || selectedProject.name,
                              });
                            }
                          }}
                        >
                          {real ? (
                            <img
                              src={src}
                              alt={artifact.title || selectedProject.name}
                              draggable={false}
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [key]: true }))
                              }
                              onContextMenu={(e) => e.preventDefault()}
                              onDragStart={(e) => e.preventDefault()}
                              className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.02] select-none"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-[#000053] to-[#111168] flex items-center justify-center">
                              <span className="text-[11px] tracking-[0.22em] uppercase text-white/75">
                                COMING SOON
                              </span>
                            </div>
                          )}
                        </div>
                        {(artifact.title || artifact.caption) && (
                          <div>
                            {artifact.title && (
                              <p className="font-serif text-sm text-[#000053]">
                                {artifact.title}
                              </p>
                            )}
                            {artifact.caption && (
                              <p className="text-xs text-stone-500 leading-relaxed mt-0.5">
                                {artifact.caption}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {selectedProject.credits && selectedProject.credits.length > 0 && (
              <section className="border-t border-stone-200 pt-6">
                <h3 className="text-[11px] tracking-[0.2em] uppercase text-stone-400 mb-4">
                  credits
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-8">
                  {selectedProject.credits.map((credit, idx) => (
                    <div
                      key={idx}
                      className="flex items-baseline justify-between gap-4 border-b border-stone-200/60 pb-2"
                    >
                      <span className="text-xs text-stone-400 tracking-[0.08em]">
                        {credit.role}
                      </span>
                      <span className="text-sm text-stone-700 font-serif text-right">
                        {credit.name}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <footer className="mt-16 pt-6 border-t border-stone-200/70 text-center">
              <p className="text-[11px] tracking-[0.08em] text-stone-400">
                © 2026 w. folio. All Rights Reserved.
              </p>
            </footer>
          </article>
        </div>

        {lightboxImage && (
          <div
            className="fixed inset-0 z-[110] bg-black/92 flex items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxImage(null)}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxImage(null);
              }}
              className="fixed top-5 right-5 z-[112] text-xs tracking-[0.16em] uppercase text-white/85 hover:text-white px-3 py-2"
            >
              close ×
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              draggable={false}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="max-w-full max-h-[88dvh] object-contain select-none"
            />
          </div>
        )}
      </div>,
      document.body
    );

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-[#f8f8f6] flex flex-col">
      <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-16 flex-1">
        <div className="flex items-baseline justify-between flex-nowrap gap-3 mb-5">
          <h1 className="font-serif text-3xl sm:text-4xl text-[#000053] shrink-0">
            works
          </h1>
          <div className="flex items-center gap-3 sm:gap-5 flex-nowrap shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('space')}
              className={`text-xs tracking-[0.12em] uppercase pb-0.5 border-b transition-colors whitespace-nowrap ${
                effectiveViewMode === 'space'
                  ? 'text-[#000053] border-[#000053]'
                  : 'text-stone-400 border-transparent hover:text-[#000053]'
              }`}
            >
              space
            </button>
            <button
              type="button"
              onClick={() => setViewMode('index')}
              className={`text-xs tracking-[0.12em] uppercase pb-0.5 border-b transition-colors whitespace-nowrap ${
                effectiveViewMode === 'index'
                  ? 'text-[#000053] border-[#000053]'
                  : 'text-stone-400 border-transparent hover:text-[#000053]'
              }`}
            >
              index
            </button>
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
          <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`text-xs tracking-[0.12em] uppercase pb-1 border-b shrink-0 transition-colors ${
                  activeCategory === cat.key
                    ? 'text-[#000053] border-[#000053]'
                    : 'text-stone-400 border-transparent hover:text-[#000053]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative border-b border-stone-300/90 focus-within:border-[#000053] transition-colors">
            <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="search works..."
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
        </div>

        {filteredProjects.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-xs tracking-[0.26em] uppercase text-stone-400">
              COMING SOON
            </p>
          </div>
        ) : effectiveViewMode === 'space' ? (
          sphereItems.length === 0 ? (
            <div className="py-24 text-center">
              <p className="text-xs tracking-[0.26em] uppercase text-stone-400">
                COMING SOON
              </p>
            </div>
          ) : (
            <WorksSphere
              items={sphereItems.map((item) => ({
                id: item.id,
                src: item.src,
                title: item.title,
                subtitle: item.subtitle,
                onClick: () => openProject(item.project),
              }))}
              paused={Boolean(selectedProject)}
            />
          )
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-7 sm:gap-y-12 pt-2">
            {filteredProjects.map((project) => {
              const coverSrc = getAssetUrl(project.coverUrl);
              const key = `card-${project.id}`;
              const real = !isPlaceholderImage(coverSrc) && !failedImages[key];
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => openProject(project)}
                  className="text-left group focus:outline-none min-w-0"
                >
                  <div className="w-full aspect-[4/3] bg-stone-200/50 overflow-hidden mb-2.5 select-none">
                    {real ? (
                      <img
                        src={coverSrc}
                        alt={project.name}
                        draggable={false}
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [key]: true }))
                        }
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] select-none"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#000053] to-[#111168] flex items-center justify-center">
                        <span className="text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-white/75 text-center px-1">
                          COMING SOON
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 min-w-0">
                    <h2 className="font-serif text-sm sm:text-base text-[#000053] truncate group-hover:opacity-75 transition-opacity">
                      {project.name}
                    </h2>
                    {project.date && (
                      <span className="text-[10px] sm:text-[11px] text-stone-400 shrink-0">
                        {project.date}
                      </span>
                    )}
                  </div>
                  {project.zhTitle && (
                    <p className="text-[11px] sm:text-xs text-stone-500 truncate mt-0.5">
                      {project.zhTitle}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {footer}
      {projectModal}
    </div>
  );
};

export default WorksPage;
